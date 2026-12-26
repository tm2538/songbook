// app.js — the screens. Each screen is drawn by one function below.
// Pages: #/ (songs), #/song/ID, #/song/ID/edit, #/new, #/sets, #/set/ID,
//        #/set/ID/edit, #/newset, #/perform/SETID/NUMBER, #/settings, #/tags

const APP_VERSION = "1.4"; // keep the same number in sw.js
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
    else if (k === "value") node.value = v;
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
  up: '<path d="M6 15l6-6 6 6"/>',
  songs: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  sets: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" stroke="none"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  note: '<path d="M9 18V5l8-2v4"/><circle cx="6" cy="18" r="3"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 18v-6M9 15l3-3 3 3"/>'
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
  if (!iso) return tr("No date");
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(I18N.locale(), { day: "numeric", month: "short", year: "numeric" });
}

function formatShortDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(I18N.locale(), { day: "numeric", month: "short" });
}

function formatMonth(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(I18N.locale(), { month: "long", year: "numeric" });
}

function formatTime(sec) {
  sec = Math.round(sec);
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}

function formatBytes(n) {
  if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + " KB";
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + " MB";
  return (n / 1024 / 1024 / 1024).toFixed(1) + " GB";
}

function timeAgo(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return tr("just now");
  if (s < 3600) return tr("{n} min ago", { n: Math.round(s / 60) });
  if (s < 86400) return tr("{n} h ago", { n: Math.round(s / 3600) });
  return new Date(ms).toLocaleDateString(I18N.locale(), { day: "numeric", month: "short" });
}

const todayIso = DB.todayIso;

// Top left of every screen except home: back arrow (previous screen), then the house (song list).
// "otherwise" is where back goes when the app was opened right on this screen.
// mayLeave() can stop the tap, for example to ask about changes that aren't saved.
function navBtns(otherwise, mayLeave = () => true) {
  const check = (e) => { if (!mayLeave()) e.preventDefault(); return !e.defaultPrevented; };
  return el("div", { class: "top-left" },
    el("a", { href: trail[trail.length - 2] || otherwise, class: "back", "aria-label": tr("Back"), title: tr("Back"), onclick: check }, icon("back", 24)),
    el("a", { href: "#/", class: "home-btn", "aria-label": tr("Home"), title: tr("Home"), onclick: (e) => { if (check(e)) state.view = "songs"; } }, icon("home", 22)));
}

// Capo 3 → "III"
function roman(n) {
  return ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][n] || String(n);
}

function tagPills(tags) {
  return (tags || []).map((t) => el("span", { class: "tag", text: t }));
}

function tabBar(active) {
  return el("nav", { class: "tabbar" },
    el("a", { href: "#/", class: "tab" + (active === "songs" ? " active" : "") }, icon("songs", 22), tr("Songs")),
    el("a", { href: "#/sets", class: "tab" + (active === "sets" ? " active" : "") }, icon("sets", 22), tr("Set lists"))
  );
}

// An on/off switch with a label. onChange(checked)
function toggle(label, checked, onChange) {
  const input = el("input", { type: "checkbox", class: "switch-input", onchange: () => onChange(input.checked) });
  input.checked = !!checked;
  return el("label", { class: "switch-row" }, el("span", { text: label }), input, el("span", { class: "switch", "aria-hidden": "true" }));
}

