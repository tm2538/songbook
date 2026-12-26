// sync.js — keeps songs, set lists, tags and voice clips the same on every device.
// The shared copy lives in a private GitHub repository (for example "songbook-data"):
//   songbook.json        all songs, set lists and tags (text only)
//   clips/<id>.<ext>     one file per voice clip or recording
// Each device keeps its own full copy, so the app still works offline.
// For each song or set, the newest change wins. Deleted things stay deleted.

const Sync = (() => {
  const DATA_FILE = "songbook.json";
  let running = false;
  let again = false;
  let timer = null;
  let listener = () => {};

  // ---------- Settings (kept on this device only) ----------

  function settings() {
    return {
      owner: localStorage.getItem("syncOwner") || "",
      repo: localStorage.getItem("syncRepo") || "songbook-data",
      token: localStorage.getItem("syncToken") || ""
    };
  }
  function configure(owner, repo, token) {
    localStorage.setItem("syncOwner", owner.trim());
    localStorage.setItem("syncRepo", repo.trim() || "songbook-data");
    localStorage.setItem("syncToken", token.trim());
  }
  function disconnect() {
    ["syncOwner", "syncRepo", "syncToken", "syncLast", "syncError"].forEach((k) => localStorage.removeItem(k));
    listener();
  }
  function isOn() {
    const s = settings();
    return !!(s.owner && s.repo && s.token);
  }
  function status() {
    return {
      on: isOn(),
      running,
      last: Number(localStorage.getItem("syncLast")) || 0,
      error: localStorage.getItem("syncError") || ""
    };
  }
  function onStatus(fn) { listener = fn; }

  // ---------- Talking to GitHub ----------

  async function api(path, options = {}) {
    const s = settings();
    const res = await fetch("https://api.github.com/repos/" + encodeURIComponent(s.owner) + "/" + encodeURIComponent(s.repo) + path, {
      method: options.method || "GET",
      cache: "no-store",
      headers: Object.assign({
        Authorization: "Bearer " + s.token,
        Accept: options.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json"
      }, options.body ? { "Content-Type": "application/json" } : {}),
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    if (!res.ok) {
      const err = new Error(explain(res.status));
      err.status = res.status;
      throw err;
    }
    return res;
  }

  function explain(code) {
    if (code === 401) return "The access key (token) isn't accepted. It may have a typo or have expired.";
    if (code === 403) return "The access key can't change this repository. Check it has Contents: Read and write.";
    if (code === 404) return "Repository not found. Check the user name and repository name, and that the key includes this repository.";
    if (code === 409 || code === 422) return "Changed on another device at the same moment.";
    return "GitHub answered with an error.";
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(",")[1] || "");
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  function clipExt(clip) {
    if (clip.ext) return clip.ext;
    const type = (clip.audio && clip.audio.type) || "";
    if (type.includes("wav")) return "wav";
    if (type.includes("mpeg") || type.includes("mp3")) return "mp3";
    if (type.includes("mp4") || type.includes("m4a") || type.includes("aac")) return "m4a";
    return "audio";
  }
  const TYPES = { wav: "audio/wav", mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac" };

  // Lists every file in the repository: path → sha. Empty repository → empty list.
  async function listFiles() {
    const repo = await (await api("")).json();
    const branch = repo.default_branch || "main";
    const files = new Map();
    try {
      const tree = await (await api("/git/trees/" + encodeURIComponent(branch) + "?recursive=1")).json();
      (tree.tree || []).forEach((f) => { if (f.type === "blob") files.set(f.path, f.sha); });
    } catch (e) {
      if (e.status !== 409 && e.status !== 404) throw e; // 409 = repository has no files yet
    }
    return files;
  }

  async function putFile(path, base64, sha, message) {
    return api("/contents/" + path, { method: "PUT", body: Object.assign({ message, content: base64 }, sha ? { sha } : {}) });
  }

  // Text of an object with its keys in a fixed order, so two copies can be compared.
  function sameOrder(value) {
    return JSON.stringify(value, (k, v) => (v && typeof v === "object" && !Array.isArray(v)
      ? Object.keys(v).sort().reduce((o, key) => { o[key] = v[key]; return o; }, {})
      : v));
  }

  // ---------- One full sync ----------

  async function syncOnce() {
    const files = await listFiles();

    // 1. Read the shared copy.
    let remote = { songs: [], sets: [], tags: null, tagsUpdatedAt: 0, deleted: {} };
    if (files.has(DATA_FILE)) {
      remote = Object.assign(remote, await (await api("/contents/" + DATA_FILE, { raw: true })).json());
    }

    // 2. Merge with this device.
    const localSongs = await DB.all("songs");
    const localSets = await DB.all("sets");
    const deleted = Object.assign({}, remote.deleted || {});
    Object.entries(await DB.getDeleted()).forEach(([id, t]) => { deleted[id] = Math.max(t, deleted[id] || 0); });

    let changedHere = false;
    const haveAudio = new Map(); // voice clips already on this device
    localSongs.forEach((s) => s.clips.forEach((c) => { if (c.audio) haveAudio.set(c.id, c.audio); }));

    async function mergeList(store, localList, remoteList, withClips) {
      const local = new Map(localList.map((x) => [x.id, x]));
      const far = new Map(remoteList.map((x) => [x.id, x]));
      const result = [];
      for (const id of new Set([...local.keys(), ...far.keys()])) {
        const l = local.get(id), r = far.get(id);
        const win = !r || (l && (l.updatedAt || 0) >= (r.updatedAt || 0)) ? l : r;
        if (deleted[id] && deleted[id] >= (win.updatedAt || 0)) {
          if (l) { await DB.removeRaw(store, id); changedHere = true; }
          continue;
        }
        if (win === r) {
          // The other device has the newer version: save it here, keeping sound we already have.
          const copy = withClips ? DB.upgradeSong(JSON.parse(JSON.stringify(r))) : JSON.parse(JSON.stringify(r));
          if (withClips) copy.clips.forEach((c) => { c.audio = haveAudio.get(c.id) || null; });
          await DB.put(store, copy, true);
          changedHere = true;
          result.push(copy);
        } else {
          result.push(l);
        }
      }
      return result;
    }

    const songs = await mergeList("songs", localSongs, remote.songs || [], true);
    const sets = await mergeList("sets", localSets, remote.sets || [], false);

    // Tags: the newest list wins; tags that songs still use are never lost.
    const localTagsAt = (await DB.getMeta("tagsUpdatedAt")) || 0;
    let tags = await DB.getTags();
    let tagsAt = localTagsAt;
    if (remote.tags && (remote.tagsUpdatedAt || 0) > localTagsAt) {
      tags = remote.tags.slice();
      tagsAt = remote.tagsUpdatedAt;
    }
    songs.forEach((s) => s.tags.forEach((t) => { if (!tags.includes(t)) tags.push(t); }));
    if (JSON.stringify(tags) !== JSON.stringify(await DB.getTags())) {
      await DB.setMeta("tags", tags);
      changedHere = true;
    }
    await DB.setMeta("tagsUpdatedAt", tagsAt);
    await DB.setMeta("deleted", deleted);

    // 3. Upload new voice clips (each one only once).
    for (const song of songs) {
      for (const clip of song.clips) {
        if (!DB.isBlob(clip.audio)) continue;
        const path = "clips/" + clip.id + "." + clipExt(clip);
        if (files.has(path)) continue;
        await putFile(path, await blobToBase64(clip.audio), null, "Add voice clip");
        files.set(path, "new");
      }
    }

    // 4. Save the merged copy back to GitHub if anything differs.
    const shared = {
      app: "songs-for-the-soul",
      version: 2,
      tags, tagsUpdatedAt: tagsAt, deleted,
      songs: songs.map((s) => Object.assign({}, s, {
        clips: s.clips.map((c) => ({ id: c.id, name: c.name, durationSec: c.durationSec, date: c.date, ext: clipExt(c) }))
      })),
      sets
    };
    const sortById = (a, b) => (a.id < b.id ? -1 : 1);
    shared.songs.sort(sortById);
    shared.sets.sort(sortById);
    const before = sameOrder({ tags: remote.tags, tagsUpdatedAt: remote.tagsUpdatedAt, deleted: remote.deleted, songs: (remote.songs || []).slice().sort(sortById), sets: (remote.sets || []).slice().sort(sortById) });
    const after = sameOrder({ tags: shared.tags, tagsUpdatedAt: shared.tagsUpdatedAt, deleted: shared.deleted, songs: shared.songs, sets: shared.sets });
    if (before !== after) {
      const text = JSON.stringify(shared, null, 1);
      await putFile(DATA_FILE, await blobToBase64(new Blob([text])), files.get(DATA_FILE), "Update songs");
    }

    // 5. Download voice clips this device doesn't have yet.
    for (const song of songs) {
      let got = false;
      for (const clip of song.clips) {
        if (clip.audio) continue;
        const ext = clip.ext || "wav";
        const path = "clips/" + clip.id + "." + ext;
        if (!files.has(path)) continue;
        const blob = await (await api("/contents/" + path, { raw: true })).blob();
        clip.audio = new Blob([blob], { type: TYPES[ext] || "audio/wav" });
        got = true;
      }
      if (got) { await DB.put("songs", song); changedHere = true; }
    }

    // 6. Remove files of deleted voice clips.
    for (const [path, sha] of files) {
      const m = path.match(/^clips\/([^.]+)\./);
      if (m && deleted[m[1]] && sha !== "new") {
        try { await api("/contents/" + path, { method: "DELETE", body: { message: "Delete voice clip", sha } }); } catch (e) { /* try next time */ }
      }
    }

    return changedHere;
  }

  // Runs a sync now. Resolves true when something on this device changed.
  async function run() {
    if (!isOn() || !navigator.onLine) return false;
    if (running) { again = true; return false; }
    running = true;
    listener();
    let changedHere = false;
    try {
      try {
        changedHere = await syncOnce();
      } catch (e) {
        // Another device saved at the same moment: read again and retry once.
        if (e.status === 409 || e.status === 422) changedHere = await syncOnce();
        else throw e;
      }
      localStorage.setItem("syncLast", Date.now());
      localStorage.removeItem("syncError");
    } catch (e) {
      localStorage.setItem("syncError", e.status ? e.message : (navigator.onLine ? "Couldn't reach GitHub." : "Couldn't reach GitHub. No internet."));
    }
    running = false;
    listener(changedHere);
    if (again) { again = false; return run(); }
    return changedHere;
  }

  // Sync a few seconds after a change (several quick changes → one sync).
  function soon() {
    if (!isOn()) return;
    clearTimeout(timer);
    timer = setTimeout(run, 3000);
  }

  // Checks the user name, repository and key before saving them.
  async function test(owner, repo, token) {
    const res = await fetch("https://api.github.com/repos/" + encodeURIComponent(owner.trim()) + "/" + encodeURIComponent(repo.trim()), {
      cache: "no-store",
      headers: { Authorization: "Bearer " + token.trim(), Accept: "application/vnd.github+json" }
    });
    if (!res.ok) throw new Error(explain(res.status));
    const info = await res.json();
    if (!info.private) throw new Error("This repository is public. Make it private first, so your songs stay yours.");
    if (info.permissions && !info.permissions.push) throw new Error(explain(403));
    return true;
  }

  return { clipExt, settings, configure, disconnect, isOn, status, onStatus, run, soon, test };
})();
