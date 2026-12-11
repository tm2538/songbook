JS
now
// app.js — the screens. Each screen is drawn by one function below.
// Pages: #/ (songs), #/song/ID, #/song/ID/edit, #/new, #/sets, #/set/ID,
//        #/set/ID/edit, #/newset, #/perform/SETID/NUMBER
 
const app = document.getElementById("app");
 
// ---------- Small helpers ----------
 
// el("button", {class: "btn", onclick: fn}, "Text", childElement, ...)
function el(tag, props, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}
 
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  next: '<path d="M9 18l6-6-6-6"/>',
  songs: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  sets: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" stroke="none"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>'
};
function icon(name, size = 20) {
  const span = document.createElement("span");
  span.className = "icon";
  span.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  return span;
}
 
// Lowercase, no accents, ё→е, so "cancion" finds "Canción".
function fold(text) {
  return (text || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ё/g, "е");
}
 
function byTitle(a, b) {
  return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
}
 
function formatDate(iso) {
  if (!iso) return "No date";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
 
function formatShortDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
 
function formatTime(sec) {
  sec = Math.round(sec);
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}
 
function todayIso() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
 
function tagPills(tags) {
  return (tags || []).map((t) => el("span", { class: "tag", text: t }));
}
 
function onLongPress(node, fn) {
  let t = null;
  const cancel = () => clearTimeout(t);
  node.addEventListener("pointerdown", () => { t = setTimeout(() => { t = null; fn(); }, 600); });
  ["pointerup", "pointerleave", "pointercancel", "pointermove"].forEach((e) => node.addEventListener(e, cancel));
}
 
function tabBar(active) {
  return el("nav", { class: "tabbar" },
    el("a", { href: "#/", class: "tab" + (active === "songs" ? " active" : "") }, icon("songs", 22), "Songs"),
    el("a", { href: "#/sets", class: "tab" + (active === "sets" ? " active" : "") }, icon("sets", 22), "Set lists")
  );
}
 
// ---------- App state that lives only while the app is open ----------
 
const state = {
  search: "",
  tagFilter: "All",
  transpose: {}, // song id → steps
  textSize: Number(localStorage.getItem("textSize")) || 18
};
 
// Things to stop when leaving a page (audio, auto-scroll, recording, screen lock).
let cleanups = [];
function onLeave(fn) { cleanups.push(fn); }
 
let player = null; // the one Audio element playing a clip
function stopAudio() {
  if (player) { player.pause(); URL.revokeObjectURL(player.src); player = null; }
}
 
// ---------- Router ----------
 
async function route() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  stopAudio();
  const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const [page, id, extra] = parts;
  window.scrollTo(0, 0);
  try {
    if (page === "song" && extra === "edit") await showEdit(id);
    else if (page === "song") await showSong(id, null);
    else if (page === "new") await showEdit(null);
    else if (page === "sets") await showSets();
    else if (page === "set" && extra === "edit") await showSetForm(id);
    else if (page === "set") await showSet(id);
    else if (page === "newset") await showSetForm(null);
    else if (page === "perform") await showPerform(id, Number(extra) || 1);
    else await showIndex();
  } catch (err) {
    console.error(err);
    app.replaceChildren(el("div", { class: "page" }, el("p", { text: "Something went wrong: " + err.message }), el("a", { href: "#/", class: "link", text: "Back to songs" })));
  }
}
 
function render(...nodes) {
  app.replaceChildren(...nodes);
}
 
// ---------- 1. Songs index ----------
 
async function showIndex() {
  const [songs, tags] = await Promise.all([DB.all("songs"), DB.getTags()]);
  songs.sort(byTitle);
  if (state.tagFilter !== "All" && !tags.includes(state.tagFilter)) state.tagFilter = "All";
 
  const list = el("div", { class: "song-list" });
  const count = el("p", { class: "count" });
  const chips = el("div", { class: "chips" });
 
  // Search text for each song, prepared once.
  const haystack = new Map(songs.map((s) => [s.id, fold(s.title + "\n" + s.artist + "\n" + Chords.plainText(s.body))]));
 
  function drawChips() {
    chips.replaceChildren(
      ...["All", ...tags].map((t) => {
        const chip = el("button", {
          class: "chip" + (state.tagFilter === t ? " on" : ""),
          text: t,
          onclick: () => { state.tagFilter = t; drawChips(); drawList(); }
        });
        if (t !== "All") onLongPress(chip, () => deleteTag(t));
        return chip;
      }),
      el("button", { class: "chip chip-add", "aria-label": "New tag", text: "+", onclick: addTag })
    );
  }
 
  async function addTag() {
    const name = (prompt("New tag name") || "").trim();
    if (!name || tags.includes(name)) return;
    tags.push(name);
    await DB.saveTags(tags);
    drawChips();
  }
 
  async function deleteTag(t) {
    if (!confirm(`Delete the tag "${t}"? It will be removed from every song.`)) return;
    tags.splice(tags.indexOf(t), 1);
    await DB.saveTags(tags);
    for (const s of songs) {
      if ((s.tags || []).includes(t)) {
        s.tags = s.tags.filter((x) => x !== t);
        await DB.put("songs", s);
      }
    }
    if (state.tagFilter === t) state.tagFilter = "All";
    drawChips();
    drawList();
  }
 
  function drawList() {
    const q = fold(state.search.trim());
    const shown = songs.filter((s) =>
      (state.tagFilter === "All" || (s.tags || []).includes(state.tagFilter)) &&
      (!q || haystack.get(s.id).includes(q)));
    count.textContent = shown.length + (shown.length === 1 ? " song" : " songs") + " · A–Z";
    list.replaceChildren(...shown.map((s) =>
      el("a", { class: "row", href: "#/song/" + encodeURIComponent(s.id) },
        el("span", { class: "row-main" },
          el("span", { class: "row-title", text: s.title }),
          el("span", { class: "row-sub" }, s.artist ? el("span", { text: s.artist }) : null, tagPills(s.tags))
        ),
        el("span", { class: "row-key", text: s.key || "" })
      )));
    if (!songs.length) {
      list.append(el("p", { class: "empty", text: "No songs yet. Tap the gold + to add your first song." }));
    } else if (!shown.length) {
      list.append(el("p", { class: "empty", text: "No songs match." }));
    }
  }
 
  const search = el("input", {
    type: "search", placeholder: "Search title, artist or lyric", "aria-label": "Search songs",
    value: state.search,
    oninput: (e) => { state.search = e.target.value; drawList(); }
  });
 
  drawChips();
  drawList();
 
  render(
    el("header", { class: "page index-head" },
      el("h1", { class: "app-title", text: "Песни для души" }),
      el("p", { class: "app-subtitle", text: "Canciones para el alma" }),
      el("label", { class: "search" }, icon("search", 18), search),
      chips
    ),
    el("main", { class: "page with-tabs" }, count, list, backupBox()),
    el("a", { href: "#/new", class: "fab", "aria-label": "Add song" }, icon("plus", 24)),
    tabBar("songs")
  );
}
 
