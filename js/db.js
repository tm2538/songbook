// db.js — everything is saved on the phone in IndexedDB.
// Stores: "songs", "sets", and "meta" (holds the tag list).

const DB = (() => {
  const NAME = "songs-for-the-soul";
  const VERSION = 1;
  const DEFAULT_TAGS = ["English", "Español", "Русский", "Mantras"];
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("songs")) db.createObjectStore("songs", { keyPath: "id" });
        if (!db.objectStoreNames.contains("sets")) db.createObjectStore("sets", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  // Runs fn(store) inside a transaction and resolves with the request result.
  async function run(storeName, mode, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const req = fn(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  const all = (store) => run(store, "readonly", (s) => s.getAll());
  const get = (store, id) => run(store, "readonly", (s) => s.get(id));
  const put = (store, item) => run(store, "readwrite", (s) => s.put(item));
  const remove = (store, id) => run(store, "readwrite", (s) => s.delete(id));
  const clear = (store) => run(store, "readwrite", (s) => s.clear());

  async function getTags() {
    const tags = await run("meta", "readonly", (s) => s.get("tags"));
    return tags || DEFAULT_TAGS.slice();
  }
  const saveTags = (tags) => run("meta", "readwrite", (s) => s.put(tags, "tags"));

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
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
      song.clips = await Promise.all((song.clips || []).map(async (c) => {
        const copy = Object.assign({}, c);
        if (c.audio instanceof Blob) copy.audio = await blobToDataUrl(c.audio);
        return copy;
      }));
    }
    const data = {
      app: "songs-for-the-soul",
      version: 1,
      exportedAt: new Date().toISOString(),
      tags: await getTags(),
      songs,
      sets: await all("sets")
    };
    return new Blob([JSON.stringify(data)], { type: "application/json" });
  }

  // Replaces everything on the phone with the backup's contents.
  async function importAll(text) {
    const data = JSON.parse(text);
    if (data.app !== "songs-for-the-soul" || !Array.isArray(data.songs)) {
      throw new Error("Not a Songs for the soul backup");
    }
    for (const song of data.songs) {
      song.clips = await Promise.all((song.clips || []).map(async (c) => {
        const copy = Object.assign({}, c);
        if (typeof c.audio === "string") copy.audio = await dataUrlToBlob(c.audio);
        return copy;
      }));
    }
    await clear("songs");
    await clear("sets");
    for (const song of data.songs) await put("songs", song);
    for (const set of data.sets || []) await put("sets", set);
    await saveTags(data.tags || DEFAULT_TAGS.slice());
    return data.songs.length;
  }

  return { all, get, put, remove, getTags, saveTags, newId, exportAll, importAll };
})();
