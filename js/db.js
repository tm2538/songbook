// db.js — everything is saved on the device in IndexedDB.
// Stores: "songs", "sets", and "meta" (tags, deleted items for syncing).

const DB = (() => {
  const NAME = "songs-for-the-soul";
  const VERSION = 2; // 1 = app 1.0, 2 = app 1.2
  const DEFAULT_TAGS = ["English", "Español", "Русский", "Mantras"];
  let dbPromise = null;
  let storage = window.indexedDB;

  // Called after any change the user makes (the app uses it to start a sync).
  let changed = () => {};
  function onChange(fn) { changed = fn; }

  function todayIso() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  // "amazing grace" → "Amazing Grace". Letters already in capitals stay as typed.
  function titleCase(text) {
    return (text || "").replace(/(^|[\s(/"“«¿¡\[])(\p{Ll})/gu, (m, before, letter) => before + letter.toUpperCase());
  }

  // "f#m" → "F#m", "BB" → "Bb", "AM" → "Am": first letter capital, the rest small.
  function fixKey(key) {
    key = (key || "").trim();
    return key ? key.charAt(0).toUpperCase() + key.slice(1).toLowerCase() : "";
  }

  // Brings a song saved by an older version up to date. Safe to run many times.
  function upgradeSong(song) {
    if (!song) return song;
    if (!Array.isArray(song.links)) {
      const old = song.links || {};
      song.links = [];
      if (old.spotify) song.links.push({ url: old.spotify, label: "" });
      if (old.youtube) song.links.push({ url: old.youtube, label: "" });
      if (old.chords) song.links.push({ url: old.chords, label: "" });
    }
    if (!song.dateAdded) song.dateAdded = todayIso();
    if (song.capo === undefined) song.capo = 0;
    if (song.notes === undefined) song.notes = "";
    if (song.sharedBy === undefined) song.sharedBy = "";
    if (song.bpm === undefined) song.bpm = "";
    if (song.repeat === undefined) song.repeat = false;
    if (song.chordSet === undefined) song.chordSet = ""; // "Chords in this song" (1.3)
    if (!song.updatedAt) song.updatedAt = Date.now();
    song.tags = song.tags || [];
    song.clips = song.clips || [];
    return song;
  }

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = storage.open(NAME, VERSION);
      req.onupgradeneeded = (e) => {
        const db = req.result;
        if (!db.objectStoreNames.contains("songs")) db.createObjectStore("songs", { keyPath: "id" });
        if (!db.objectStoreNames.contains("sets")) db.createObjectStore("sets", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
        if (e.oldVersion >= 1 && e.oldVersion < 2) {
          // Upgrade from 1.0: new fields, one links list, today's date, Title Case.
          req.transaction.objectStore("songs").openCursor().onsuccess = (ev) => {
            const cursor = ev.target.result;
            if (!cursor) return;
            const song = upgradeSong(cursor.value);
            song.title = titleCase(song.title);
            song.artist = titleCase(song.artist);
            song.key = fixKey(song.key);
            cursor.update(song);
            cursor.continue();
          };
          req.transaction.objectStore("sets").openCursor().onsuccess = (ev) => {
            const cursor = ev.target.result;
            if (!cursor) return;
            if (!cursor.value.updatedAt) { cursor.value.updatedAt = Date.now(); cursor.update(cursor.value); }
            cursor.continue();
          };
        }
      };
      req.onsuccess = () => {
        // The iPhone sometimes closes the storage while the app is open. Open it again next time.
        req.result.onclose = () => { dbPromise = null; };
        resolve(req.result);
      };
      req.onerror = () => { dbPromise = null; reject(req.error); };
    });
    return dbPromise;
  }

  // Did it fail because the storage was closed under us (and not, say, because it's full)?
  function wasClosed(e) {
    return !e || ["InvalidStateError", "UnknownError", "AbortError"].includes(e.name) || /connection|closing/i.test(e.message || "");
  }

  // After the iPhone restarts its storage in the background, this page can't use it any more
  // ("Connection to Indexed Database server lost"), but a new page can. So the app opens a tiny
  // hidden page inside itself and reaches the same songs through that. Nothing to reload.
  let helper = null;
  function useFreshStorage() {
    if (helper) helper.remove();
    helper = document.createElement("iframe");
    helper.hidden = true;
    document.body.append(helper);
    storage = helper.contentWindow.indexedDB;
  }

  // A sound that came through the hidden page is still a Blob, but "instanceof" doesn't see it.
  const isBlob = (x) => !!x && typeof x.size === "number" && typeof x.slice === "function";

  // Runs fn(store) inside a transaction and resolves with the request result.
  // When the storage was closed, opens it again and retries.
  async function run(storeName, mode, fn) {
    for (let attempt = 1; ; attempt++) {
      try { return await runOnce(storeName, mode, fn); } catch (e) {
        if (attempt === 4 || !wasClosed(e)) throw e || new Error("The storage on this device was closed.");
        dbPromise = null;
        if (attempt > 1) useFreshStorage();
        await new Promise((done) => setTimeout(done, attempt * 60));
      }
    }
  }
  async function runOnce(storeName, mode, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const req = fn(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function all(store) {
    const items = await run(store, "readonly", (s) => s.getAll());
    return store === "songs" ? items.map(upgradeSong) : items;
  }
  async function get(store, id) {
    const item = await run(store, "readonly", (s) => s.get(id));
    return store === "songs" ? upgradeSong(item) : item;
  }
  // Plain write, no time stamp (used by sync and restore).
  // lostOk: a sound that can't be read is left empty, so that sync downloads it again.
  async function put(store, item, lostOk) {
    if (store === "songs" && item.clips && item.clips.length) await refreshSound(item, lostOk);
    await run(store, "readwrite", (s) => s.put(item));
    if (store === "songs") (item.clips || []).forEach((c) => sounds.delete(c.id));
  }

  // Before a song is saved, every clip gets a fresh, complete copy of its sound.
  // A clip's sound never changes, so the saved one is right. The one on the page may have been
  // dropped by the iPhone, and saving it again would lose the recording for good.
  async function refreshSound(song, lostOk) {
    const old = await run("songs", "readonly", (s) => s.get(song.id));
    const saved = new Map(((old && old.clips) || []).map((c) => [c.id, c.audio]));
    for (const c of song.clips) {
      const type = (c.audio && c.audio.type) || (saved.get(c.id) && saved.get(c.id).type) || "audio/wav";
      const bytes = (await readSound(saved.get(c.id))) || sounds.get(c.id) || (await readSound(c.audio));
      if (bytes) c.audio = new Blob([bytes], { type });
      else if (lostOk) c.audio = null;
      else if (c.audio || saved.get(c.id)) {
        throw Object.assign(new Error("The voice clip “{name}” can't be read. Close the app, open it again and try once more. If it doesn't help, delete that clip."), { clip: c.name });
      }
    }
  }
  async function readSound(blob) {
    if (!isBlob(blob) || !blob.size) return null;
    try { return await blob.arrayBuffer(); } catch (e) { return null; }
  }

  // Sound of new clips on the Edit screen, held in memory until Save.
  const sounds = new Map();
  async function keepSound(clip) {
    try { sounds.set(clip.id, await clip.audio.arrayBuffer()); } catch (e) { /* the clip itself is still there */ }
  }

  const removeRaw = (store, id) => run(store, "readwrite", (s) => s.delete(id));
  const clear = (store) => run(store, "readwrite", (s) => s.clear());
  const getMeta = (key) => run("meta", "readonly", (s) => s.get(key));
  const setMeta = (key, value) => run("meta", "readwrite", (s) => s.put(value, key));

  // ---------- Changes made by the user (time-stamped so sync knows what's newest) ----------

  async function save(store, item) {
    if (store === "songs") {
      // Clips taken off this song are remembered as deleted.
      const old = await run("songs", "readonly", (s) => s.get(item.id));
      const keep = new Set((item.clips || []).map((c) => c.id));
      const gone = ((old && old.clips) || []).filter((c) => !keep.has(c.id)).map((c) => c.id);
      if (gone.length) await markDeleted(gone);
    }
    item.updatedAt = Date.now();
    await put(store, item);
    changed();
  }

  async function remove(store, id) {
    const old = await run(store, "readonly", (s) => s.get(id));
    await removeRaw(store, id);
    await markDeleted([id].concat(((old && old.clips) || []).map((c) => c.id)));
    changed();
  }

  async function getDeleted() {
    return (await getMeta("deleted")) || {};
  }
  async function markDeleted(ids) {
    const deleted = await getDeleted();
    ids.forEach((id) => { deleted[id] = Date.now(); });
    await setMeta("deleted", deleted);
  }

  async function getTags() {
    const tags = await getMeta("tags");
    return tags || DEFAULT_TAGS.slice();
  }
  async function saveTags(tags) {
    await setMeta("tags", tags);
    await setMeta("tagsUpdatedAt", Date.now());
    changed();
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ---------- Space used ----------

  async function usage() {
    const songs = await all("songs");
    let clipBytes = 0, clipCount = 0, textBytes = 0;
    for (const s of songs) {
      for (const c of s.clips) {
        if (isBlob(c.audio)) { clipBytes += c.audio.size; clipCount++; }
      }
      textBytes += JSON.stringify(Object.assign({}, s, { clips: s.clips.map((c) => c.name) })).length;
    }
    let total = null, quota = null;
    if (navigator.storage && navigator.storage.estimate) {
      try { const est = await navigator.storage.estimate(); total = est.usage; quota = est.quota; } catch (e) { /* not available */ }
    }
    return { songCount: songs.length, clipBytes, clipCount, textBytes, total, quota };
  }

  // ---------- Backup ----------

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  async function dataUrlToBlob(url) {
    const res = await fetch(url);
    return res.blob();
  }

  // One JSON file with everything, audio included (as text).
  async function exportAll() {
    const songs = await all("songs");
    for (const song of songs) {
      song.clips = await Promise.all(song.clips.map(async (c) => {
        const copy = Object.assign({}, c);
        if (isBlob(c.audio)) copy.audio = await blobToDataUrl(c.audio);
        return copy;
      }));
    }
    const data = {
      app: "songs-for-the-soul",
      version: 2,
      exportedAt: new Date().toISOString(),
      tags: await getTags(),
      songs,
      sets: await all("sets")
    };
    return new Blob([JSON.stringify(data)], { type: "application/json" });
  }

  async function readBackup(text) {
    const data = JSON.parse(text);
    if (data.app !== "songs-for-the-soul" || !Array.isArray(data.songs)) {
      throw new Error("Not a Songs for the soul backup");
    }
    for (const song of data.songs) {
      upgradeSong(song);
      song.clips = await Promise.all(song.clips.map(async (c) => {
        const copy = Object.assign({}, c);
        if (typeof c.audio === "string") copy.audio = await dataUrlToBlob(c.audio);
        return copy;
      }));
    }
    return data;
  }

  // Replaces everything on this device with the backup's contents.
  async function importAll(text) {
    const data = await readBackup(text);
    await clear("songs");
    await clear("sets");
    for (const song of data.songs) await put("songs", song);
    for (const set of data.sets || []) await put("sets", set);
    await setMeta("tags", data.tags || DEFAULT_TAGS.slice());
    await setMeta("tagsUpdatedAt", Date.now());
    changed();
    return data.songs.length;
  }

  // Adds the backup's songs next to the ones here. Nothing is deleted or replaced.
  async function mergeImport(text) {
    const data = await readBackup(text);
    const have = new Set((await all("songs")).map((s) => s.id));
    let added = 0, skipped = 0;
    for (const song of data.songs) {
      if (have.has(song.id)) { skipped++; continue; }
      song.updatedAt = Date.now();
      await put("songs", song);
      added++;
    }
    // Add any new tags too.
    const tags = await getTags();
    const extra = new Set(data.tags || []);
    data.songs.forEach((s) => s.tags.forEach((t) => extra.add(t)));
    const newTags = [...extra].filter((t) => !tags.includes(t));
    if (newTags.length) await saveTags(tags.concat(newTags));
    changed();
    return { added, skipped };
  }

  return {
    all, get, put, save, keepSound, isBlob, remove, removeRaw, getTags, saveTags, getMeta, setMeta, getDeleted,
    newId, todayIso, titleCase, fixKey, upgradeSong, usage, exportAll, importAll, mergeImport, onChange
  };
})();