// Backup and restore, shown at the bottom of the songs list.
function backupBox() {
  const status = el("p", { class: "hint" });
  // Shows which version of the app is running (the name of the phone's saved copy).
  const version = el("p", { class: "hint" });
  if (window.caches) caches.keys().then((keys) => {
    const name = keys.find((k) => k.startsWith("songbook-v"));
    if (name) version.textContent = "App version " + name.replace("songbook-v", "");
  });
  const saveBtn = el("button", { class: "btn-outline small", text: "Save backup" });
  const input = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  const restoreBtn = el("button", { class: "btn-outline small", text: "Restore backup", onclick: () => input.click() });
 
  let readyFile = null;
  saveBtn.addEventListener("click", async () => {
    if (readyFile) return shareFile(readyFile);
    status.textContent = "Preparing backup…";
    const blob = await DB.exportAll();
    readyFile = new File([blob], "songs-backup-" + todayIso() + ".json", { type: "application/json" });
    // iPhone needs a fresh tap to open the share sheet, so ask for one.
    saveBtn.textContent = "Tap again to save the file";
    status.textContent = "Backup ready. Choose “Save to Files”, then iCloud Drive.";
  });
 
  async function shareFile(file) {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: file.name }); } catch (e) { /* closed */ }
    } else {
      const a = el("a", { href: URL.createObjectURL(file), download: file.name });
      document.body.append(a);
      a.click();
      a.remove();
    }
  }
 
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    if (!confirm("Restoring replaces ALL songs, set lists and voice notes on this phone with the ones in the backup. Continue?")) return;
    try {
      const n = await DB.importAll(await file.text());
      alert(`Restored ${n} songs.`);
      route();
    } catch (e) {
      alert("That file couldn't be restored. " + e.message);
    }
  });
 
  return el("section", { class: "backup" },
    el("p", { class: "label", text: "Backup" }),
    el("div", { class: "button-row" }, saveBtn, restoreBtn, input),
    status,
    version
  );
}
 
// ---------- 2. Song page ----------
 
async function showPerform(setId, n) {
  const set = await DB.get("sets", setId);
  if (!set) return notFound("This set list no longer exists.");
  const ids = set.items.filter((i) => i !== "break");
  if (!ids.length) { alert("This set has no songs yet."); location.hash = "#/set/" + encodeURIComponent(setId); return; }
  n = Math.min(Math.max(1, n), ids.length);
  // The song after this one is a set break?
  const breakAfter = set.items[set.items.indexOf(ids[n - 1]) + 1] === "break";
  await showSong(ids[n - 1], { set, n, total: ids.length, breakAfter });
}
 