// Links: show the site's name, e.g. "YouTube", unless the link has its own label.
const SITES = {
  "spotify.com": "Spotify", "youtube.com": "YouTube", "youtu.be": "YouTube",
  "ultimate-guitar.com": "Ultimate Guitar", "soundcloud.com": "SoundCloud", "bandcamp.com": "Bandcamp",
  "apple.com": "Apple Music", "amdm.ru": "AmDm", "genius.com": "Genius", "instagram.com": "Instagram",
  "facebook.com": "Facebook", "drive.google.com": "Google Drive", "docs.google.com": "Google Docs",
  "cifraclub.com.br": "Cifra Club", "cifraclub.com": "Cifra Club", "lacuerda.net": "La Cuerda",
  "vk.com": "VK", "yandex.ru": "Yandex", "icloud.com": "iCloud", "dropbox.com": "Dropbox"
};
function siteName(url) {
  let host;
  try { host = new URL(url).hostname.toLowerCase().replace(/^(www|m|open|music|tabs)\./, ""); } catch (e) { return url; }
  const known = Object.keys(SITES).find((k) => host === k || host.endsWith("." + k));
  if (known) return SITES[known];
  const name = host.split(".")[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}
function linkName(link) {
  return (link.label || "").trim() || siteName(link.url);
}
function fixUrl(url) {
  url = (url || "").trim();
  if (url && !/^[a-z]+:/i.test(url)) url = "https://" + url;
  return url;
}

// ---------- Look: Auto / Dark / Light ----------

const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
function applyTheme() {
  const pick = localStorage.getItem("theme") || "auto";
  const light = pick === "light" || (pick === "auto" && darkQuery && darkQuery.matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
  document.documentElement.dataset.pattern = localStorage.getItem("pattern") || "on";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
}
if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener("change", applyTheme);
applyTheme();

// ---------- App state that lives only while the app is open ----------

const state = {
  search: "",
  view: "songs", // main page: "songs" or "clips"
  tagFilter: "All",
  sort: localStorage.getItem("sort") || "az", // "az" or "date"
  noCapo: {},    // song id → true when tr("Show without capo") is on
  focusTitle: false,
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

// The screens visited to get here, so the back arrow knows the previous one.
let trail = [];
function remember(hash) {
  if (hash === "#" || !hash) hash = "#/";
  const last = trail[trail.length - 1] || "";
  const at = trail.indexOf(hash);
  if (hash === "#/") trail = [hash];
  else if (at !== -1) trail = trail.slice(0, at + 1); // went back to a screen we came from
  else {
    // Forms are not kept after saving, and next / previous in a set counts as one screen.
    const form = /^#\/(new|newset|song\/[^/]+\/edit|set\/[^/]+\/edit)$/.test(last);
    const sameSet = last.startsWith("#/perform/") && hash.startsWith(last.replace(/[^/]*$/, ""));
    if (form || sameSet) trail.pop();
    trail.push(hash);
  }
}

let currentPage = "";
async function route() {
  remember(location.hash);
  document.title = tr("Songs for the soul");
  cleanups.forEach((fn) => fn());
  cleanups = [];
  stopAudio();
  Metronome.stop();
  const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const [page, id, extra] = parts;
  currentPage = page || "";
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
    else if (page === "settings") await showSettings();
    else if (page === "tags") await showTags();
    else await showIndex();
  } catch (err) {
    console.error(err);
    app.replaceChildren(el("div", { class: "page" }, el("p", { text: tr("Something went wrong:") + " " + err.message }), el("a", { href: "#/", class: "edit-link", text: tr("Back to songs") })));
  }
}

function render(...nodes) {
  app.replaceChildren(...nodes.filter(Boolean));
  // The version number, small, at the bottom of every page.
  (app.querySelector("main") || app.firstElementChild).append(el("p", { class: "app-version", text: tr("Version {n}", { n: APP_VERSION }) }));
}

// ---------- 1. Songs index ----------

async function showIndex() {
  const [songs, tags] = await Promise.all([DB.all("songs"), DB.getTags()]);
  if (state.tagFilter !== "All" && !tags.includes(state.tagFilter)) state.tagFilter = "All";

  const list = el("div", { class: "song-list" });
  const viewBtns = el("div", { class: "segmented", role: "group", "aria-label": tr("Show") });
  const count = el("span", { class: "count" });
  const chips = el("div", { class: "chips wrap" });

  // Search text for each song, prepared once.
  const haystack = new Map(songs.map((s) => [s.id, fold([s.title, s.artist, s.sharedBy, s.notes, Chords.plainText(s.body)].join("\n"))]));

  function drawChips() {
    chips.replaceChildren(
      ...["All", ...tags].map((t) => el("button", {
        class: "chip" + (state.tagFilter === t ? " on" : ""),
        text: t === "All" ? tr("All") : t,
        onclick: () => { state.tagFilter = t; drawChips(); drawList(); }
      })),
      el("button", { class: "chip chip-add", "aria-label": tr("New tag"), text: "+", onclick: addTag }),
      el("a", { class: "chip chip-add chip-icon", href: "#/tags", "aria-label": tr("Edit tags") }, icon("pencil", 16))
    );
  }

  async function addTag() {
    const name = (prompt(tr("New tag name")) || "").trim();
    if (!name || tags.includes(name)) return;
    tags.push(name);
    await DB.saveTags(tags);
    drawChips();
  }

  const sortBtns = el("div", { class: "segmented small-seg", role: "group", "aria-label": tr("Order") });
  function drawSort() {
    sortBtns.replaceChildren(
      el("button", { class: state.sort === "az" ? "on" : "", text: tr("A–Z"), onclick: () => setSort("az") }),
      el("button", { class: state.sort === "date" ? "on" : "", text: tr("Newest"), onclick: () => setSort("date") }));
  }
  function setSort(s) { state.sort = s; localStorage.setItem("sort", s); drawSort(); drawList(); }

  // Songs, or recordings that have no lyrics, chords or links yet.
  function drawView() {
    viewBtns.replaceChildren(...[["songs", tr("Songs")], ["clips", tr("Voice clips")]].map(([v, label]) =>
      el("button", { class: state.view === v ? "on" : "", text: label, onclick: () => { state.view = v; drawView(); drawList(); } })));
  }

  function row(s, n) {
    const clip = state.view === "clips" ? s.clips[0] : null;
    return el("a", { class: "row", href: "#/song/" + encodeURIComponent(s.id) },
      el("span", { class: "row-left" },
      el("span", { class: "row-num", text: n }),
      el("span", { class: "row-main" },
        el("span", { class: "row-title", text: s.title }),
        el("span", { class: "row-sub" },
          clip ? el("span", { text: [s.clips.length > 1 ? many(s.clips.length, "clip") : formatTime(clip.durationSec), formatShortDate(clip.date)].join(" · ") }) : null,
          s.artist ? el("span", { text: s.artist }) : null,
          state.sort === "date" && s.sharedBy ? el("span", { text: tr("from {name}", { name: s.sharedBy }) }) : null,
          tagPills(s.tags))
      )),
      el("span", { class: "row-key", text: s.key || "" })
    );
  }

  function drawList() {
    const q = fold(state.search.trim());
    const wantClips = state.view === "clips";
    const found = songs.filter((s) =>
      (state.tagFilter === "All" || s.tags.includes(state.tagFilter)) &&
      (!q || haystack.get(s.id).includes(q)));
    const shown = found.filter((s) => isVoiceOnly(s) === wantClips);
    const elsewhere = found.length - shown.length;
    count.textContent = many(shown.length, wantClips ? "clip" : "song");
    if (state.sort === "date") {
      // Timeline: newest first, with a heading for each month.
      shown.sort((a, b) => (b.dateAdded || "").localeCompare(a.dateAdded || "") || (b.updatedAt || 0) - (a.updatedAt || 0));
      const out = [];
      let month = null;
      shown.forEach((s) => {
        const m = (s.dateAdded || "").slice(0, 7);
        if (m !== month) { month = m; out.push(el("p", { class: "label month", text: s.dateAdded ? formatMonth(s.dateAdded) : tr("No date") })); }
        out.push(row(s, out.filter((x) => x.classList.contains("row")).length + 1));
      });
      list.replaceChildren(...out);
    } else {
      shown.sort(byTitle);
      list.replaceChildren(...shown.map((s, i) => row(s, i + 1)));
    }
    if (!songs.length) {
      list.append(el("p", { class: "empty", text: tr("No songs yet. Tap the green + to add your first song, or the red button to record one.") }));
    } else if (!shown.length && (q || state.tagFilter !== "All")) {
      list.append(el("p", { class: "empty", text: wantClips ? tr("No voice clips match.") : tr("No songs match.") }));
      if (elsewhere) {
        list.append(el("button", { class: "btn-outline small wide", text: wantClips ? tr("Found in Songs: {n}", { n: elsewhere }) : tr("Found in Voice clips: {n}", { n: elsewhere }),
          onclick: () => { state.view = wantClips ? "songs" : "clips"; drawView(); drawList(); } }));
      }
    } else if (!shown.length) {
      list.append(el("p", { class: "empty", text: wantClips
        ? tr("No voice clips yet. Tap the red button to record a new idea.")
        : tr("No songs yet. Tap the green + to add your first song, or the red button to record one.") }));
    }
    if (wantClips && shown.length) list.append(el("p", { class: "hint list-note", text: tr("Recordings with no lyrics yet. Add lyrics, chords or a link, and it moves to Songs.") }));
  }

  const search = el("input", {
    type: "search", placeholder: tr("Search title, artist or lyric"), "aria-label": tr("Search songs"),
    value: state.search,
    oninput: (e) => { state.search = e.target.value; drawList(); }
  });

  drawChips();
  drawSort();
  drawView();
  drawList();

  render(
    el("header", { class: "page index-head" },
      el("div", { class: "title-row" },
        el("h1", { class: "app-title", text: tr("Songs for the soul") }),
        el("a", { href: "#/settings", class: "icon-btn", "aria-label": tr("Settings") }, icon("gear", 22))),
      el("p", { class: "app-subtitle", text: I18N.lang() === "ru" ? "Canciones para el alma" : "Песни для души" }),
      el("label", { class: "search" }, icon("search", 18), search),
      chips
    ),
    el("main", { class: "page with-tabs" },
      backupReminder(songs),
      viewBtns,
      el("div", { class: "list-head" }, count, sortBtns),
      list,
      el("a", { href: "#/settings", class: "settings-link" }, icon("gear", 18), tr("Settings, sync & backup"))),
    el("div", { class: "fab-stack" },
      el("button", { class: "fab-rec", "aria-label": tr("Record a new song now"), onclick: quickCapture }, el("span", { class: "rec-dot big" })),
      el("a", { href: "#/new", class: "fab", "aria-label": tr("Add song") }, icon("plus", 22))),
    tabBar("songs")
  );
}

// A recording that isn't a song yet: it has a clip, but no lyrics, chords or links.
function isVoiceOnly(song) {
  return song.clips.length > 0 && !(song.body || "").trim() && !(song.chordSet || "").trim() && !song.links.length;
}

// Once a week: a small card that offers to save a backup.
const WEEK = 7 * 24 * 3600 * 1000;
function backupReminder(songs) {
  const last = Number(localStorage.getItem("lastBackup")) || 0;
  const later = Number(localStorage.getItem("backupLater")) || 0;
  if (songs.length < 2 || Date.now() - Math.max(last, later) < WEEK) return null;
  const note = el("p", { class: "hint", text: last
    ? tr("Last backup: {date}", { date: formatShortDate(last) })
    : tr("There is no backup from this device yet.") });
  const card = el("section", { class: "reminder" },
    el("b", { text: tr("Time for a backup") }), note,
    el("div", { class: "button-row" },
      saveFilesBtn(tr("Save backup"), "btn-gold small", note, backupFiles, () => { backupSaved(); card.remove(); }),
      el("button", { class: "btn-outline small", text: tr("Later"), onclick: () => { localStorage.setItem("backupLater", Date.now()); card.remove(); } })));
  return card;
}

// ---------- Quick capture: one tap records a new song ----------

function quickCapture() {
  if (Recorder.isRecording()) return;
  stopAudio();
  let discard = false;
  const time = el("span", { class: "big-time", text: "0:00" });
  const bar = el("div", { class: "rec-fill" });
  const overlay = el("div", { class: "capture" },
    el("div", { class: "capture-panel" },
      el("p", { class: "rec-label" }, el("span", { class: "rec-dot rec-dot-sm" }), tr("Recording a new song")),
      time,
      el("p", { class: "hint", text: tr("Up to 10 minutes · about 2 MB a minute") }),
      el("div", { class: "rec-bar" }, bar),
      el("button", { class: "btn-record wide", text: tr("Stop & save"), onclick: () => Recorder.stop() }),
      el("button", { class: "btn-outline wide", text: tr("Cancel"), onclick: () => {
        if (!confirm(tr("Throw away this recording?"))) return;
        discard = true;
        Recorder.stop();
      } })));
  document.body.append(overlay);
  const lock = keepAwakeWhile();
  const close = () => { overlay.remove(); lock(); };
  Recorder.start(Recorder.CAPTURE_SECONDS,
    (s) => { time.textContent = formatTime(Math.floor(s)); bar.style.width = (s / Recorder.CAPTURE_SECONDS) * 100 + "%"; },
    async (blob, seconds) => {
      close();
      if (discard) return;
      const now = new Date();
      const song = DB.upgradeSong({
        id: DB.newId(),
        title: tr("New song") + " " + now.toLocaleDateString(I18N.locale(), { day: "numeric", month: "short" }) + ", " + now.toLocaleTimeString(I18N.locale(), { hour: "2-digit", minute: "2-digit" }),
        artist: "", key: "", tags: [], links: [], body: "", dateAdded: todayIso(),
        clips: [{ id: DB.newId(), name: tr("Recording"), durationSec: seconds, date: now.toISOString(), audio: blob, ext: "wav" }]
      });
      try { await DB.save("songs", song); } catch (e) { saveFailed(e); return; }
      state.focusTitle = true;
      location.hash = "#/song/" + encodeURIComponent(song.id) + "/edit";
    }
  ).catch((e) => {
    close();
    alert(tr("Couldn't start recording.") + " " + micProblem(e));
  });
}

// If saving ever fails, say why instead of doing nothing.
function saveFailed(e) {
  console.error(e);
  alert(tr("The song couldn't be saved.") + " " + tr(String((e && e.message) || e), { name: e && e.clip }));
}

function micProblem(e) {
  return e.name === "NotAllowedError" || !e.message ? tr("Please allow the microphone.") : tr(e.message);
}

// ---------- Settings ----------

async function showSettings() {
  // Language of the buttons and labels
  const langBtns = el("div", { class: "segmented", role: "group", "aria-label": tr("Language") },
    I18N.LANGS.map(([code, name]) => el("button", { class: I18N.lang() === code ? "on" : "", text: name, lang: code, onclick: () => { I18N.setLang(code); route(); } })));

  // Look
  const themeBtns = el("div", { class: "segmented", role: "group", "aria-label": tr("Theme") });
  function drawTheme() {
    const pick = localStorage.getItem("theme") || "auto";
    themeBtns.replaceChildren(...[["auto", tr("Auto")], ["dark", tr("Dark")], ["light", tr("Light")]].map(([v, t]) =>
      el("button", { class: pick === v ? "on" : "", text: t, onclick: () => { localStorage.setItem("theme", v); applyTheme(); drawTheme(); } })));
  }
  drawTheme();
  const pattern = toggle(tr("Background pattern"), (localStorage.getItem("pattern") || "on") === "on", (on) => {
    localStorage.setItem("pattern", on ? "on" : "off");
    applyTheme();
  });

  // Sync
  const syncBox = el("div", { class: "group" });
  function drawSync() {
    const st = Sync.status();
    if (st.on) {
      const s = Sync.settings();
      syncBox.replaceChildren(
        el("p", { class: "sync-state" + (st.error ? " bad" : "") },
          st.running ? tr("Syncing…") : st.error ? tr(st.error) : st.last ? tr("Synced {when}", { when: timeAgo(st.last) }) : tr("Not synced yet")),
        el("p", { class: "hint", text: tr("Connected to {repo}. Songs sync when the app opens and a few seconds after each change.", { repo: s.owner + "/" + s.repo }) }),
        el("div", { class: "button-row" },
          el("button", { class: "btn-gold small", text: tr("Sync now"), disabled: st.running, onclick: () => Sync.run() }),
          el("button", { class: "btn-outline small", text: tr("Disconnect"), onclick: () => {
            if (confirm(tr("Stop syncing on this device? Songs stay on this device and in GitHub."))) { Sync.disconnect(); drawSync(); }
          } })));
      return;
    }
    const s = Sync.settings();
    const owner = el("input", { class: "field", value: s.owner, placeholder: tr("GitHub user name"), "aria-label": tr("GitHub user name"), autocapitalize: "off", autocomplete: "off", spellcheck: "false" });
    const repo = el("input", { class: "field", value: s.repo, placeholder: "songbook-data", "aria-label": tr("Repository name"), autocapitalize: "off", autocomplete: "off", spellcheck: "false" });
    const token = el("input", { class: "field", type: "password", placeholder: "github_pat_…", "aria-label": tr("Access key (token)"), autocomplete: "off" });
    const msg = el("p", { class: "hint" });
    const btn = el("button", { class: "btn-gold wide", text: tr("Connect"), onclick: async () => {
      if (!owner.value.trim() || !token.value.trim()) { msg.textContent = tr("Please fill in the user name and the access key."); return; }
      btn.disabled = true;
      msg.textContent = tr("Checking…");
      try {
        await Sync.test(owner.value, repo.value || "songbook-data", token.value);
        Sync.configure(owner.value, repo.value, token.value);
        drawSync();
        Sync.run();
      } catch (e) {
        msg.textContent = e instanceof TypeError ? tr("Couldn't reach GitHub.") : tr(e.message);
        btn.disabled = false;
      }
    } });
    syncBox.replaceChildren(
      el("p", { class: "hint", text: tr("Keep the same songs on your iPhone and Mac. Songs are kept in a private GitHub repository. Do this once on each device.") }),
      el("span", { class: "label", text: tr("GitHub user name") }), owner,
      el("span", { class: "label", text: tr("Repository") }), repo,
      el("span", { class: "label", text: tr("Access key (token)") }), token,
      btn, msg);
  }
  drawSync();
  Sync.onStatus(() => { if (currentPage === "settings" && syncBox.isConnected) { drawSync(); drawUsage(); } });

  // Space used
  const usageBox = el("div", { class: "group" });
  async function drawUsage() {
    const u = await DB.usage();
    const parts = [
      el("div", { class: "usage-line" }, el("span", { text: tr("Voice clips") + " (" + u.clipCount + ")" }), el("b", { text: formatBytes(u.clipBytes) })),
      el("div", { class: "usage-line" }, el("span", { text: tr("Songs") + " (" + u.songCount + ")" }), el("b", { text: formatBytes(u.textBytes) }))
    ];
    if (u.quota) {
      const pct = Math.min(100, (u.total / u.quota) * 100);
      parts.push(
        el("div", { class: "meter" }, el("div", { class: "meter-fill", style: "width:" + Math.max(1, pct).toFixed(1) + "%" })),
        el("p", { class: "hint", text: tr("The app uses {used} of about {total} it may use on this device.", { used: formatBytes(u.total), total: formatBytes(u.quota) }) }));
    }
    parts.push(el("p", { class: "hint", text: tr("New recordings take about 2 MB a minute.") }));
    usageBox.replaceChildren(...parts);
  }
  drawUsage();

  render(
    el("header", { class: "page song-head" },
      el("div", { class: "topbar" }, navBtns("#/")),
      el("h1", { class: "page-title", text: tr("Settings") })),
    el("main", { class: "page settings" },
      el("section", { class: "group" }, el("span", { class: "label", text: tr("Language") }), langBtns,
        el("p", { class: "hint", text: tr("Changes the buttons and labels. Your songs stay as they are.") })),
      el("section", { class: "group" }, el("span", { class: "label", text: tr("Look") }), themeBtns, pattern),
      el("section", { class: "group" }, el("span", { class: "label", text: tr("Sync between devices") }), syncBox),
      el("section", { class: "group" }, el("span", { class: "label", text: tr("Tags") }),
        el("a", { href: "#/tags", class: "btn-outline small" }, icon("pencil", 16), tr("Rename or delete tags"))),
      el("section", { class: "group" }, el("span", { class: "label", text: tr("Space used") }), usageBox),
      clipFilesBox(),
      backupBox())
  );
}

// ---------- Saving files (backup, voice clips) ----------

// iPhone and iPad: the share sheet, with "Save to Files". Computer: downloads.
// Answers "saved", "closed" (she closed the sheet) or "tap" (iPhone wants a fresh tap first).
async function saveFiles(files) {
  if (navigator.maxTouchPoints > 0 && navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ files }); return "saved"; } catch (e) {
      if (e.name === "NotAllowedError") return "tap";
      if (e.name === "AbortError") return "closed";
      throw e;
    }
  }
  for (const file of files) {
    const url = URL.createObjectURL(file);
    const a = el("a", { href: url, download: file.name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    if (files.length > 1) await new Promise((done) => setTimeout(done, 400)); // one at a time, or the browser skips some
  }
  return "saved";
}

// A button that makes the files and saves them. Messages go into "status".
function saveFilesBtn(label, cls, status, makeFiles, onSaved = () => {}) {
  let ready = null;
  const btn = el("button", { class: cls, text: label, onclick: async () => {
    btn.disabled = true;
    try {
      if (!ready) {
        status.textContent = tr("Preparing…");
        ready = await makeFiles();
        status.textContent = "";
      }
      if (!ready.length) { status.textContent = tr("No voice clips yet."); ready = null; return; }
      const answer = await saveFiles(ready);
      if (answer === "tap") {
        btn.textContent = tr("Tap again to save");
        status.textContent = tr("Ready. Tap again, then choose “Save to Files”.");
        return;
      }
      btn.textContent = label;
      if (answer === "saved") { status.textContent = tr("Saved: {n}", { n: ready.length === 1 ? ready[0].name : many(ready.length, "file") }); onSaved(); }
      ready = null;
    } catch (e) {
      console.error(e);
      ready = null;
      btn.textContent = label;
      status.textContent = tr("That couldn't be saved.") + " " + e.message;
    } finally {
      btn.disabled = false;
    }
  } });
  return btn;
}

async function backupFiles() {
  return [new File([await DB.exportAll()], "songs-backup-" + todayIso() + ".json", { type: "application/json" })];
}
function backupSaved() { localStorage.setItem("lastBackup", Date.now()); }

// Voice clips as audio files named "Song - Clip.wav".
function clipFiles(songs) {
  const used = new Set();
  const files = [];
  for (const song of songs) {
    for (const clip of song.clips) {
      if (!clip.audio) continue; // not downloaded to this device yet
      const base = (song.title + " - " + clip.name).replace(/[\\/:*?"<>|\n\r\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
      const ext = Sync.clipExt(clip);
      let name = base + "." + ext;
      for (let i = 2; used.has(name.toLowerCase()); i++) name = base + " (" + i + ")." + ext;
      used.add(name.toLowerCase());
      files.push(new File([clip.audio], name, { type: clip.audio.type }));
    }
  }
  return files;
}

function clipFilesBox() {
  const status = el("p", { class: "hint" });
  return el("section", { class: "group" },
    el("span", { class: "label", text: tr("Voice clips") }),
    el("div", { class: "button-row" },
      saveFilesBtn(tr("Save all as audio files"), "btn-outline small", status, async () => clipFiles((await DB.all("songs")).sort(byTitle)))),
    el("p", { class: "hint", text: tr("Each clip is saved as its own file, named after the song. To save just one, open the song and tap ⋯ next to the clip.") }),
    status);
}

// Backup and restore.
function backupBox() {
  const last = Number(localStorage.getItem("lastBackup")) || 0;
  const lastText = el("p", { class: "hint", text: last ? tr("Last backup: {date}", { date: formatShortDate(last) }) : "" });
  const status = el("p", { class: "hint" });
  const saveBtn = saveFilesBtn(tr("Save backup"), "btn-outline small", status, backupFiles, () => { backupSaved(); lastText.textContent = ""; });
  const input = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  const mergeInput = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  const restoreBtn = el("button", { class: "btn-outline small", text: tr("Restore backup"), onclick: () => input.click() });
  const mergeBtn = el("button", { class: "btn-outline small", text: tr("Add songs from a backup"), onclick: () => mergeInput.click() });

  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    if (!confirm(tr("Restoring replaces ALL songs, set lists and voice clips on this device with the ones in the backup. Continue?"))) return;
    try {
      const n = await DB.importAll(await file.text());
      alert(tr("Restored {n} songs.", { n }));
      route();
    } catch (e) {
      alert(tr("That file couldn't be restored.") + " " + tr(e.message));
    }
  });

  mergeInput.addEventListener("change", async () => {
    const file = mergeInput.files[0];
    mergeInput.value = "";
    if (!file) return;
    try {
      const r = await DB.mergeImport(await file.text());
      alert(tr("Added {n} songs.", { n: r.added }) + (r.skipped ? " " + tr("{n} were already here and stayed as they are.", { n: r.skipped }) : ""));
      route();
    } catch (e) {
      alert(tr("That file couldn't be read.") + " " + tr(e.message));
    }
  });

  return el("section", { class: "group" },
    el("span", { class: "label", text: tr("Backup") }),
    el("div", { class: "button-row" }, saveBtn, restoreBtn, mergeBtn, input, mergeInput),
    el("p", { class: "hint", text: tr("“Restore” replaces everything. “Add songs” keeps your songs and adds the new ones next to them.") }),
    lastText,
    status
  );
}

// ---------- Tags (categories) ----------

async function showTags() {
  const tags = await DB.getTags();
  const songs = await DB.all("songs");
  const list = el("div", { class: "tag-list" });

  async function retag(from, to) {
    for (const s of songs) {
      if (!s.tags.includes(from)) continue;
      s.tags = s.tags.filter((t) => t !== from);
      if (to && !s.tags.includes(to)) s.tags.push(to);
      await DB.save("songs", s);
    }
  }

  async function rename(t) {
    const name = (prompt(tr("New name for “{tag}”", { tag: t }), t) || "").trim();
    if (!name || name === t) return;
    const i = tags.indexOf(t);
    if (tags.includes(name)) tags.splice(i, 1); // same as another tag: join them
    else tags[i] = name;
    await DB.saveTags(tags);
    await retag(t, name);
    if (state.tagFilter === t) state.tagFilter = name;
    draw();
  }

  async function remove(t) {
    const n = songs.filter((s) => s.tags.includes(t)).length;
    if (!confirm(tr("Delete the tag “{tag}”?", { tag: t }) + (n ? " " + tr("Songs with this tag: {n}. The songs stay.", { n }) : ""))) return;
    tags.splice(tags.indexOf(t), 1);
    await DB.saveTags(tags);
    await retag(t, null);
    if (state.tagFilter === t) state.tagFilter = "All";
    draw();
  }

  async function add() {
    const name = (prompt(tr("New tag name")) || "").trim();
    if (!name || tags.includes(name)) return;
    tags.push(name);
    await DB.saveTags(tags);
    draw();
  }

  function draw() {
    list.replaceChildren(...tags.map((t) => {
      const n = songs.filter((s) => s.tags.includes(t)).length;
      return el("div", { class: "tag-row" },
        el("span", { class: "row-main" }, el("span", { class: "row-title", text: t }), el("span", { class: "hint", text: many(n, "song") })),
        el("button", { class: "pill", text: tr("Rename"), onclick: () => rename(t) }),
        el("button", { class: "pill danger-pill", text: tr("Delete"), onclick: () => remove(t) }));
    }));
    if (!tags.length) list.append(el("p", { class: "empty", text: tr("No tags yet.") }));
  }
  draw();

  render(
    el("header", { class: "page song-head" },
      el("div", { class: "topbar" }, navBtns("#/")),
      el("h1", { class: "page-title", text: tr("Tags") })),
    el("main", { class: "page settings" },
      list,
      el("button", { class: "btn-outline wide", text: tr("+ Add tag"), onclick: add }))
  );
}

// ---------- 2. Song page ----------

async function showPerform(setId, n) {
  const set = await DB.get("sets", setId);
  if (!set) return notFound(tr("This set list no longer exists."));
  const ids = set.items.filter((i) => i !== "break");
  if (!ids.length) { alert(tr("This set has no songs yet.")); location.hash = "#/set/" + encodeURIComponent(setId); return; }
  n = Math.min(Math.max(1, n), ids.length);
  // The song after this one is a set break?
  const breakAfter = set.items[set.items.indexOf(ids[n - 1]) + 1] === "break";
  await showSong(ids[n - 1], { set, n, total: ids.length, breakAfter });
}

async function showSong(id, perform) {
  const song = await DB.get("songs", id);
  if (!song) return notFound(tr("This song isn't in the songbook."));
  const capo = Number(song.capo) || 0;

  const steps = () => 0; // the key is changed in Edit now (it moves the chords there)
  const noCapo = () => capo && state.noCapo[song.id];
  const keyBox = el("div", { class: "key-value" });
  const capoBadge = el("span", { class: "capo-badge" });
  const capoLine = el("span", { class: "capo-line" });
  const sheet = el("div", { class: "sheet" });

  function drawSheet() {
    const s = steps() + (noCapo() ? capo : 0); // tr("Show without capo") moves the chords to how they sound
    const shownKey = Chords.transposeKey(song.key, s);
    keyBox.textContent = shownKey || "—";
    if (capo) {
      capoBadge.textContent = noCapo() ? tr("No capo") : tr("Capo") + " " + roman(capo);
      const shapes = Chords.transposeKey(song.key, steps());
      const sounds = Chords.transposeKey(song.key, steps() + capo);
      capoLine.textContent = noCapo()
        ? tr("Chords as they sound") + (sounds ? " · " + tr("Key").toLowerCase() + " " + sounds : "")
        : (shapes ? tr("{shapes} shapes · sounds {key}", { shapes, key: sounds }) : tr("Chord shapes for capo {n}", { n: roman(capo) }));
    }
    const flats = shownKey ? Chords.useFlats(shownKey) : null;
    sheet.style.fontSize = state.textSize + "px";
    sheet.replaceChildren(...Chords.parse(song.body).map((b) => {
      if (b.type === "blank") return el("div", { class: "blank" });
      if (b.type === "section") return el("p", { class: "section", text: b.text });
      return el("div", { class: "line" + (b.hasChords ? " has-chords" : "") },
        b.segs.map((seg) => {
          const useFlats = flats === null ? seg.chord.includes("b") : flats;
          return el("span", { class: "seg" },
            b.hasChords ? el("b", { class: "chord", text: Chords.transpose(seg.chord, s, useFlats) || " " }) : null,
            el("span", { class: "lyric", text: seg.text || " " }));
        }));
    }));
    if (!song.body || !song.body.trim()) sheet.append(el("p", { class: "empty", text: tr("No lyrics yet. Tap Edit to add them.") }));
  }

  // Text size
  const sizeRow = el("div", { class: "size-row", hidden: true },
    el("button", { class: "round", "aria-label": tr("Smaller text"), text: "A−", onclick: () => setSize(-2) }),
    el("span", { class: "hint", text: tr("Text size") }),
    el("button", { class: "round", "aria-label": tr("Bigger text"), text: "A+", onclick: () => setSize(2) })
  );
  function setSize(by) {
    state.textSize = Math.min(36, Math.max(12, state.textSize + by));
    localStorage.setItem("textSize", state.textSize);
    drawSheet();
  }

  // Saving small changes made on this page (speed, repeat, voice clips).
  async function saveSong() {
    try { await DB.save("songs", song); } catch (e) { saveFailed(e); }
    micCount.textContent = song.clips.length;
  }
  let saveTimer = null;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveSong, 1200); }
  onLeave(() => { if (saveTimer) { clearTimeout(saveTimer); saveSong(); } });

  // Voice clips
  const voice = el("section", { class: "voice", id: "voice" });
  const micCount = el("span", { text: song.clips.length });
  function drawVoice() {
    voice.replaceChildren(
      el("div", { class: "voice-head" },
        el("p", { class: "label", text: tr("Voice clips") }),
        el("span", { class: "hint", text: tr("up to 2 min each") })),
      ...song.clips.map((c) => clipRow(c, {
        songTitle: song.title,
        freshAudio: async () => { const s = await DB.get("songs", song.id); const x = s && s.clips.find((y) => y.id === c.id); return x && x.audio; },
        onPlay: scrollWithClip,
        onRename: async (name) => { c.name = name; await saveSong(); drawVoice(); },
        onDelete: async () => { song.clips = song.clips.filter((x) => x !== c); await saveSong(); drawVoice(); }
      })),
      recorderPanel(song.clips.length, async (clip) => { song.clips.push(clip); await saveSong(); drawVoice(); }),
      audioFileButton(async (clip) => { song.clips.push(clip); await saveSong(); drawVoice(); })
    );
  }

  // Metronome (when the song has a BPM)
  const metroBtn = song.bpm ? el("button", { class: "pill", "aria-label": tr("Metronome"), onclick: () => {
    if (Metronome.isOn()) Metronome.stop(); else Metronome.start(song.bpm);
    metroBtn.classList.toggle("on", Metronome.isOn());
  } }, icon("note", 18), String(song.bpm)) : null;

  // Auto-scroll
  let scrolling = false;
  let speed = Number(song.scrollSpeed) || Number(localStorage.getItem("scrollSpeed")) || 20; // pixels per second
  let lastTime = 0;
  let carry = 0;
  let pauseUntil = 0;
  // No lyrics: nothing to scroll, so auto-scroll and repeat are greyed out.
  const noLyrics = !song.body || !song.body.trim();
  const scrollBtn = el("button", { class: "fab fab-wide", onclick: toggleScroll, disabled: noLyrics });
  const speedText = el("span", { class: "speed-text" });
  const speedBox = el("div", { class: "speed", hidden: true },
    el("button", { class: "round small-round", "aria-label": tr("Slower"), text: "−", onclick: () => setSpeed(-5) }),
    speedText,
    el("button", { class: "round small-round", "aria-label": tr("Faster"), text: "+", onclick: () => setSpeed(5) }));
  const repeatBtn = el("button", { class: "round small-round repeat-btn", "aria-label": tr("Repeat"), "aria-pressed": String(!!song.repeat), disabled: noLyrics, onclick: () => {
    song.repeat = !song.repeat;
    drawScrollBtn();
    saveSoon();
  } }, icon("repeat", 18));
  const topBtn = el("button", { class: "round small-round top-btn" + (perform ? " above-perform" : ""), "aria-label": tr("Back to top"), hidden: true, onclick: () => window.scrollTo({ top: 0, behavior: "smooth" }) }, icon("up", 20));
  const onScroll = () => { topBtn.hidden = window.scrollY < 300; };
  window.addEventListener("scroll", onScroll, { passive: true });
  onLeave(() => window.removeEventListener("scroll", onScroll));

  function setSpeed(by) {
    speed = Math.min(120, Math.max(5, speed + by));
    song.scrollSpeed = speed; // this song remembers its speed
    localStorage.setItem("scrollSpeed", speed);
    drawScrollBtn();
    saveSoon();
  }
  function drawScrollBtn() {
    scrollBtn.replaceChildren(icon(scrolling ? "pause" : "play", 18), scrolling ? tr("Stop") : tr("Auto-scroll"));
    speedBox.hidden = !scrolling;
    speedText.textContent = tr("Speed") + " " + speed / 5;
    repeatBtn.classList.toggle("on", !!song.repeat);
    repeatBtn.setAttribute("aria-pressed", String(!!song.repeat));
  }
  function frame(t) {
    if (!scrolling) return;
    if (t < pauseUntil) { lastTime = t; requestAnimationFrame(frame); return; }
    if (lastTime) {
      carry += (speed * (t - lastTime)) / 1000;
      const px = Math.floor(carry);
      if (px >= 1) { window.scrollBy(0, px); carry -= px; }
      // Scrolled down by hand, for example to play a clip: wait there, don't loop or stop.
      const byHand = Date.now() - lastTouch < 8000;
      if (!byHand && song.repeat && (lyricsDone() || atBottom())) toFirstLine(t);
      else if (!byHand && atBottom()) { toggleScroll(); return; }
    }
    lastTime = t;
    requestAnimationFrame(frame);
  }
  const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  // The lyrics have scrolled past the top third of the screen.
  const lyricsDone = () => sheet.getBoundingClientRect().bottom < window.innerHeight * 0.3;
  // Puts the first line of the lyrics at the top of the screen, with a short rest before moving on.
  function toFirstLine(t) {
    sheet.scrollIntoView({ block: "start" });
    pauseUntil = t + 1500;
    carry = 0;
  }
  function toggleScroll() {
    scrolling = !scrolling;
    lastTime = 0;
    carry = 0;
    drawScrollBtn();
    if (!scrolling) return;
    lastTouch = 0;
    if (lyricsDone() || atBottom()) toFirstLine(performance.now()); // started from below the lyrics
    requestAnimationFrame(frame);
  }
  // A clip started while auto-scroll is on: keep scrolling, from the first line if we're below the lyrics.
  function scrollWithClip() {
    if (!scrolling) return;
    lastTouch = 0;
    if (lyricsDone() || atBottom()) toFirstLine(performance.now());
  }
  let lastTouch = 0; // when she last moved the page by hand
  const touched = () => { lastTouch = Date.now(); };
  ["touchstart", "touchmove", "wheel", "keydown"].forEach((name) => {
    window.addEventListener(name, touched, { passive: true });
    onLeave(() => window.removeEventListener(name, touched));
  });
  onLeave(() => { scrolling = false; });

  keepScreenOn();
  drawSheet();
  drawVoice();
  drawScrollBtn();

  const nav = navBtns(perform ? "#/set/" + encodeURIComponent(perform.set.id) : "#/");

  const linkChips = song.links.filter((l) => l.url).map((l) => {
    const name = linkName(l);
    const site = siteName(l.url);
    const dot = site === "Spotify" ? "dot-spotify" : site === "YouTube" ? "dot-youtube" : null;
    return el("a", { class: "link-chip", href: l.url, target: "_blank", rel: "noopener" }, dot ? el("span", { class: "dot " + dot }) : null, name);
  });

  const meta = [song.sharedBy ? tr("Shared by {name}", { name: song.sharedBy }) : null, song.dateAdded ? tr("Added {date}", { date: formatDate(song.dateAdded) }) : null].filter(Boolean).join(" · ");

  const capoSwitch = capo ? toggle(tr("Show without capo"), !!state.noCapo[song.id], (on) => { state.noCapo[song.id] = on; drawSheet(); }) : null;

  const nodes = [
    el("header", { class: "page song-head" },
      el("div", { class: "topbar" },
        nav,
        perform ? el("span", { class: "hint", text: perform.n + " / " + perform.total }) : null,
        el("a", { href: "#/song/" + encodeURIComponent(song.id) + "/edit", class: "edit-link", text: tr("Edit") })
      ),
      el("div", { class: "title-row" },
        el("h1", { class: "song-title", text: song.title }),
        capo ? capoBadge : null),
      song.artist ? el("p", { class: "song-artist", text: song.artist }) : null,
      meta ? el("p", { class: "song-meta", text: meta }) : null,
      linkChips.length ? el("div", { class: "link-row" }, linkChips) : null,
      el("div", { class: "controls" },
        el("div", { class: "key-box" }, el("span", { class: "label", text: tr("Key") }), keyBox),
        el("div", { class: "button-row" },
          el("a", { href: "#voice", class: "pill", "aria-label": tr("Voice clips"), onclick: (e) => { e.preventDefault(); voice.scrollIntoView({ behavior: "smooth" }); } }, icon("mic", 18), micCount),
          metroBtn,
          el("button", { class: "pill", text: "Aa", "aria-label": tr("Text size"), onclick: () => { sizeRow.hidden = !sizeRow.hidden; } })
        )
      ),
      capo ? el("div", { class: "capo-row" }, capoLine, capoSwitch) : null,
      sizeRow
    ),
    el("main", { class: "page song-body" + (perform ? " performing" : "") },
      sheet,
      perform && perform.breakAfter ? el("div", { class: "break-line" }, el("span"), tr("Set break"), el("span")) : null,
      voice,
      song.notes ? el("section", { class: "notes" }, el("p", { class: "label", text: tr("Notes") }), el("p", { class: "notes-text", text: song.notes })) : null),
    topBtn,
    el("div", { class: "fab-col" + (perform ? " above-perform" : "") },
      speedBox,
      el("div", { class: "fab-row" }, repeatBtn, scrollBtn))
  ];

  if (perform) {
    const go = (n) => { location.hash = "#/perform/" + encodeURIComponent(perform.set.id) + "/" + n; };
    const prev = () => { if (perform.n > 1) go(perform.n - 1); };
    const next = () => { if (perform.n < perform.total) go(perform.n + 1); };
    nodes.push(el("nav", { class: "perform-bar" },
      el("button", { class: "perform-btn", disabled: perform.n === 1, onclick: prev }, icon("back"), tr("Previous")),
      el("span", { class: "hint", text: tr("{n} of {total}", { n: perform.n, total: perform.total }) }),
      el("button", { class: "perform-btn", disabled: perform.n === perform.total, onclick: next }, tr("Next"), icon("next"))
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

// Keeps the screen awake while a song is open (iOS 16.4 and newer).
function keepScreenOn() {
  onLeave(keepAwakeWhile());
}
// Asks for the screen to stay on; returns a function that lets it sleep again.
function keepAwakeWhile() {
  if (!("wakeLock" in navigator)) return () => {};
  let lock = null;
  let done = false;
  const ask = () => navigator.wakeLock.request("screen").then((l) => { lock = l; }).catch(() => {});
  const again = () => { if (!done && document.visibilityState === "visible") ask(); };
  ask();
  document.addEventListener("visibilitychange", again);
  return () => { done = true; document.removeEventListener("visibilitychange", again); if (lock) lock.release(); };
}

// One voice clip row: play, name, length · date · size, ⋯ menu.
function clipRow(clip, { songTitle, freshAudio, onPlay, onRename, onDelete }) {
  const playBtn = el("button", { class: "play", "aria-label": tr("Play {name}", { name: clip.name }) });
  const setIcon = (playing) => playBtn.replaceChildren(icon(playing ? "pause" : "play", 16));
  setIcon(false);
  playBtn.addEventListener("click", () => {
    if (!clip.audio) { alert(tr("This voice clip hasn't arrived on this device yet. Open the app with internet and it will download.")); return; }
    if (player && player.dataset.clip === clip.id && !player.paused) { player.pause(); setIcon(false); return; }
    stopAudio();
    document.querySelectorAll(".voice .play").forEach((b) => b.replaceChildren(icon("play", 16)));
    playClip();
  });

  function playClip() {
    const me = new Audio(URL.createObjectURL(clip.audio));
    player = me;
    me.dataset.clip = clip.id;
    let at = 0;           // how far it has played
    let tries = 0;
    let fixing = false;
    me.ontimeupdate = () => { if (me.currentTime > 0) at = me.currentTime; };
    me.onended = () => setIcon(false);
    me.onerror = recover;
    const begin = () => me.play().then(() => { if (player === me) setIcon(true); }).catch((e) => {
      if (player !== me || e.name === "AbortError") return; // stopped or changed to another clip
      if (e.name === "NotAllowedError") { setIcon(false); return; } // the phone wants another tap
      recover();
    });
    // The iPhone sometimes drops the sound a page has loaded. The saved clip is fine,
    // so read it again and carry on from the same place.
    async function recover() {
      if (fixing || player !== me) return;
      fixing = true;
      const audio = ++tries > 3 ? null : await freshAudio().catch(() => null);
      if (player !== me) return;
      if (!audio) { stopAudio(); setIcon(false); alert(tr("This clip can't be played. Close the app, open it again and try once more.")); return; }
      clip.audio = audio;
      URL.revokeObjectURL(me.src);
      me.src = URL.createObjectURL(audio);
      if (at > 0) me.addEventListener("loadedmetadata", () => { me.currentTime = at; }, { once: true });
      fixing = false;
      begin();
    }
    begin();
    onPlay();
  }

  const saveStatus = el("p", { class: "hint clip-status" });
  const menu = el("div", { class: "clip-menu", hidden: true },
    el("button", { text: tr("Rename"), onclick: () => {
      const name = (prompt(tr("Clip name"), clip.name) || "").trim();
      menu.hidden = true;
      if (name) onRename(name);
    } }),
    clip.audio ? saveFilesBtn(tr("Save file"), "", saveStatus, async () => clipFiles([{ title: songTitle, clips: [Object.assign({}, clip, { audio: (await freshAudio()) || clip.audio })] }])) : null,
    el("button", { class: "danger", text: tr("Delete"), onclick: () => {
      menu.hidden = true;
      if (confirm(tr("Delete the clip “{name}”?", { name: clip.name }))) onDelete();
    } })
  );

  const info = [formatTime(clip.durationSec), formatShortDate(clip.date), clip.audio ? formatBytes(clip.audio.size) : tr("not downloaded yet")].join(" · ");
  return el("div", { class: "clip" },
    el("div", { class: "clip-row" },
      playBtn,
      el("span", { class: "clip-text" },
        el("span", { class: "clip-name", text: clip.name }),
        el("span", { class: "hint", text: info })),
      el("button", { class: "more", "aria-label": tr("Clip options"), text: "⋯", onclick: () => { menu.hidden = !menu.hidden; } })
    ),
    menu,
    saveStatus
  );
}

// "Record new clip" button that turns into the recording panel.
// onSaved receives the new clip object.
function recorderPanel(existingCount, onSaved) {
  const box = el("div");
  const max = Recorder.CLIP_SECONDS;
  function idle() {
    box.replaceChildren(el("button", { type: "button", class: "record-btn", onclick: begin },
      el("span", { class: "rec-dot" }), tr("Record new clip · max 2 min")));
  }
  async function begin() {
    if (Recorder.isRecording()) return;
    stopAudio();
    const time = el("span", { text: "0:00" });
    const bar = el("div", { class: "rec-fill" });
    box.replaceChildren(el("div", { class: "rec-panel" },
      el("div", { class: "rec-top" },
        el("span", { class: "rec-label" }, el("span", { class: "rec-dot rec-dot-sm" }), tr("Recording…")),
        el("span", {}, time, el("span", { class: "hint", text: " / " + formatTime(max) }))),
      el("div", { class: "rec-bar" }, bar),
      el("button", { type: "button", class: "btn-record", text: tr("Stop & save"), onclick: () => Recorder.stop() })
    ));
    try {
      await Recorder.start(max,
        (s) => { time.textContent = formatTime(Math.floor(s)); bar.style.width = (s / max) * 100 + "%"; },
        (blob, seconds) => {
          const name = (prompt(tr("Name this clip"), tr("Clip") + " " + (existingCount + 1)) || "").trim() || tr("Clip") + " " + (existingCount + 1);
          onSaved({ id: DB.newId(), name, durationSec: seconds, date: new Date().toISOString(), audio: blob, ext: "wav" });
        });
    } catch (e) {
      alert(tr("Couldn't start recording.") + " " + micProblem(e));
      idle();
    }
  }
  onLeave(() => Recorder.stop());
  idle();
  return box;
}

// "Add audio file" button: adds a file (Voice Memos .m4a, .mp3, .wav) as it is.
function audioFileButton(onSaved) {
  const input = el("input", { type: "file", accept: "audio/*,.m4a,.mp3,.wav,.aac", hidden: true });
  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    if (file.size > 60 * 1024 * 1024 && !confirm(tr("This file is {size}. Add it anyway?", { size: formatBytes(file.size) }))) return;
    const ext = ((file.name.match(/\.([a-z0-9]+)$/i) || [])[1] || "").toLowerCase();
    const types = { m4a: "audio/mp4", mp3: "audio/mpeg", wav: "audio/wav", aac: "audio/aac" };
    const audio = new Blob([file], { type: file.type || types[ext] || "audio/mp4" });
    const durationSec = await audioDuration(audio);
    onSaved({ id: DB.newId(), name: file.name.replace(/\.[^.]+$/, ""), durationSec, date: new Date().toISOString(), audio, ext: ext || "m4a" });
  });
  return el("div", {},
    el("button", { type: "button", class: "file-btn", onclick: () => input.click() }, icon("file", 18), tr("Add audio file (Voice Memos, mp3)")),
    el("p", { class: "hint file-tip", text: tr("From Voice Memos: open the recording, tap ⋯ → Share → Save to Files. Then tap “Add audio file” and pick it.") }),
    input);
}

function audioDuration(blob) {
  return new Promise((resolve) => {
    const a = new Audio();
    const url = URL.createObjectURL(blob);
    let done = false;
    const finish = (d) => { if (done) return; done = true; URL.revokeObjectURL(url); resolve(isFinite(d) ? Math.round(d) : 0); };
    a.preload = "metadata";
    a.onloadedmetadata = () => finish(a.duration);
    a.onerror = () => finish(0);
    setTimeout(() => finish(0), 8000);
    a.src = url;
  });
}

// ---------- 5. Add / Edit song ----------

async function showEdit(id) {
  const existing = id ? await DB.get("songs", id) : null;
  if (id && !existing) return notFound(tr("This song isn't in the songbook."));
  const tags = await DB.getTags();
  const draft = existing
    ? Object.assign({}, existing, { tags: existing.tags.slice(), links: existing.links.map((l) => Object.assign({}, l)), clips: existing.clips.slice() })
    : DB.upgradeSong({ id: DB.newId(), title: "", artist: "", key: "", tags: state.tagFilter !== "All" ? [state.tagFilter] : [], links: [], body: "", clips: [], dateAdded: todayIso() });

  const field = (label, value, props = {}) => el("input", Object.assign({ class: "field", value: value || "", "aria-label": label }, props));
  const title = field(tr("Title"), draft.title, { autocomplete: "off", autocapitalize: "words" });
  const artist = field(tr("Artist"), draft.artist, { autocomplete: "off", autocapitalize: "words" });
  const key = field(tr("Key"), draft.key, { autocomplete: "off", autocapitalize: "words", autocorrect: "off", spellcheck: "false", placeholder: "G" });
  const sharedBy = field(tr("Shared or gifted by"), draft.sharedBy, { autocomplete: "off", autocapitalize: "words", placeholder: tr("Who shared it") });
  const dateAdded = field(tr("Date added"), draft.dateAdded, { type: "date" });
  const bpm = field(tr("BPM"), draft.bpm, { type: "number", inputmode: "numeric", min: "20", max: "300", placeholder: "—" });
  const chordSet = field(tr("Chords in this song"), draft.chordSet, { class: "field chord-set", autocomplete: "off", autocorrect: "off", autocapitalize: "words", spellcheck: "false", placeholder: tr("Ex:") + " Am C G F" });
  const body = el("textarea", { class: "field lyrics", "aria-label": tr("Lyrics and chords"), placeholder: tr("Ex:") + " [G]Amazing [G7]grace", spellcheck: "false", autocapitalize: "sentences" });
  body.value = draft.body || "";
  const notes = el("textarea", { class: "field notes-field", "aria-label": tr("Notes"), placeholder: tr("Anything to remember about this song") });
  notes.value = draft.notes || "";

  // Tab key in the lyrics box adds a tab (on a Mac keyboard) instead of jumping to the next box.
  body.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (!document.execCommand || !document.execCommand("insertText", false, "\t")) {
      body.setRangeText("\t", body.selectionStart, body.selectionEnd, "end");
    }
  });

  // Letters typed inside [ ] fix themselves: [am] → [Am], [bb] → [Bb].
  // Any that were missed (pasted ones, or a fast keyboard) are fixed when leaving the box and on Save.
  body.addEventListener("change", () => { body.value = Chords.fixBrackets(body.value); });
  body.addEventListener("input", (e) => {
    if (e.inputType && !e.inputType.startsWith("insert")) return;
    if (e.inputType === "insertFromPaste") return;
    const at = body.selectionStart;
    if (at !== body.selectionEnd) return;
    const v = body.value;
    const open = v.lastIndexOf("[", at - 1);
    if (open === -1 || v.lastIndexOf("]", at - 1) > open || v.lastIndexOf("\n", at - 1) > open) return;
    let close = v.indexOf("]", open);
    const lineEnd = v.indexOf("\n", open);
    if (close === -1 || (lineEnd !== -1 && lineEnd < close)) close = at;
    const inside = v.slice(open + 1, close);
    const fixed = Chords.chordCase(inside);
    if (fixed === inside) return;
    body.setRangeText(fixed, open + 1, close, "preserve");
    body.setSelectionRange(at, at);
  });

  // Key: first letter capital, the rest small (Am, Bb, F#m).
  key.addEventListener("input", () => {
    const at = key.selectionStart;
    const fixed = key.value.charAt(0).toUpperCase() + key.value.slice(1).toLowerCase();
    if (fixed !== key.value) { key.value = fixed; key.setSelectionRange(at, at); }
  });
  chordSet.addEventListener("change", () => { chordSet.value = Chords.splitList(chordSet.value).join(" "); });

  // Changing the key moves all the chords (G → A moves every chord up 2).
  let lastKey = DB.fixKey(draft.key);
  const keyNote = el("p", { class: "hint key-note", hidden: true });
  function applyKey() {
    const now = DB.fixKey(key.value);
    if (now === lastKey) return;
    const steps = Chords.keySteps(lastKey, now);
    if (steps) {
      const flats = Chords.useFlats(now) ? true : (/b/.test(now.slice(1, 2)) ? true : false);
      body.value = Chords.transposeBody(body.value, steps, flats);
      chordSet.value = Chords.splitList(chordSet.value).map((c) => Chords.isChord(c) ? Chords.transpose(c, steps, flats) : c).join(" ");
      keyNote.textContent = tr(steps > 0 ? "All chords moved up {steps} ({from} → {to}). Tap Save to keep it." : "All chords moved down {steps} ({from} → {to}). Tap Save to keep it.",
        { steps: many(Math.abs(steps), "half step"), from: lastKey, to: now });
      keyNote.hidden = false;
    }
    lastKey = now;
  }
  key.addEventListener("change", applyKey);

  // Capo: "None" button, or I to XII from the list.
  const capoNone = el("button", { type: "button", class: "chip", text: tr("None"), "aria-label": tr("No capo"), onclick: () => { draft.capo = 0; drawCapo(); } });
  const capoSelect = el("select", { class: "capo-select", "aria-label": tr("Capo fret"), onchange: () => { draft.capo = Number(capoSelect.value) || 0; drawCapo(); } },
    el("option", { value: "0", text: "I – XII" }),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => el("option", { value: String(n), text: roman(n) })));
  function drawCapo() {
    const c = Number(draft.capo) || 0;
    capoNone.classList.toggle("on", c === 0);
    capoSelect.value = String(c);
    capoSelect.classList.toggle("on", c > 0);
  }
  drawCapo();
  const capoBox = el("div", { class: "capo-pick" }, capoNone, capoSelect);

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
      el("button", { type: "button", class: "chip chip-add-text", text: tr("+ New tag"), onclick: async () => {
        const name = (prompt(tr("New tag name")) || "").trim();
        if (!name) return;
        if (!tags.includes(name)) { tags.push(name); await DB.saveTags(tags); }
        if (!draft.tags.includes(name)) draft.tags.push(name);
        drawTags();
      } })
    );
  }
  drawTags();

  // Links: one box and an "Add link" button. Added links show above it.
  draft.links = draft.links.filter((l) => (l.url || "").trim());
  const linkList = el("div", { class: "link-list" });
  const linkInput = field(tr("Link"), "", { type: "url", placeholder: tr("Paste a link (YouTube, Spotify, chords…)"), autocapitalize: "off", autocorrect: "off" });
  function addLink() {
    const url = fixUrl(linkInput.value);
    if (!url) { linkInput.focus(); return; }
    draft.links.push({ url, label: "" });
    linkInput.value = "";
    drawLinks();
  }
  linkInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } });
  function drawLinks() {
    linkList.replaceChildren(...draft.links.map((l, i) => el("div", { class: "link-item" },
      el("span", { class: "row-main" }, el("span", { class: "row-title", text: linkName(l) }), el("span", { class: "link-url", text: l.url })),
      el("button", { type: "button", class: "remove", "aria-label": tr("Remove link"), onclick: () => { draft.links.splice(i, 1); drawLinks(); } }, icon("close", 18)))));
  }
  drawLinks();
  const linksBox = el("div", { class: "links-edit" }, linkList,
    el("div", { class: "link-add" }, linkInput, el("button", { type: "button", class: "btn-outline small", text: tr("Add link"), onclick: addLink })));

  const clipsBox = el("div");
  function drawClips() {
    clipsBox.replaceChildren(
      ...draft.clips.map((c) => el("div", { class: "clip-row edit-clip" },
        el("button", { type: "button", class: "clip-name-btn", onclick: () => {
          const name = (prompt(tr("Clip name"), c.name) || "").trim();
          if (name) { c.name = name; drawClips(); }
        } }, el("b", { text: c.name }), el("span", { class: "hint", text: " · " + formatTime(c.durationSec) })),
        el("button", { type: "button", class: "text-danger", text: tr("Delete"), onclick: () => {
          if (confirm(tr("Delete the clip “{name}”?", { name: c.name }))) { draft.clips = draft.clips.filter((x) => x !== c); drawClips(); }
        } })
      )),
      recorderPanel(draft.clips.length, (clip) => { DB.keepSound(clip); draft.clips.push(clip); drawClips(); }),
      audioFileButton((clip) => { DB.keepSound(clip); draft.clips.push(clip); drawClips(); })
    );
  }
  drawClips();

  chordBar(body, () => Chords.splitList(chordSet.value));

  // Leaving with the back arrow or the house: ask first when something isn't saved.
  const snapshot = () => JSON.stringify([title, artist, key, sharedBy, dateAdded, bpm, chordSet, body, notes, linkInput].map((f) => f.value)
    .concat(draft.capo, draft.tags, draft.links.map((l) => l.url), draft.clips.map((c) => c.id + c.name)));
  const atStart = snapshot();
  const mayLeave = () => (snapshot() === atStart && !Recorder.isRecording()) || confirm(tr("Leave without saving your changes?"));

  async function save() {
    try { await trySave(); } catch (e) {
      saveFailed(e);
    }
  }
  async function trySave() {
    applyKey();
    draft.title = DB.titleCase(title.value.trim());
    if (!draft.title) { alert(tr("Please give the song a title.")); title.focus(); return; }
    if (Recorder.isRecording()) { alert(tr("Please stop the recording first.")); return; }
    if (linkInput.value.trim()) addLink(); // a link pasted but not added yet
    draft.artist = DB.titleCase(artist.value.trim());
    draft.key = DB.fixKey(key.value);
    draft.sharedBy = sharedBy.value.trim();
    draft.dateAdded = dateAdded.value || todayIso();
    draft.bpm = bpm.value ? String(Math.round(Number(bpm.value))) : "";
    draft.chordSet = Chords.splitList(chordSet.value).join(" ");
    draft.notes = notes.value.replace(/\s+$/, "");
    draft.links = draft.links.map((l) => ({ url: fixUrl(l.url), label: (l.label || "").trim() })).filter((l) => l.url);
    draft.body = Chords.fixBrackets(Chords.toBrackets(body.value)).replace(/\s+$/, "");
    await DB.save("songs", draft);
    // Opened from a set: go back to the set. Otherwise show the song.
    const before = trail[trail.length - 2] || "";
    location.hash = before.startsWith("#/perform/") ? before : "#/song/" + encodeURIComponent(draft.id);
  }

  async function del() {
    if (!confirm(tr("Delete “{title}” and its voice clips? This can't be undone.", { title: existing.title }))) return;
    await DB.remove("songs", existing.id);
    // Take it out of set lists too.
    for (const set of await DB.all("sets")) {
      if (set.items.includes(existing.id)) {
        set.items = set.items.filter((x) => x !== existing.id);
        await DB.save("sets", set);
      }
    }
    location.hash = "#/";
  }

  const labelled = (text, ...children) => el("div", { class: "group" }, el("span", { class: "label", text }), ...children);

  render(
    el("header", { class: "edit-head" },
      navBtns(existing ? "#/song/" + encodeURIComponent(id) : "#/", mayLeave),
      el("h1", { text: existing ? tr("Edit song") : tr("Add song") }),
      el("button", { class: "btn-gold small", text: tr("Save"), onclick: save })
    ),
    el("main", { class: "page edit-body" },
      labelled(tr("Title"), title),
      el("div", { class: "two-col" }, labelled(tr("Artist"), artist), el("div", { class: "key-col" }, labelled(tr("Key"), key))),
      keyNote,
      el("div", { class: "two-col capo-bpm" }, labelled(tr("Capo"), capoBox), el("div", { class: "bpm-col" }, labelled(tr("BPM"), bpm))),
      labelled(tr("Tags"), tagBox),
      el("div", { class: "two-col" }, labelled(tr("Shared / gifted by"), sharedBy), el("div", { class: "date-col" }, labelled(tr("Date added"), dateAdded))),
      labelled(tr("Links"), linksBox),
      labelled(tr("Chords in this song"), chordSet,
        el("p", { class: "hint", text: tr("Type the chords once, like Am C G F. While you write the lyrics they show as buttons on top of the keyboard: tap one to put it in.") })),
      labelled(tr("Lyrics & chords"), body,
        el("p", { class: "hint", html: tr("Put chords in [brackets] before the word, like <b>[G]Amazing [G7]grace</b>, or paste chords on the line above the words. Section names go on their own line, like <b>[Chorus]</b>. Changing the Key moves all the chords.") })),
      labelled(tr("Voice clips"), clipsBox),
      labelled(tr("Notes"), notes),
      el("button", { class: "btn-gold wide", text: tr("Save"), onclick: save }),
      existing ? el("button", { class: "btn-danger wide", text: tr("Delete song"), onclick: del }) : null
    )
  );
  if (!existing) title.focus();
  if (state.focusTitle) { state.focusTitle = false; title.focus(); title.select(); }
}