async function showSong(id, perform) {
  const song = await DB.get("songs", id);
  if (!song) return notFound("This song isn't in your songbook.");
  song.clips = song.clips || [];
  const links = song.links || {};
 
  const steps = () => state.transpose[song.id] || 0;
  const keyBox = el("div", { class: "key-value" });
  const sheet = el("div", { class: "sheet" });
 
  function drawSheet() {
    const s = steps();
    const shownKey = Chords.transposeKey(song.key, s);
    keyBox.textContent = shownKey || (s ? (s > 0 ? "+" : "") + s : "—");
    const flats = shownKey ? Chords.useFlats(shownKey) : null;
    sheet.style.fontSize = state.textSize + "px";
    sheet.replaceChildren(...Chords.parse(song.body).map((b) => {
      if (b.type === "blank") return el("div", { class: "blank" });
      if (b.type === "section") return el("p", { class: "section", text: b.text });
      return el("div", { class: "line" + (b.hasChords ? " has-chords" : "") },
        b.segs.map((seg) => {
          const useFlats = flats === null ? seg.chord.includes("b") : flats;
          return el("span", { class: "seg" },
            b.hasChords ? el("b", { class: "chord", text: Chords.transpose(seg.chord, s, useFlats) || " " }) : null,
            el("span", { class: "lyric", text: seg.text || " " }));
        }));
    }));
    if (!song.body || !song.body.trim()) sheet.append(el("p", { class: "empty", text: "No lyrics yet. Tap Edit to add them." }));
  }
 
  function shift(by) {
    // Keep it between -5 and +6 semitones.
    let s = (((steps() + by) % 12) + 12) % 12;
    if (s > 6) s -= 12;
    state.transpose[song.id] = s;
    drawSheet();
  }
 
  // Text size
  const sizeRow = el("div", { class: "size-row", hidden: true },
    el("button", { class: "round", "aria-label": "Smaller text", text: "A−", onclick: () => setSize(-2) }),
    el("span", { class: "hint", text: "Text size" }),
    el("button", { class: "round", "aria-label": "Bigger text", text: "A+", onclick: () => setSize(2) })
  );
  function setSize(by) {
    state.textSize = Math.min(36, Math.max(12, state.textSize + by));
    localStorage.setItem("textSize", state.textSize);
    drawSheet();
  }
 
  // Voice notes
  const voice = el("section", { class: "voice", id: "voice" });
  const micCount = el("span", { text: song.clips.length });
  async function saveSong() {
    await DB.put("songs", song);
    micCount.textContent = song.clips.length;
  }
  function drawVoice() {
    voice.replaceChildren(
      el("div", { class: "voice-head" },
        el("p", { class: "label", text: "Voice notes" }),
        el("span", { class: "hint", text: "up to 60 s each" })),
      ...song.clips.map((c) => clipRow(c, {
        onRename: async (name) => { c.name = name; await saveSong(); drawVoice(); },
        onDelete: async () => { song.clips = song.clips.filter((x) => x !== c); await saveSong(); drawVoice(); }
      })),
      recorderPanel(song.clips.length, async (clip) => { song.clips.push(clip); await saveSong(); drawVoice(); })
    );
  }
 
  // Auto-scroll
  let scrolling = false;
  let speed = Number(localStorage.getItem("scrollSpeed")) || 20; // pixels per second
  let lastTime = 0;
  let carry = 0;
  const scrollBtn = el("button", { class: "fab fab-wide", onclick: toggleScroll });
  const speedBox = el("div", { class: "speed", hidden: true },
    el("button", { class: "round small-round", "aria-label": "Slower", text: "−", onclick: () => setSpeed(-5) }),
    el("button", { class: "round small-round", "aria-label": "Faster", text: "+", onclick: () => setSpeed(5) }));
  function setSpeed(by) {
    speed = Math.min(120, Math.max(5, speed + by));
    localStorage.setItem("scrollSpeed", speed);
  }
  function drawScrollBtn() {
    scrollBtn.replaceChildren(icon(scrolling ? "pause" : "play", 18), scrolling ? "Stop" : "Auto-scroll");
    speedBox.hidden = !scrolling;
  }
  function frame(t) {
    if (!scrolling) return;
    if (lastTime) {
      carry += (speed * (t - lastTime)) / 1000;
      const px = Math.floor(carry);
      if (px >= 1) { window.scrollBy(0, px); carry -= px; }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) { toggleScroll(); return; }
    }
    lastTime = t;
    requestAnimationFrame(frame);
  }
  function toggleScroll() {
    scrolling = !scrolling;
    lastTime = 0;
    carry = 0;
    drawScrollBtn();
    if (scrolling) requestAnimationFrame(frame);
  }
  onLeave(() => { scrolling = false; });
 
  keepScreenOn();
  drawSheet();
  drawVoice();
  drawScrollBtn();
 
  // Top bar: in a set, "back" goes to the set.
  const backHref = perform ? "#/set/" + encodeURIComponent(perform.set.id) : "#/";
  const backText = perform ? perform.set.name || "Set" : "Index";
 
  const linkChips = [
    links.spotify && el("a", { class: "link-chip", href: links.spotify, target: "_blank", rel: "noopener" }, el("span", { class: "dot dot-spotify" }), "Spotify"),
    links.youtube && el("a", { class: "link-chip", href: links.youtube, target: "_blank", rel: "noopener" }, el("span", { class: "dot dot-youtube" }), "YouTube"),
    links.chords && el("a", { class: "link-chip", href: links.chords, target: "_blank", rel: "noopener" }, "Chords site")
  ].filter(Boolean);
 
  const nodes = [
    el("header", { class: "page song-head" },
      el("div", { class: "topbar" },
        el("a", { href: backHref, class: "back" }, icon("back"), backText),
        perform ? el("span", { class: "hint", text: perform.n + " / " + perform.total }) : null,
        el("a", { href: "#/song/" + encodeURIComponent(song.id) + "/edit", class: "edit-link", text: "Edit" })
      ),
      el("h1", { class: "song-title", text: song.title }),
      song.artist ? el("p", { class: "song-artist", text: song.artist }) : null,
      linkChips.length ? el("div", { class: "link-row" }, linkChips) : null,
      el("div", { class: "controls" },
        el("div", { class: "key-control" },
          el("button", { class: "round", "aria-label": "Transpose down", text: "−", onclick: () => shift(-1) }),
          el("div", { class: "key-box" }, el("div", { class: "label", text: "Key" }), keyBox),
          el("button", { class: "round", "aria-label": "Transpose up", text: "+", onclick: () => shift(1) })
        ),
        el("div", { class: "button-row" },
          el("a", { href: "#voice", class: "pill", "aria-label": "Voice notes", onclick: (e) => { e.preventDefault(); voice.scrollIntoView({ behavior: "smooth" }); } }, icon("mic", 18), micCount),
          el("button", { class: "pill", text: "Aa", "aria-label": "Text size", onclick: () => { sizeRow.hidden = !sizeRow.hidden; } })
        )
      ),
      sizeRow
    ),
    el("main", { class: "page song-body" + (perform ? " performing" : "") },
      sheet,
      perform && perform.breakAfter ? el("div", { class: "break-line" }, el("span"), "Set break", el("span")) : null,
      voice),
    el("div", { class: "fab-row" + (perform ? " above-perform" : "") }, speedBox, scrollBtn)
  ];
 
  if (perform) {
    const go = (n) => { location.hash = "#/perform/" + encodeURIComponent(perform.set.id) + "/" + n; };
    const prev = () => { if (perform.n > 1) go(perform.n - 1); };
    const next = () => { if (perform.n < perform.total) go(perform.n + 1); };
    nodes.push(el("nav", { class: "perform-bar" },
      el("button", { class: "perform-btn", disabled: perform.n === 1, onclick: prev }, icon("back"), "Previous"),
      el("span", { class: "hint", text: perform.n + " of " + perform.total }),
      el("button", { class: "perform-btn", disabled: perform.n === perform.total, onclick: next }, "Next", icon("next"))
    ));
    // Swipe left = next song, swipe right = previous song.
    let sx = 0, sy = 0;
    const ts = (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; };
    const te = (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 50) (dx < 0 ? next : prev)();
    };
    document.addEventListener("touchstart", ts, { passive: true });
    document.addEventListener("touchend", te, { passive: true });
    onLeave(() => { document.removeEventListener("touchstart", ts); document.removeEventListener("touchend", te); });
  }
 
  render(...nodes);
}
 
// Keeps the iPhone screen awake while a song is open (iOS 16.4 and newer).
function keepScreenOn() {
  if (!("wakeLock" in navigator)) return;
  let lock = null;
  const ask = () => navigator.wakeLock.request("screen").then((l) => { lock = l; }).catch(() => {});
  const again = () => { if (document.visibilityState === "visible") ask(); };
  ask();
  document.addEventListener("visibilitychange", again);
  onLeave(() => { document.removeEventListener("visibilitychange", again); if (lock) lock.release(); });
}
 
// One voice note row: play, name, length · date, ⋯ menu.
function clipRow(clip, { onRename, onDelete }) {
  const playBtn = el("button", { class: "play", "aria-label": "Play " + clip.name });
  const setIcon = (playing) => playBtn.replaceChildren(icon(playing ? "pause" : "play", 16));
  setIcon(false);
  playBtn.addEventListener("click", () => {
    if (player && player.dataset.clip === clip.id && !player.paused) { player.pause(); setIcon(false); return; }
    stopAudio();
    document.querySelectorAll(".voice .play").forEach((b) => b.replaceChildren(icon("play", 16)));
    player = new Audio(URL.createObjectURL(clip.audio));
    player.dataset.clip = clip.id;
    player.onended = () => setIcon(false);
    player.play().then(() => setIcon(true)).catch(() => alert("This clip can't be played."));
  });
 
  const menu = el("div", { class: "clip-menu", hidden: true },
    el("button", { text: "Rename", onclick: () => {
      const name = (prompt("Clip name", clip.name) || "").trim();
      menu.hidden = true;
      if (name) onRename(name);
    } }),
    el("button", { class: "danger", text: "Delete", onclick: () => {
      menu.hidden = true;
      if (confirm(`Delete the clip "${clip.name}"?`)) onDelete();
    } })
  );
 
  return el("div", { class: "clip" },
    el("div", { class: "clip-row" },
      playBtn,
      el("span", { class: "clip-text" },
        el("span", { class: "clip-name", text: clip.name }),
        el("span", { class: "hint", text: formatTime(clip.durationSec) + " · " + formatShortDate(clip.date) })),
      el("button", { class: "more", "aria-label": "Clip options", text: "⋯", onclick: () => { menu.hidden = !menu.hidden; } })
    ),
    menu
  );
}
 
// "Record new clip" button that turns into the recording panel.
// onSaved receives the new clip object.
function recorderPanel(existingCount, onSaved) {
  const box = el("div");
  function idle() {
    box.replaceChildren(el("button", { class: "record-btn", onclick: begin },
      el("span", { class: "rec-dot" }), "Record new clip · max 60 s"));
  }
  async function begin() {
    if (Recorder.isRecording()) return;
    stopAudio();
    const time = el("span", { text: "0:00" });
    const bar = el("div", { class: "rec-fill" });
    box.replaceChildren(el("div", { class: "rec-panel" },
      el("div", { class: "rec-top" },
        el("span", { class: "rec-label" }, el("span", { class: "rec-dot small" }), "Recording…"),
        el("span", {}, time, el("span", { class: "hint", text: " / 1:00" }))),
      el("div", { class: "rec-bar" }, bar),
      el("button", { class: "btn-record", text: "Stop & save", onclick: () => Recorder.stop() })
    ));
    try {
      await Recorder.start(
        (s) => { time.textContent = formatTime(Math.floor(s)); bar.style.width = (s / Recorder.MAX_SECONDS) * 100 + "%"; },
        (blob, seconds) => {
          const name = (prompt("Name this clip", "Clip " + (existingCount + 1)) || "").trim() || "Clip " + (existingCount + 1);
          onSaved({ id: DB.newId(), name, durationSec: seconds, date: new Date().toISOString(), audio: blob });
        });
    } catch (e) {
      alert("Couldn't start recording. " + (e.message || "Please allow the microphone."));
      idle();
    }
  }
  onLeave(() => Recorder.stop());
  idle();
  return box;
}
 