// The row of chord buttons on top of the keyboard while typing lyrics.
// "[ ]" puts in brackets with the cursor inside; a chord button puts in [Am].
function chordBar(textarea, getChords) {
  const bar = el("div", { class: "chord-bar", hidden: true, role: "toolbar", "aria-label": tr("Chords") });
  document.body.append(bar);
  onLeave(() => bar.remove());

  function insert(text, cursorBack) {
    textarea.focus();
    if (!document.execCommand || !document.execCommand("insertText", false, text)) {
      textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, "end");
    }
    if (cursorBack) { const p = textarea.selectionStart - cursorBack; textarea.setSelectionRange(p, p); }
  }
  // Buttons act on touch/press without taking the cursor away from the lyrics box.
  const key = (label, cls, fn) => {
    const b = el("button", { type: "button", class: "chord-key " + cls, text: label });
    b.addEventListener("pointerdown", (e) => e.preventDefault());
    b.addEventListener("mousedown", (e) => e.preventDefault());
    b.addEventListener("click", (e) => { e.preventDefault(); fn(); });
    return b;
  };
  function draw() {
    const chords = getChords();
    bar.replaceChildren(
      key("[ ]", "brackets", () => insert("[]", 1)),
      ...chords.map((c) => key(c, "", () => insert("[" + c + "]", 0))),
      ...(chords.length ? [] : [el("span", { class: "hint", text: tr("Add chords in “Chords in this song”") })]));
  }
  // Keep the bar just above the keyboard (the visible part of the screen).
  function place() {
    if (bar.hidden) return;
    const vv = window.visualViewport;
    const bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    bar.style.top = (bottom - bar.offsetHeight) + "px";
  }
  textarea.addEventListener("focus", () => { draw(); bar.hidden = false; place(); });
  textarea.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== textarea) bar.hidden = true; }, 200));
  const vv = window.visualViewport;
  if (vv) {
    vv.addEventListener("resize", place);
    vv.addEventListener("scroll", place);
    onLeave(() => { vv.removeEventListener("resize", place); vv.removeEventListener("scroll", place); });
  }
  window.addEventListener("resize", place);
  onLeave(() => window.removeEventListener("resize", place));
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
    const meta = [set.venue, many(ids.length, "song"), breaks ? many(breaks, "break") : null].filter(Boolean).join(" · ");
    const preview = !isPast && ids.length
      ? el("span", { class: "card-preview" },
        ids.slice(0, 3).map((id, i) => el("span", { text: (i + 1) + ". " + titles.get(id) })),
        ids.length > 3 ? el("span", { class: "hint", text: tr("+{n} more", { n: ids.length - 3 }) }) : null)
      : null;
    return el("a", { class: "card" + (isPast ? " past" : ""), href: "#/set/" + encodeURIComponent(set.id) },
      el("span", { class: "card-top" }, el("span", { class: "card-title", text: set.name || tr("Untitled set") }), el("span", { class: "hint", text: formatDate(set.date) })),
      el("span", { class: "hint", text: meta }),
      preview,
      isPast ? el("span", { class: "hint", text: tr("Open to reuse as a new set") }) : null
    );
  };

  render(
    el("header", { class: "page sets-head" },
      el("div", { class: "topbar" }, navBtns("#/"), el("a", { href: "#/newset", class: "btn-gold small", text: tr("+ New set") })),
      el("h1", { class: "page-title", text: tr("Set lists") })
    ),
    el("main", { class: "page with-tabs cards" },
      el("p", { class: "label gold", text: tr("Upcoming") }),
      upcoming.length ? upcoming.map((s) => card(s, false)) : el("p", { class: "empty", text: tr("No upcoming shows. Tap “+ New set” to plan one.") }),
      past.length ? el("p", { class: "label", text: tr("Past") }) : null,
      past.map((s) => card(s, true))
    ),
    tabBar("sets")
  );
}