// ---------- 5. Add / Edit song ----------
 
async function showEdit(id) {
  const existing = id ? await DB.get("songs", id) : null;
  if (id && !existing) return notFound("This song isn't in your songbook.");
  const tags = await DB.getTags();
  const draft = existing
    ? Object.assign({}, existing, { tags: (existing.tags || []).slice(), links: Object.assign({}, existing.links), clips: (existing.clips || []).slice() })
    : { id: DB.newId(), title: "", artist: "", key: "", tags: state.tagFilter !== "All" ? [state.tagFilter] : [], links: {}, body: "", clips: [] };
 
  const field = (label, value, props = {}) => {
    const input = el("input", Object.assign({ class: "field", value: value || "", "aria-label": label }, props));
    return input;
  };
  const title = field("Title", draft.title, { autocomplete: "off" });
  const artist = field("Artist", draft.artist, { autocomplete: "off" });
  const key = field("Key", draft.key, { autocomplete: "off", autocapitalize: "characters", placeholder: "G" });
  const spotify = field("Spotify link", draft.links.spotify, { type: "url", placeholder: "Spotify link" });
  const youtube = field("YouTube link", draft.links.youtube, { type: "url", placeholder: "YouTube link" });
  const chordsLink = field("Chords site link", draft.links.chords, { type: "url", placeholder: "Chords site link" });
  const body = el("textarea", { class: "field lyrics", "aria-label": "Lyrics and chords", spellcheck: "false", autocapitalize: "sentences" });
  body.value = draft.body || "";
 
  const tagBox = el("div", { class: "chips wrap" });
  function drawTags() {
    tagBox.replaceChildren(
      ...tags.map((t) => el("button", {
        type: "button",
        class: "chip" + (draft.tags.includes(t) ? " on" : ""),
        text: t + (draft.tags.includes(t) ? " ✓" : ""),
        onclick: () => {
          draft.tags = draft.tags.includes(t) ? draft.tags.filter((x) => x !== t) : draft.tags.concat(t);
          drawTags();
        }
      })),
      el("button", { type: "button", class: "chip chip-add-text", text: "+ New tag", onclick: async () => {
        const name = (prompt("New tag name") || "").trim();
        if (!name) return;
        if (!tags.includes(name)) { tags.push(name); await DB.saveTags(tags); }
        if (!draft.tags.includes(name)) draft.tags.push(name);
        drawTags();
      } })
    );
  }
  drawTags();
 
  const clipsBox = el("div");
  function drawClips() {
    clipsBox.replaceChildren(
      ...draft.clips.map((c) => el("div", { class: "clip-row edit-clip" },
        el("button", { type: "button", class: "clip-name-btn", onclick: () => {
          const name = (prompt("Clip name", c.name) || "").trim();
          if (name) { c.name = name; drawClips(); }
        } }, el("b", { text: c.name }), el("span", { class: "hint", text: " · " + formatTime(c.durationSec) })),
        el("button", { type: "button", class: "text-danger", text: "Delete", onclick: () => {
          if (confirm(`Delete the clip "${c.name}"?`)) { draft.clips = draft.clips.filter((x) => x !== c); drawClips(); }
        } })
      )),
      recorderPanel(draft.clips.length, (clip) => { draft.clips.push(clip); drawClips(); })
    );
  }
  drawClips();
 
  const backHref = existing ? "#/song/" + encodeURIComponent(id) : "#/";
 
  async function save() {
    draft.title = title.value.trim();
    if (!draft.title) { alert("Please give the song a title."); title.focus(); return; }
    if (Recorder.isRecording()) { alert("Please stop the recording first."); return; }
    draft.artist = artist.value.trim();
    draft.key = key.value.trim();
    draft.links = { spotify: spotify.value.trim(), youtube: youtube.value.trim(), chords: chordsLink.value.trim() };
    draft.body = Chords.toBrackets(body.value).replace(/\s+$/, "");
    await DB.put("songs", draft);
    location.hash = "#/song/" + encodeURIComponent(draft.id);
  }
 
  async function del() {
    if (!confirm(`Delete "${existing.title}" and its voice notes? This can't be undone.`)) return;
    await DB.remove("songs", existing.id);
    // Take it out of set lists too.
    for (const set of await DB.all("sets")) {
      if (set.items.includes(existing.id)) {
        set.items = set.items.filter((x) => x !== existing.id);
        await DB.put("sets", set);
      }
    }
    location.hash = "#/";
  }
 
  const labelled = (text, ...children) => el("div", { class: "group" }, el("span", { class: "label", text }), ...children);
 
  render(
    el("header", { class: "edit-head" },
      el("a", { href: backHref, class: "cancel", text: "Cancel" }),
      el("h1", { text: existing ? "Edit song" : "Add song" }),
      el("button", { class: "btn-gold small", text: "Save", onclick: save })
    ),
    el("main", { class: "page edit-body" },
      labelled("Title", title),
      el("div", { class: "two-col" }, labelled("Artist", artist), el("div", { class: "key-col" }, labelled("Key", key))),
      labelled("Tags", tagBox),
      labelled("Links", spotify, youtube, chordsLink),
      labelled("Lyrics & chords", body,
        el("p", { class: "hint", html: "Put chords in [brackets] before the word, like <b>[G]Amazing [G7]grace</b>, or paste chords on the line above the words. Section names go on their own line, like <b>[Chorus]</b>." })),
      labelled("Voice notes", clipsBox),
      el("button", { class: "btn-gold wide", text: "Save", onclick: save }),
      existing ? el("button", { class: "btn-danger wide", text: "Delete song", onclick: del }) : null
    )
  );
  if (!existing) title.focus();
}
 