// ---------- 4. One set ----------

async function showSet(id) {
  const set = await DB.get("sets", id);
  if (!set) return notFound(tr("This set list no longer exists."));
  const songs = await DB.all("songs");
  const byId = new Map(songs.map((s) => [s.id, s]));
  set.items = set.items.filter((i) => i === "break" || byId.has(i));
  const isPast = set.date && set.date < todayIso();

  const list = el("div", { class: "set-list" });
  const save = () => DB.save("sets", set);

  function drawList() {
    let n = 0;
    list.replaceChildren(...set.items.map((item, index) => {
      const remove = el("button", { class: "remove", "aria-label": tr("Remove from set"), onclick: () => { set.items.splice(index, 1); save(); drawList(); } }, icon("close", 18));
      const handle = el("span", { class: "handle", "aria-label": tr("Drag to reorder"), text: "≡" });
      let row;
      if (item === "break") {
        row = el("div", { class: "item break-item" }, el("div", { class: "break-line" }, el("span"), tr("Set break"), el("span")), remove, handle);
      } else {
        n++;
        const s = byId.get(item);
        row = el("div", { class: "item" },
          el("span", { class: "num", text: n }),
          el("a", { class: "item-main", href: "#/perform/" + encodeURIComponent(set.id) + "/" + n },
            el("span", { class: "row-title", text: s.title }),
            el("span", { class: "row-sub" }, s.key ? el("span", { text: tr("Key") + " " + s.key }) : null, s.capo ? el("span", { text: tr("Capo") + " " + roman(s.capo) }) : null, tagPills(s.tags))),
          remove, handle);
      }
      row.dataset.index = index;
      makeDraggable(row, handle);
      return row;
    }));
    if (!set.items.length) list.append(el("p", { class: "empty", text: tr("No songs yet. Tap “+ Songs” to add some.") }));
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
    const q = el("input", { type: "search", placeholder: tr("Search songs"), "aria-label": tr("Search songs") });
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
      if (!songs.length) results.append(el("p", { class: "empty", text: tr("Add songs on the Songs tab first.") }));
    };
    q.addEventListener("input", draw);
    draw();
    picker.replaceChildren(el("div", { class: "sheet-panel" },
      el("div", { class: "sheet-top" }, el("h2", { text: tr("Add songs") }), el("button", { class: "btn-gold small", text: tr("Done"), onclick: () => { picker.hidden = true; } })),
      el("label", { class: "search" }, icon("search", 18), q),
      results));
    picker.hidden = false;
  }

  async function reuse() {
    const copy = { id: DB.newId(), name: set.name, date: "", venue: set.venue, items: set.items.slice() };
    await DB.save("sets", copy);
    location.hash = "#/set/" + encodeURIComponent(copy.id) + "/edit";
  }

  const countText = el("span");
  function drawCount() {
    const n = set.items.filter((i) => i !== "break").length;
    countText.textContent = many(n, "song");
  }
  drawCount();
  drawList();

  render(
    el("header", { class: "page set-head" },
      el("div", { class: "topbar" },
        navBtns("#/sets"),
        el("a", { href: "#/set/" + encodeURIComponent(set.id) + "/edit", class: "edit-link", text: tr("Edit") })),
      el("h1", { class: "page-title", text: set.name || tr("Untitled set") }),
      el("p", { class: "song-artist", text: [formatDate(set.date), set.venue].filter(Boolean).join(" · ") }),
      el("div", { class: "button-row" },
        el("a", { href: "#/perform/" + encodeURIComponent(set.id) + "/1", class: "btn-gold grow" }, icon("play", 16), tr("Perform set")),
        el("button", { class: "btn-outline", text: tr("+ Songs"), onclick: openPicker })),
      el("div", { class: "button-row" },
        el("button", { class: "btn-outline small", text: tr("+ Set break"), onclick: () => { set.items.push("break"); save(); drawList(); } }),
        isPast ? el("button", { class: "btn-outline small", text: tr("Reuse as new set"), onclick: reuse }) : null)
    ),
    el("main", { class: "page set-page" },
      el("p", { class: "hint" }, countText, " · " + tr("Drag ≡ to reorder · Tap a song to open it")),
      list),
    picker
  );
}

async function showSetForm(id) {
  const existing = id ? await DB.get("sets", id) : null;
  if (id && !existing) return notFound(tr("This set list no longer exists."));
  const set = existing || { id: DB.newId(), name: "", date: "", venue: "", items: [] };
  const name = el("input", { class: "field", value: set.name, "aria-label": tr("Show name"), placeholder: tr("Show name") });
  const date = el("input", { class: "field", type: "date", value: set.date || "", "aria-label": tr("Date") });
  const venue = el("input", { class: "field", value: set.venue || "", "aria-label": tr("Venue"), placeholder: tr("Venue") });

  const snapshot = () => [name, date, venue].map((f) => f.value).join("\n");
  const atStart = snapshot();

  async function save() {
    set.name = name.value.trim() || tr("Untitled set");
    set.date = date.value;
    set.venue = venue.value.trim();
    await DB.save("sets", set);
    location.hash = "#/set/" + encodeURIComponent(set.id);
  }
  async function del() {
    if (!confirm(tr("Delete the set “{name}”? The songs stay in the songbook.", { name: set.name }))) return;
    await DB.remove("sets", set.id);
    location.hash = "#/sets";
  }
  const labelled = (text, input) => el("div", { class: "group" }, el("span", { class: "label", text }), input);

  render(
    el("header", { class: "edit-head" },
      navBtns(existing ? "#/set/" + encodeURIComponent(set.id) : "#/sets", () => snapshot() === atStart || confirm(tr("Leave without saving your changes?"))),
      el("h1", { text: existing ? tr("Edit set") : tr("New set") }),
      el("button", { class: "btn-gold small", text: tr("Save"), onclick: save })
    ),
    el("main", { class: "page edit-body" },
      labelled(tr("Show name"), name),
      labelled(tr("Date"), date),
      labelled(tr("Venue"), venue),
      el("button", { class: "btn-gold wide", text: tr("Save"), onclick: save }),
      existing ? el("button", { class: "btn-danger wide", text: tr("Delete set"), onclick: del }) : null
    )
  );
  if (!existing) name.focus();
}