// ---------- 3. Set lists ----------
 
async function showSets() {
  const [sets, songs] = await Promise.all([DB.all("sets"), DB.all("songs")]);
  const titles = new Map(songs.map((s) => [s.id, s.title]));
  const today = todayIso();
  const upcoming = sets.filter((s) => !s.date || s.date >= today).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  const past = sets.filter((s) => s.date && s.date < today).sort((a, b) => b.date.localeCompare(a.date));
 
  const card = (set, isPast) => {
    const ids = set.items.filter((i) => i !== "break" && titles.has(i));
    const breaks = set.items.filter((i) => i === "break").length;
    const meta = [set.venue, ids.length + (ids.length === 1 ? " song" : " songs"), breaks ? breaks + (breaks === 1 ? " break" : " breaks") : null].filter(Boolean).join(" · ");
    const preview = !isPast && ids.length
      ? el("span", { class: "card-preview" },
        ids.slice(0, 3).map((id, i) => el("span", { text: (i + 1) + ". " + titles.get(id) })),
        ids.length > 3 ? el("span", { class: "hint", text: "+" + (ids.length - 3) + " more" }) : null)
      : null;
    return el("a", { class: "card" + (isPast ? " past" : ""), href: "#/set/" + encodeURIComponent(set.id) },
      el("span", { class: "card-top" }, el("span", { class: "card-title", text: set.name || "Untitled set" }), el("span", { class: "hint", text: formatDate(set.date) })),
      el("span", { class: "hint", text: meta }),
      preview,
      isPast ? el("span", { class: "hint", text: "Open to reuse as a new set" }) : null
    );
  };
 
  render(
    el("header", { class: "page sets-head" },
      el("h1", { class: "page-title", text: "Set lists" }),
      el("a", { href: "#/newset", class: "btn-gold small", text: "+ New set" })
    ),
    el("main", { class: "page with-tabs cards" },
      el("p", { class: "label gold", text: "Upcoming" }),
      upcoming.length ? upcoming.map((s) => card(s, false)) : el("p", { class: "empty", text: "No upcoming shows. Tap “+ New set” to plan one." }),
      past.length ? el("p", { class: "label", text: "Past" }) : null,
      past.map((s) => card(s, true))
    ),
    tabBar("sets")
  );
}
 
// ---------- 4. One set ----------
 