function notFound(message) {
  render(el("div", { class: "page song-head" },
    navBtns("#/"),
    el("p", { text: message }),
    el("a", { href: "#/", class: "edit-link", text: tr("Back to songs") })));
}

// ---------- Start ----------

// On the very first open, add one example song so the app isn't empty.
async function firstRun() {
  if (localStorage.getItem("seeded")) return;
  localStorage.setItem("seeded", "1");
  if ((await DB.all("songs")).length) return;
  await DB.put("songs", DB.upgradeSong({
    id: "sample-amazing-grace", // the same on every device, so sync doesn't make two
    title: "Amazing Grace",
    artist: "Traditional · John Newton",
    key: "G",
    tags: ["English"],
    links: [],
    clips: [],
    updatedAt: 1,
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
  }));
}

// Sync: a few seconds after each change, when the app opens, and when it comes back on screen.
DB.onChange(() => Sync.soon());
Sync.onStatus((changedHere) => {
  // New songs arrived from another device: redraw lists (not while typing or editing).
  const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (changedHere && !typing && ["", "sets", "tags"].includes(currentPage)) route();
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && Date.now() - Sync.status().last > 30000) Sync.run();
});
window.addEventListener("online", () => Sync.run());

window.addEventListener("hashchange", route);
firstRun().catch(() => {}).then(route).then(() => Sync.run());

// Ask the device to keep this app's data even when storage runs low.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// Offline mode (only works from an https address such as GitHub Pages).
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