async function showSet(id) {
  const set = await DB.get("sets", id);
  if (!set) return notFound("This set list no longer exists.");
  const songs = await DB.all("songs");
  const byId = new Map(songs.map((s) => [s.id, s]));
  set.items = set.items.filter((i) => i === "break" || byId.has(i));
  const isPast = set.date && set.date < todayIso();
 
  const list = el("div", { class: "set-list" });
  const save = () => DB.put("sets", set);
 
  function drawList() {
    let n = 0;
    list.replaceChildren(...set.items.map((item, index) => {
      const remove = el("button", { class: "remove", "aria-label": "Remove from set", onclick: () => { set.items.splice(index, 1); save(); drawList(); } }, icon("close", 18));
      const handle = el("span", { class: "handle", "aria-label": "Drag to reorder", text: "≡" });
      let row;
      if (item === "break") {
        row = el("div", { class: "item break-item" }, el("div", { class: "break-line" }, el("span"), "Set break", el("span")), remove, handle);
      } else {
        n++;
        const s = byId.get(item);
        row = el("div", { class: "item" },
          el("span", { class: "num", text: n }),
          el("a", { class: "item-main", href: "#/perform/" + encodeURIComponent(set.id) + "/" + n },
            el("span", { class: "row-title", text: s.title }),
            el("span", { class: "row-sub" }, s.key ? "Key " + s.key : null, tagPills(s.tags))),
          remove, handle);
      }
      row.dataset.index = index;
      makeDraggable(row, handle);
      return row;
    }));
    if (!set.items.length) list.append(el("p", { class: "empty", text: "No songs yet. Tap “+ Songs” to add some." }));
  }
 
  // Drag the ≡ handle up or down to move a row.
  function makeDraggable(row, handle) {
    handle.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      row.classList.add("dragging");
      const move = (ev) => {
        const rows = [...list.children].filter((r) => r !== row);
        const after = rows.find((r) => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
        if (after) list.insertBefore(row, after); else list.append(row);
        // Scroll when dragging near the screen edges.
        if (ev.clientY < 80) window.scrollBy(0, -8);
        if (ev.clientY > window.innerHeight - 80) window.scrollBy(0, 8);
      };
      // Listen on the whole page: moving the row in the list would otherwise lose the finger.
      const up = () => {
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
        document.removeEventListener("pointercancel", up);
        row.classList.remove("dragging");
        set.items = [...list.children].map((r) => set.items[Number(r.dataset.index)]);
        save();
        drawList();
      };
      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", up);
      document.addEventListener("pointercancel", up);
    });
  }
 
  // "+ Songs" picker
  const picker = el("div", { class: "sheet-overlay", hidden: true });
  function openPicker() {
    const q = el("input", { type: "search", placeholder: "Search songs", "aria-label": "Search songs" });
    const results = el("div", { class: "picker-list" });
    const draw = () => {
      const f = fold(q.value.trim());
      results.replaceChildren(...songs.slice().sort(byTitle)
        .filter((s) => !f || fold(s.title + " " + s.artist).includes(f))
        .map((s) => {
          const inSet = set.items.includes(s.id);
          return el("button", { class: "picker-row" + (inSet ? " in-set" : ""), onclick: () => {
            if (inSet) set.items = set.items.filter((x) => x !== s.id); else set.items.push(s.id);
            save(); draw(); drawList(); drawCount();
          } },
          el("span", { class: "row-main" }, el("span", { class: "row-title", text: s.title }), el("span", { class: "row-sub", text: s.artist || "" })),
          el("span", { class: "check", text: inSet ? "✓" : "+" }));
        }));
      if (!songs.length) results.append(el("p", { class: "empty", text: "Add songs on the Songs tab first." }));
    };
    q.addEventListener("input", draw);
    draw();
    picker.replaceChildren(el("div", { class: "sheet-panel" },
      el("div", { class: "sheet-top" }, el("h2", { text: "Add songs" }), el("button", { class: "btn-gold small", text: "Done", onclick: () => { picker.hidden = true; } })),
      el("label", { class: "search" }, icon("search", 18), q),
      results));
    picker.hidden = false;
  }
 
  async function reuse() {
    const copy = { id: DB.newId(), name: set.name, date: "", venue: set.venue, items: set.items.slice() };
    await DB.put("sets", copy);
    location.hash = "#/set/" + encodeURIComponent(copy.id) + "/edit";
  }
 
  const countText = el("span");
  function drawCount() {
    const n = set.items.filter((i) => i !== "break").length;
    countText.textContent = n + (n === 1 ? " song" : " songs");
  }
  drawCount();
  drawList();
 
  render(
    el("header", { class: "page set-head" },
      el("div", { class: "topbar" },
        el("a", { href: "#/sets", class: "back" }, icon("back"), "Set lists"),
        el("a", { href: "#/set/" + encodeURIComponent(set.id) + "/edit", class: "edit-link", text: "Edit" })),
      el("h1", { class: "page-title", text: set.name || "Untitled set" }),
      el("p", { class: "song-artist", text: [formatDate(set.date), set.venue].filter(Boolean).join(" · ") }),
      el("div", { class: "button-row" },
        el("a", { href: "#/perform/" + encodeURIComponent(set.id) + "/1", class: "btn-gold grow" }, icon("play", 16), "Perform set"),
        el("button", { class: "btn-outline", text: "+ Songs", onclick: openPicker })),
      el("div", { class: "button-row" },
        el("button", { class: "btn-outline small", text: "+ Set break", onclick: () => { set.items.push("break"); save(); drawList(); } }),
        isPast ? el("button", { class: "btn-outline small", text: "Reuse as new set", onclick: reuse }) : null)
    ),
    el("main", { class: "page set-page" },
      el("p", { class: "hint" }, countText, " · Drag ≡ to reorder · Tap a song to open it"),
      list),
    picker
  );
}
 
async function showSetForm(id) {
  const existing = id ? await DB.get("sets", id) : null;
  if (id && !existing) return notFound("This set list no longer exists.");
  const set = existing || { id: DB.newId(), name: "", date: "", venue: "", items: [] };
  const name = el("input", { class: "field", value: set.name, "aria-label": "Show name", placeholder: "Show name" });
  const date = el("input", { class: "field", type: "date", value: set.date || "", "aria-label": "Date" });
  const venue = el("input", { class: "field", value: set.venue || "", "aria-label": "Venue", placeholder: "Venue" });
 
  async function save() {
    set.name = name.value.trim() || "Untitled set";
    set.date = date.value;
    set.venue = venue.value.trim();
    await DB.put("sets", set);
    location.hash = "#/set/" + encodeURIComponent(set.id);
  }
  async function del() {
    if (!confirm(`Delete the set "${set.name}"? Your songs stay in the songbook.`)) return;
    await DB.remove("sets", set.id);
    location.hash = "#/sets";
  }
  const labelled = (text, input) => el("div", { class: "group" }, el("span", { class: "label", text }), input);
 
  render(
    el("header", { class: "edit-head" },
      el("a", { href: existing ? "#/set/" + encodeURIComponent(set.id) : "#/sets", class: "cancel", text: "Cancel" }),
      el("h1", { text: existing ? "Edit set" : "New set" }),
      el("button", { class: "btn-gold small", text: "Save", onclick: save })
    ),
    el("main", { class: "page edit-body" },
      labelled("Show name", name),
      labelled("Date", date),
      labelled("Venue", venue),
      el("button", { class: "btn-gold wide", text: "Save", onclick: save }),
      existing ? el("button", { class: "btn-danger wide", text: "Delete set", onclick: del }) : null
    )
  );
  if (!existing) name.focus();
}
 
function notFound(message) {
  render(el("div", { class: "page" },
    el("p", { text: message }),
    el("a", { href: "#/", class: "edit-link", text: "Back to songs" })));
}
 
// ---------- Start ----------
 
// On the very first open, add one example song so the app isn't empty.
async function firstRun() {
  if (localStorage.getItem("seeded")) return;
  localStorage.setItem("seeded", "1");
  if ((await DB.all("songs")).length) return;
  await DB.put("songs", {
    id: DB.newId(),
    title: "Amazing Grace",
    artist: "Traditional · John Newton",
    key: "G",
    tags: ["English"],
    links: {},
    clips: [],
    body: "[Verse 1]\n" +
      "A[G]mazing [G7]grace! How [C]sweet the [G]sound\n" +
      "That saved a [Em]wretch like [D]me!\n" +
      "I [G]once was [G7]lost, but [C]now am [G]found,\n" +
      "Was [Em]blind, but [D]now I [G]see.\n\n" +
      "[Verse 2]\n" +
      "'Twas [G]grace that [G7]taught my [C]heart to [G]fear,\n" +
      "And grace my [Em]fears re[D]lieved;\n" +
      "How [G]precious [G7]did that [C]grace ap[G]pear\n" +
      "The [Em]hour I [D]first be[G]lieved."
  });
}
 
window.addEventListener("hashchange", route);
firstRun().catch(() => {}).then(route);
 
// Ask the phone to keep this app's data even when storage runs low.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
 
// Offline mode (only works from an https address such as GitHub Pages).
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
 

i recorderd a voice recording clip. when i'm playing back it only plays first few seconds and stops. what's wrong? i tried 3 recordings

27m ago

First I'll look at how the app records and saves clips on iPhone to find what cuts them off.

Switch voice clips to iPhone-friendly WAV recording?

A
Yes, make the fix
I finish the fix and send you 2 files with short steps to upload them to GitHub and refresh the app.

I'm fairly sure the problem is the iPhone's recording format, not you or your phone. The app saves clips in the iPhone's built-in format, which gets written in small pieces, and when the iPhone plays one back it can stop after the first piece. I couldn't test on a real iPhone, so that last part is my best explanation from how the code works and what other developers report, not something I confirmed.

The fix is to save clips as plain WAV files, which iPhones always play to the end. A draft is ready, and an 8-second test clip played back fully (in a desktop browser). The 3 clips you already made will still cut off, so delete them and record new ones after the update.

25m ago

no i recorderd on the mac. how come i don't see added songs on iphone?

23m ago

Recording on the Mac doesn't change the fix. If you used Safari on the Mac, it records in the same Apple format as the iPhone and has the same cut-off problem. The WAV fix works in any browser, so it covers the Mac too. Which browser did you use on the Mac? That would help me confirm the cause.

About your songs not showing on the iPhone: the app stores everything only on the device you're using, so the Mac and the iPhone each have their own copy, and they don't sync. To move songs over, tap Save backup (under the song list) on the Mac. Then send that file to your iPhone, for example with AirDrop, and tap Restore backup there. Be careful: restoring replaces everything on the iPhone, so anything added only on the iPhone would be lost.

23m ago

i used safari

22m ago

Thanks, Safari fits the cause I described, and the WAV fix covers it. Once you OK the fix on the card above, I'll send you the 2 files and the steps to upload them.

22m ago

yes go ahead with the wav fix

20m ago

The fix is ready. These are the 2 files to upload: recorder.js and sw.js. Download both to your Mac first.

Upload to GitHub (on the Mac)

Open github.com and go to your songbook repo.
Click the js folder, then Add file → Upload files. Drag in recorder.js and click Commit changes.
Go back to the main page of the repo (click songbook at the top). Click Add file → Upload files, drag in sw.js, and click Commit changes.
Wait about 2 minutes for the site to update.

Refresh the app

Mac: open the app in Safari and reload it 2 times.
iPhone: swipe the app closed, then open it again. Do that 2 times.

Then delete your 3 old clips and record a new one. Let me know if it plays all the way through.

js

recorder.js

js

sw.js

19m ago

i couldn't drag the files. i opened the original recorder.js and sw.js and pasted the new version. this should work right?

same thing, it gets cut off

4m ago

Add a version label and fix the app picking up old files?

A
Yes, send the 3 files
You paste 3 files on GitHub (app.js, recorder.js, sw.js), wait 10 minutes, then check that the songs list shows App version 1.0.2.

Pasting the files was fine. My guess is the app is still running the old recorder. GitHub and Safari both keep old copies of files for about 10 minutes, and the app likely saved those old copies under the new version number. The new files make it always download fresh copies, and they add an App version line under Backup, so you can see which version is running.

Can you also send me your site address (it ends in github.io/songbook)? Then I can check that GitHub is serving the new files.

3m ago

update your memory - do not appologize to me

https://tm2538.github.io/songbook/#/song/mxicqha0ib5t5

2m ago

I checked your GitHub repo, and both pasted files are there and correct. So your upload worked. The app was most likely still running the old recorder it had saved earlier.

When you're ready, tap Yes on the card above and I'll send the steps for the 3 files. After that, the App version line under Backup will show 1.0.2 when the new version is running.

1m ago

yes

now

Find why clips stop after a few seconds

Prepare the WAV fix

Give you the files and upload steps

Find why the update didn't show up

Version label + cache fix, files sent

Check your site serves the new files

Here are the files. Your recorder.js is already correct, so you only need to paste 2: app.js and sw.js.

On github.com, open your songbook repo, then the js folder, then app.js.
Click the pencil icon. Select everything (Cmd+A), paste the new app.js (Cmd+V), and click Commit changes.
Do the same for sw.js, which is on the main page of the repo.
Wait 10 full minutes. This step matters.
Mac: reload the app in Safari 2 times. iPhone: swipe the app closed and open it again, 2 times.
Scroll to the bottom of the songs list. Under Backup, it should say App version 1.0.2.
Record a new clip and play it.

Tell me which version it shows if the clip still cuts off.

js

app.js

js

sw.js

now


