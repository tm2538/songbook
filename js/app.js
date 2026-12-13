// app.js — the screens. Each screen is drawn by one function below.
// Pages: #/ (songs), #/song/ID, #/song/ID/edit, #/new, #/sets, #/set/ID,
//        #/set/ID/edit, #/newset, #/perform/SETID/NUMBER, #/settings, #/tags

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
  if (!iso) return "No date";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function formatShortDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function formatMonth(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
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
  if (s < 60) return "just now";
  if (s < 3600) return Math.round(s / 60) + " min ago";
  if (s < 86400) return Math.round(s / 3600) + " h ago";
  return new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

const todayIso = DB.todayIso;

// The house button: straight back to the song list from any screen.
function homeBtn() {
  return el("a", { href: "#/", class: "home-btn", "aria-label": "Song list", title: "Song list" }, icon("home", 22));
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
    el("a", { href: "#/", class: "tab" + (active === "songs" ? " active" : "") }, icon("songs", 22), "Songs"),
    el("a", { href: "#/sets", class: "tab" + (active === "sets" ? " active" : "") }, icon("sets", 22), "Set lists")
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
  tagFilter: "All",
  sort: localStorage.getItem("sort") || "az", // "az" or "date"
  noCapo: {},    // song id → true when "Show without capo" is on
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

let currentPage = "";
async function route() {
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
    app.replaceChildren(el("div", { class: "page" }, el("p", { text: "Something went wrong: " + err.message }), el("a", { href: "#/", class: "link", text: "Back to songs" })));
  }
}

function render(...nodes) {
  app.replaceChildren(...nodes);
}

// ---------- 1. Songs index ----------

async function showIndex() {
  const [songs, tags] = await Promise.all([DB.all("songs"), DB.getTags()]);
  if (state.tagFilter !== "All" && !tags.includes(state.tagFilter)) state.tagFilter = "All";

  const list = el("div", { class: "song-list" });
  const count = el("span", { class: "count" });
  const chips = el("div", { class: "chips wrap" });

  // Search text for each song, prepared once.
  const haystack = new Map(songs.map((s) => [s.id, fold([s.title, s.artist, s.sharedBy, s.notes, Chords.plainText(s.body)].join("\n"))]));

  function drawChips() {
    chips.replaceChildren(
      ...["All", ...tags].map((t) => el("button", {
        class: "chip" + (state.tagFilter === t ? " on" : ""),
        text: t,
        onclick: () => { state.tagFilter = t; drawChips(); drawList(); }
      })),
      el("button", { class: "chip chip-add", "aria-label": "New tag", text: "+", onclick: addTag }),
      el("a", { class: "chip chip-add chip-icon", href: "#/tags", "aria-label": "Edit tags" }, icon("pencil", 16))
    );
  }

  async function addTag() {
    const name = (prompt("New tag name") || "").trim();
    if (!name || tags.includes(name)) return;
    tags.push(name);
    await DB.saveTags(tags);
    drawChips();
  }

  const sortBtns = el("div", { class: "segmented small-seg", role: "group", "aria-label": "Order" });
  function drawSort() {
    sortBtns.replaceChildren(
      el("button", { class: state.sort === "az" ? "on" : "", text: "A–Z", onclick: () => setSort("az") }),
      el("button", { class: state.sort === "date" ? "on" : "", text: "Newest", onclick: () => setSort("date") }));
  }
  function setSort(s) { state.sort = s; localStorage.setItem("sort", s); drawSort(); drawList(); }

  function row(s, n) {
    return el("a", { class: "row", href: "#/song/" + encodeURIComponent(s.id) },
      el("span", { class: "row-left" },
      el("span", { class: "row-num", text: n }),
      el("span", { class: "row-main" },
        el("span", { class: "row-title", text: s.title }),
        el("span", { class: "row-sub" },
          s.artist ? el("span", { text: s.artist }) : null,
          state.sort === "date" && s.sharedBy ? el("span", { text: "from " + s.sharedBy }) : null,
          tagPills(s.tags))
      )),
      el("span", { class: "row-key", text: s.key || "" })
    );
  }

  function drawList() {
    const q = fold(state.search.trim());
    const shown = songs.filter((s) =>
      (state.tagFilter === "All" || s.tags.includes(state.tagFilter)) &&
      (!q || haystack.get(s.id).includes(q)));
    count.textContent = shown.length + (shown.length === 1 ? " song" : " songs");
    if (state.sort === "date") {
      // Timeline: newest first, with a heading for each month.
      shown.sort((a, b) => (b.dateAdded || "").localeCompare(a.dateAdded || "") || (b.updatedAt || 0) - (a.updatedAt || 0));
      const out = [];
      let month = null;
      shown.forEach((s) => {
        const m = (s.dateAdded || "").slice(0, 7);
        if (m !== month) { month = m; out.push(el("p", { class: "label month", text: s.dateAdded ? formatMonth(s.dateAdded) : "No date" })); }
        out.push(row(s, out.filter((x) => x.classList.contains("row")).length + 1));
      });
      list.replaceChildren(...out);
    } else {
      shown.sort(byTitle);
      list.replaceChildren(...shown.map((s, i) => row(s, i + 1)));
    }
    if (!songs.length) {
      list.append(el("p", { class: "empty", text: "No songs yet. Tap the green + to add your first song, or the red button to record one." }));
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
  drawSort();
  drawList();

  render(
    el("header", { class: "page index-head" },
      el("div", { class: "title-row" },
        el("h1", { class: "app-title", text: "Песни для души" }),
        el("a", { href: "#/settings", class: "icon-btn", "aria-label": "Settings" }, icon("gear", 22))),
      el("p", { class: "app-subtitle", text: "Canciones para el alma" }),
      el("label", { class: "search" }, icon("search", 18), search),
      chips
    ),
    el("main", { class: "page with-tabs" },
      el("div", { class: "list-head" }, count, sortBtns),
      list,
      el("a", { href: "#/settings", class: "settings-link" }, icon("gear", 18), "Settings, sync & backup")),
    el("div", { class: "fab-stack" },
      el("button", { class: "fab-rec", "aria-label": "Record a new song now", onclick: quickCapture }, el("span", { class: "rec-dot big" })),
      el("a", { href: "#/new", class: "fab", "aria-label": "Add song" }, icon("plus", 22))),
    tabBar("songs")
  );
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
      el("p", { class: "rec-label" }, el("span", { class: "rec-dot rec-dot-sm" }), "Recording a new song"),
      time,
      el("p", { class: "hint", text: "Up to 10 minutes · about 2 MB a minute" }),
      el("div", { class: "rec-bar" }, bar),
      el("button", { class: "btn-record wide", text: "Stop & save", onclick: () => Recorder.stop() }),
      el("button", { class: "btn-outline wide", text: "Cancel", onclick: () => {
        if (!confirm("Throw away this recording?")) return;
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
        title: "New song " + now.toLocaleDateString(undefined, { day: "numeric", month: "short" }) + ", " + now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
        artist: "", key: "", tags: [], links: [], body: "", dateAdded: todayIso(),
        clips: [{ id: DB.newId(), name: "Recording", durationSec: seconds, date: now.toISOString(), audio: blob, ext: "wav" }]
      });
      await DB.save("songs", song);
      state.focusTitle = true;
      location.hash = "#/song/" + encodeURIComponent(song.id) + "/edit";
    }
  ).catch((e) => {
    close();
    alert("Couldn't start recording. " + (e.message || "Please allow the microphone."));
  });
}

// ---------- Settings ----------

async function showSettings() {
  // Look
  const themeBtns = el("div", { class: "segmented", role: "group", "aria-label": "Theme" });
  function drawTheme() {
    const pick = localStorage.getItem("theme") || "auto";
    themeBtns.replaceChildren(...[["auto", "Auto"], ["dark", "Dark"], ["light", "Light"]].map(([v, t]) =>
      el("button", { class: pick === v ? "on" : "", text: t, onclick: () => { localStorage.setItem("theme", v); applyTheme(); drawTheme(); } })));
  }
  drawTheme();
  const pattern = toggle("Background pattern", (localStorage.getItem("pattern") || "on") === "on", (on) => {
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
          st.running ? "Syncing…" : st.error ? st.error : st.last ? "Synced " + timeAgo(st.last) : "Not synced yet"),
        el("p", { class: "hint", text: "Connected to " + s.owner + "/" + s.repo + ". Songs sync when the app opens and a few seconds after each change." }),
        el("div", { class: "button-row" },
          el("button", { class: "btn-gold small", text: "Sync now", disabled: st.running, onclick: () => Sync.run() }),
          el("button", { class: "btn-outline small", text: "Disconnect", onclick: () => {
            if (confirm("Stop syncing on this device? Songs stay on this device and in GitHub.")) { Sync.disconnect(); drawSync(); }
          } })));
      return;
    }
    const s = Sync.settings();
    const owner = el("input", { class: "field", value: s.owner, placeholder: "GitHub user name", "aria-label": "GitHub user name", autocapitalize: "off", autocomplete: "off", spellcheck: "false" });
    const repo = el("input", { class: "field", value: s.repo, placeholder: "songbook-data", "aria-label": "Repository name", autocapitalize: "off", autocomplete: "off", spellcheck: "false" });
    const token = el("input", { class: "field", type: "password", placeholder: "github_pat_…", "aria-label": "Access key (token)", autocomplete: "off" });
    const msg = el("p", { class: "hint" });
    const btn = el("button", { class: "btn-gold wide", text: "Connect", onclick: async () => {
      if (!owner.value.trim() || !token.value.trim()) { msg.textContent = "Please fill in the user name and the access key."; return; }
      btn.disabled = true;
      msg.textContent = "Checking…";
      try {
        await Sync.test(owner.value, repo.value || "songbook-data", token.value);
        Sync.configure(owner.value, repo.value, token.value);
        drawSync();
        Sync.run();
      } catch (e) {
        msg.textContent = e.message || "Couldn't reach GitHub.";
        btn.disabled = false;
      }
    } });
    syncBox.replaceChildren(
      el("p", { class: "hint", text: "Keep the same songs on your iPhone and Mac. Songs are kept in a private GitHub repository. Do this once on each device." }),
      el("span", { class: "label", text: "GitHub user name" }), owner,
      el("span", { class: "label", text: "Repository" }), repo,
      el("span", { class: "label", text: "Access key (token)" }), token,
      btn, msg);
  }
  drawSync();
  Sync.onStatus(() => { if (currentPage === "settings" && syncBox.isConnected) { drawSync(); drawUsage(); } });

  // Space used
  const usageBox = el("div", { class: "group" });
  async function drawUsage() {
    const u = await DB.usage();
    const parts = [
      el("div", { class: "usage-line" }, el("span", { text: "Recordings (" + u.clipCount + ")" }), el("b", { text: formatBytes(u.clipBytes) })),
      el("div", { class: "usage-line" }, el("span", { text: "Songs (" + u.songCount + ")" }), el("b", { text: formatBytes(u.textBytes) }))
    ];
    if (u.quota) {
      const pct = Math.min(100, (u.total / u.quota) * 100);
      parts.push(
        el("div", { class: "meter" }, el("div", { class: "meter-fill", style: "width:" + Math.max(1, pct).toFixed(1) + "%" })),
        el("p", { class: "hint", text: "The app uses " + formatBytes(u.total) + " of about " + formatBytes(u.quota) + " it may use on this device." }));
    }
    parts.push(el("p", { class: "hint", text: "New recordings take about 2 MB a minute." }));
    usageBox.replaceChildren(...parts);
  }
  drawUsage();

  render(
    el("header", { class: "page song-head" },
      el("div", { class: "topbar" }, el("div", { class: "top-left" }, el("a", { href: "#/", class: "back" }, icon("back"), "Songs"), homeBtn())),
      el("h1", { class: "page-title", text: "Settings" })),
    el("main", { class: "page settings" },
      el("section", { class: "group" }, el("span", { class: "label", text: "Look" }), themeBtns, pattern),
      el("section", { class: "group" }, el("span", { class: "label", text: "Sync between devices" }), syncBox),
      el("section", { class: "group" }, el("span", { class: "label", text: "Tags" }),
        el("a", { href: "#/tags", class: "btn-outline small" }, icon("pencil", 16), "Rename or delete tags")),
      el("section", { class: "group" }, el("span", { class: "label", text: "Space used" }), usageBox),
      backupBox())
  );
}

// Backup and restore.
function backupBox() {
  const status = el("p", { class: "hint" });
  // Shows which version of the app is running (the name of the device's saved copy).
  const version = el("p", { class: "hint" });
  if (window.caches) caches.keys().then((keys) => {
    const name = keys.find((k) => k.startsWith("songbook-v"));
    if (name) version.textContent = "App version " + name.replace("songbook-v", "");
  });
  const saveBtn = el("button", { class: "btn-outline small", text: "Save backup" });
  const input = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  const mergeInput = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  const restoreBtn = el("button", { class: "btn-outline small", text: "Restore backup", onclick: () => input.click() });
  const mergeBtn = el("button", { class: "btn-outline small", text: "Add songs from a backup", onclick: () => mergeInput.click() });

  let readyFile = null;
  saveBtn.addEventListener("click", async () => {
    if (readyFile) return shareFile(readyFile);
    status.textContent = "Preparing backup…";
    const blob = await DB.exportAll();
    readyFile = new File([blob], "songs-backup-" + todayIso() + ".json", { type: "application/json" });
    // iPhone needs a fresh tap to open the share sheet, so ask for one.
    saveBtn.textContent = "Tap again to save the file";
    status.textContent = "Backup ready (" + formatBytes(blob.size) + "). Choose “Save to Files”, then iCloud Drive.";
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
    input.value = "";
    if (!file) return;
    if (!confirm("Restoring replaces ALL songs, set lists and voice notes on this device with the ones in the backup. Continue?")) return;
    try {
      const n = await DB.importAll(await file.text());
      alert(`Restored ${n} songs.`);
      route();
    } catch (e) {
      alert("That file couldn't be restored. " + e.message);
    }
  });

  mergeInput.addEventListener("change", async () => {
    const file = mergeInput.files[0];
    mergeInput.value = "";
    if (!file) return;
    try {
      const r = await DB.mergeImport(await file.text());
      alert(`Added ${r.added} songs.` + (r.skipped ? ` ${r.skipped} were already here and stayed as they are.` : ""));
      route();
    } catch (e) {
      alert("That file couldn't be read. " + e.message);
    }
  });

  return el("section", { class: "group" },
    el("span", { class: "label", text: "Backup" }),
    el("div", { class: "button-row" }, saveBtn, restoreBtn, mergeBtn, input, mergeInput),
    el("p", { class: "hint", text: "“Restore” replaces everything. “Add songs” keeps your songs and adds the new ones next to them." }),
    status,
    version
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
    const name = (prompt(`New name for “${t}”`, t) || "").trim();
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
    if (!confirm(`Delete the tag “${t}”?` + (n ? ` It will be taken off ${n} song${n === 1 ? "" : "s"}. The songs stay.` : ""))) return;
    tags.splice(tags.indexOf(t), 1);
    await DB.saveTags(tags);
    await retag(t, null);
    if (state.tagFilter === t) state.tagFilter = "All";
    draw();
  }

  async function add() {
    const name = (prompt("New tag name") || "").trim();
    if (!name || tags.includes(name)) return;
    tags.push(name);
    await DB.saveTags(tags);
    draw();
  }

  function draw() {
    list.replaceChildren(...tags.map((t) => {
      const n = songs.filter((s) => s.tags.includes(t)).length;
      return el("div", { class: "tag-row" },
        el("span", { class: "row-main" }, el("span", { class: "row-title", text: t }), el("span", { class: "hint", text: n + (n === 1 ? " song" : " songs") })),
        el("button", { class: "pill", text: "Rename", onclick: () => rename(t) }),
        el("button", { class: "pill danger-pill", text: "Delete", onclick: () => remove(t) }));
    }));
    if (!tags.length) list.append(el("p", { class: "empty", text: "No tags yet." }));
  }
  draw();

  render(
    el("header", { class: "page song-head" },
      el("div", { class: "topbar" }, el("div", { class: "top-left" }, el("a", { href: "#/", class: "back" }, icon("back"), "Songs"), homeBtn())),
      el("h1", { class: "page-title", text: "Tags" })),
    el("main", { class: "page settings" },
      list,
      el("button", { class: "btn-outline wide", text: "+ Add tag", onclick: add }))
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
  if (!song) return notFound("This song isn't in the songbook.");
  const capo = Number(song.capo) || 0;

  const steps = () => 0; // the key is changed in Edit now (it moves the chords there)
  const noCapo = () => capo && state.noCapo[song.id];
  const keyBox = el("div", { class: "key-value" });
  const capoBadge = el("span", { class: "capo-badge" });
  const capoLine = el("span", { class: "capo-line" });
  const sheet = el("div", { class: "sheet" });

  function drawSheet() {
    const s = steps() + (noCapo() ? capo : 0); // "Show without capo" moves the chords to how they sound
    const shownKey = Chords.transposeKey(song.key, s);
    keyBox.textContent = shownKey || "—";
    if (capo) {
      capoBadge.textContent = noCapo() ? "No capo" : "Capo " + roman(capo);
      const shapes = Chords.transposeKey(song.key, steps());
      const sounds = Chords.transposeKey(song.key, steps() + capo);
      capoLine.textContent = noCapo()
        ? (sounds ? "Chords as they sound · key " + sounds : "Chords as they sound")
        : (shapes ? shapes + " shapes · sounds " + sounds : "Chord shapes for capo " + roman(capo));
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
    if (!song.body || !song.body.trim()) sheet.append(el("p", { class: "empty", text: "No lyrics yet. Tap Edit to add them." }));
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

  // Saving small changes made on this page (speed, repeat, voice notes).
  async function saveSong() {
    await DB.save("songs", song);
    micCount.textContent = song.clips.length;
  }
  let saveTimer = null;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveSong, 1200); }
  onLeave(() => { if (saveTimer) { clearTimeout(saveTimer); saveSong(); } });

  // Voice notes
  const voice = el("section", { class: "voice", id: "voice" });
  const micCount = el("span", { text: song.clips.length });
  function drawVoice() {
    voice.replaceChildren(
      el("div", { class: "voice-head" },
        el("p", { class: "label", text: "Voice notes" }),
        el("span", { class: "hint", text: "up to 2 min each" })),
      ...song.clips.map((c) => clipRow(c, {
        onRename: async (name) => { c.name = name; await saveSong(); drawVoice(); },
        onDelete: async () => { song.clips = song.clips.filter((x) => x !== c); await saveSong(); drawVoice(); }
      })),
      recorderPanel(song.clips.length, async (clip) => { song.clips.push(clip); await saveSong(); drawVoice(); }),
      audioFileButton(async (clip) => { song.clips.push(clip); await saveSong(); drawVoice(); })
    );
  }

  // Metronome (when the song has a BPM)
  const metroBtn = song.bpm ? el("button", { class: "pill", "aria-label": "Metronome", onclick: () => {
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
    el("button", { class: "round small-round", "aria-label": "Slower", text: "−", onclick: () => setSpeed(-5) }),
    speedText,
    el("button", { class: "round small-round", "aria-label": "Faster", text: "+", onclick: () => setSpeed(5) }));
  const repeatBtn = el("button", { class: "round small-round repeat-btn", "aria-label": "Repeat", "aria-pressed": String(!!song.repeat), disabled: noLyrics, onclick: () => {
    song.repeat = !song.repeat;
    drawScrollBtn();
    saveSoon();
  } }, icon("repeat", 18));
  const topBtn = el("button", { class: "round small-round top-btn" + (perform ? " above-perform" : ""), "aria-label": "Back to top", hidden: true, onclick: () => window.scrollTo({ top: 0, behavior: "smooth" }) }, icon("up", 20));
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
    scrollBtn.replaceChildren(icon(scrolling ? "pause" : "play", 18), scrolling ? "Stop" : "Auto-scroll");
    speedBox.hidden = !scrolling;
    speedText.textContent = "Speed " + speed / 5;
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
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      // The lyrics have scrolled past the top third of the screen.
      const lyricsDone = sheet.getBoundingClientRect().bottom < window.innerHeight * 0.3;
      if (song.repeat && (lyricsDone || atBottom)) {
        window.scrollTo(0, 0);
        pauseUntil = t + 1500; // a short rest at the top
        carry = 0;
      } else if (atBottom) { toggleScroll(); return; }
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
  const backText = perform ? perform.set.name || "Set" : "Songs";

  const linkChips = song.links.filter((l) => l.url).map((l) => {
    const name = linkName(l);
    const site = siteName(l.url);
    const dot = site === "Spotify" ? "dot-spotify" : site === "YouTube" ? "dot-youtube" : null;
    return el("a", { class: "link-chip", href: l.url, target: "_blank", rel: "noopener" }, dot ? el("span", { class: "dot " + dot }) : null, name);
  });

  const meta = [song.sharedBy ? "Shared by " + song.sharedBy : null, song.dateAdded ? "Added " + formatDate(song.dateAdded) : null].filter(Boolean).join(" · ");

  const capoSwitch = capo ? toggle("Show without capo", !!state.noCapo[song.id], (on) => { state.noCapo[song.id] = on; drawSheet(); }) : null;

  const nodes = [
    el("header", { class: "page song-head" },
      el("div", { class: "topbar" },
        el("div", { class: "top-left" }, el("a", { href: backHref, class: "back" }, icon("back"), backText), homeBtn()),
        perform ? el("span", { class: "hint", text: perform.n + " / " + perform.total }) : null,
        el("a", { href: "#/song/" + encodeURIComponent(song.id) + "/edit", class: "edit-link", text: "Edit" })
      ),
      el("div", { class: "title-row" },
        el("h1", { class: "song-title", text: song.title }),
        capo ? capoBadge : null),
      song.artist ? el("p", { class: "song-artist", text: song.artist }) : null,
      meta ? el("p", { class: "song-meta", text: meta }) : null,
      linkChips.length ? el("div", { class: "link-row" }, linkChips) : null,
      el("div", { class: "controls" },
        el("div", { class: "key-box" }, el("span", { class: "label", text: "Key" }), keyBox),
        el("div", { class: "button-row" },
          el("a", { href: "#voice", class: "pill", "aria-label": "Voice notes", onclick: (e) => { e.preventDefault(); voice.scrollIntoView({ behavior: "smooth" }); } }, icon("mic", 18), micCount),
          metroBtn,
          el("button", { class: "pill", text: "Aa", "aria-label": "Text size", onclick: () => { sizeRow.hidden = !sizeRow.hidden; } })
        )
      ),
      capo ? el("div", { class: "capo-row" }, capoLine, capoSwitch) : null,
      sizeRow
    ),
    el("main", { class: "page song-body" + (perform ? " performing" : "") },
      sheet,
      perform && perform.breakAfter ? el("div", { class: "break-line" }, el("span"), "Set break", el("span")) : null,
      voice,
      song.notes ? el("section", { class: "notes" }, el("p", { class: "label", text: "Notes" }), el("p", { class: "notes-text", text: song.notes })) : null),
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

// One voice note row: play, name, length · date · size, ⋯ menu.
function clipRow(clip, { onRename, onDelete }) {
  const playBtn = el("button", { class: "play", "aria-label": "Play " + clip.name });
  const setIcon = (playing) => playBtn.replaceChildren(icon(playing ? "pause" : "play", 16));
  setIcon(false);
  playBtn.addEventListener("click", () => {
    if (!clip.audio) { alert("This voice note hasn't arrived on this device yet. Open the app with internet and it will download."); return; }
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

  const info = [formatTime(clip.durationSec), formatShortDate(clip.date), clip.audio ? formatBytes(clip.audio.size) : "not downloaded yet"].join(" · ");
  return el("div", { class: "clip" },
    el("div", { class: "clip-row" },
      playBtn,
      el("span", { class: "clip-text" },
        el("span", { class: "clip-name", text: clip.name }),
        el("span", { class: "hint", text: info })),
      el("button", { class: "more", "aria-label": "Clip options", text: "⋯", onclick: () => { menu.hidden = !menu.hidden; } })
    ),
    menu
  );
}

// "Record new clip" button that turns into the recording panel.
// onSaved receives the new clip object.
function recorderPanel(existingCount, onSaved) {
  const box = el("div");
  const max = Recorder.CLIP_SECONDS;
  function idle() {
    box.replaceChildren(el("button", { type: "button", class: "record-btn", onclick: begin },
      el("span", { class: "rec-dot" }), "Record new clip · max 2 min"));
  }
  async function begin() {
    if (Recorder.isRecording()) return;
    stopAudio();
    const time = el("span", { text: "0:00" });
    const bar = el("div", { class: "rec-fill" });
    box.replaceChildren(el("div", { class: "rec-panel" },
      el("div", { class: "rec-top" },
        el("span", { class: "rec-label" }, el("span", { class: "rec-dot rec-dot-sm" }), "Recording…"),
        el("span", {}, time, el("span", { class: "hint", text: " / " + formatTime(max) }))),
      el("div", { class: "rec-bar" }, bar),
      el("button", { type: "button", class: "btn-record", text: "Stop & save", onclick: () => Recorder.stop() })
    ));
    try {
      await Recorder.start(max,
        (s) => { time.textContent = formatTime(Math.floor(s)); bar.style.width = (s / max) * 100 + "%"; },
        (blob, seconds) => {
          const name = (prompt("Name this clip", "Clip " + (existingCount + 1)) || "").trim() || "Clip " + (existingCount + 1);
          onSaved({ id: DB.newId(), name, durationSec: seconds, date: new Date().toISOString(), audio: blob, ext: "wav" });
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

// "Add audio file" button: adds a file (Voice Memos .m4a, .mp3, .wav) as it is.
function audioFileButton(onSaved) {
  const input = el("input", { type: "file", accept: "audio/*,.m4a,.mp3,.wav,.aac", hidden: true });
  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    if (file.size > 60 * 1024 * 1024 && !confirm(`This file is ${formatBytes(file.size)}. Add it anyway?`)) return;
    const ext = ((file.name.match(/\.([a-z0-9]+)$/i) || [])[1] || "").toLowerCase();
    const types = { m4a: "audio/mp4", mp3: "audio/mpeg", wav: "audio/wav", aac: "audio/aac" };
    const audio = new Blob([file], { type: file.type || types[ext] || "audio/mp4" });
    const durationSec = await audioDuration(audio);
    onSaved({ id: DB.newId(), name: file.name.replace(/\.[^.]+$/, ""), durationSec, date: new Date().toISOString(), audio, ext: ext || "m4a" });
  });
  return el("div", {},
    el("button", { type: "button", class: "file-btn", onclick: () => input.click() }, icon("file", 18), "Add audio file (Voice Memos, mp3)"),
    el("p", { class: "hint file-tip", text: "From Voice Memos: open the recording, tap ⋯ → Share → Save to Files. Then tap “Add audio file” and pick it." }),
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
  if (id && !existing) return notFound("This song isn't in the songbook.");
  const tags = await DB.getTags();
  const draft = existing
    ? Object.assign({}, existing, { tags: existing.tags.slice(), links: existing.links.map((l) => Object.assign({}, l)), clips: existing.clips.slice() })
    : DB.upgradeSong({ id: DB.newId(), title: "", artist: "", key: "", tags: state.tagFilter !== "All" ? [state.tagFilter] : [], links: [], body: "", clips: [], dateAdded: todayIso() });

  const field = (label, value, props = {}) => el("input", Object.assign({ class: "field", value: value || "", "aria-label": label }, props));
  const title = field("Title", draft.title, { autocomplete: "off", autocapitalize: "words" });
  const artist = field("Artist", draft.artist, { autocomplete: "off", autocapitalize: "words" });
  const key = field("Key", draft.key, { autocomplete: "off", autocapitalize: "words", autocorrect: "off", spellcheck: "false", placeholder: "G" });
  const sharedBy = field("Shared or gifted by", draft.sharedBy, { autocomplete: "off", autocapitalize: "words", placeholder: "Who shared it" });
  const dateAdded = field("Date added", draft.dateAdded, { type: "date" });
  const bpm = field("BPM", draft.bpm, { type: "number", inputmode: "numeric", min: "20", max: "300", placeholder: "—" });
  const chordSet = field("Chords in this song", draft.chordSet, { class: "field chord-set", autocomplete: "off", autocorrect: "off", autocapitalize: "words", spellcheck: "false", placeholder: "Am C G F" });
  const body = el("textarea", { class: "field lyrics", "aria-label": "Lyrics and chords", spellcheck: "false", autocapitalize: "sentences" });
  body.value = draft.body || "";
  const notes = el("textarea", { class: "field notes-field", "aria-label": "Notes", placeholder: "Anything to remember about this song" });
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
      keyNote.textContent = "All chords moved " + (steps > 0 ? "up " : "down ") + Math.abs(steps) + " half step" + (Math.abs(steps) === 1 ? "" : "s") + " (" + lastKey + " → " + now + "). Tap Save to keep it.";
      keyNote.hidden = false;
    }
    lastKey = now;
  }
  key.addEventListener("change", applyKey);

  // Capo: "None" button, or I to XII from the list.
  const capoNone = el("button", { type: "button", class: "chip", text: "None", "aria-label": "No capo", onclick: () => { draft.capo = 0; drawCapo(); } });
  const capoSelect = el("select", { class: "capo-select", "aria-label": "Capo fret", onchange: () => { draft.capo = Number(capoSelect.value) || 0; drawCapo(); } },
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

  // Links: one box and an "Add link" button. Added links show above it.
  draft.links = draft.links.filter((l) => (l.url || "").trim());
  const linkList = el("div", { class: "link-list" });
  const linkInput = field("Link", "", { type: "url", placeholder: "Paste a link (YouTube, Spotify, chords…)", autocapitalize: "off", autocorrect: "off" });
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
      el("button", { type: "button", class: "remove", "aria-label": "Remove link", onclick: () => { draft.links.splice(i, 1); drawLinks(); } }, icon("close", 18)))));
  }
  drawLinks();
  const linksBox = el("div", { class: "links-edit" }, linkList,
    el("div", { class: "link-add" }, linkInput, el("button", { type: "button", class: "btn-outline small", text: "Add link", onclick: addLink })));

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
      recorderPanel(draft.clips.length, (clip) => { draft.clips.push(clip); drawClips(); }),
      audioFileButton((clip) => { draft.clips.push(clip); drawClips(); })
    );
  }
  drawClips();

  chordBar(body, () => Chords.splitList(chordSet.value));

  const backHref = existing ? "#/song/" + encodeURIComponent(id) : "#/";

  async function save() {
    applyKey();
    draft.title = DB.titleCase(title.value.trim());
    if (!draft.title) { alert("Please give the song a title."); title.focus(); return; }
    if (Recorder.isRecording()) { alert("Please stop the recording first."); return; }
    if (linkInput.value.trim()) addLink(); // a link pasted but not added yet
    draft.artist = DB.titleCase(artist.value.trim());
    draft.key = DB.fixKey(key.value);
    draft.sharedBy = sharedBy.value.trim();
    draft.dateAdded = dateAdded.value || todayIso();
    draft.bpm = bpm.value ? String(Math.round(Number(bpm.value))) : "";
    draft.chordSet = Chords.splitList(chordSet.value).join(" ");
    draft.notes = notes.value.replace(/\s+$/, "");
    draft.links = draft.links.map((l) => ({ url: fixUrl(l.url), label: (l.label || "").trim() })).filter((l) => l.url);
    draft.body = Chords.toBrackets(body.value).replace(/\s+$/, "");
    await DB.save("songs", draft);
    location.hash = "#/song/" + encodeURIComponent(draft.id);
  }

  async function del() {
    if (!confirm(`Delete "${existing.title}" and its voice notes? This can't be undone.`)) return;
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
      el("div", { class: "top-left" }, el("a", { href: backHref, class: "cancel", text: "Cancel" }), homeBtn()),
      el("h1", { text: existing ? "Edit song" : "Add song" }),
      el("button", { class: "btn-gold small", text: "Save", onclick: save })
    ),
    el("main", { class: "page edit-body" },
      labelled("Title", title),
      el("div", { class: "two-col" }, labelled("Artist", artist), el("div", { class: "key-col" }, labelled("Key", key))),
      keyNote,
      el("div", { class: "two-col capo-bpm" }, labelled("Capo", capoBox), el("div", { class: "bpm-col" }, labelled("BPM", bpm))),
      labelled("Tags", tagBox),
      el("div", { class: "two-col" }, labelled("Shared / gifted by", sharedBy), el("div", { class: "date-col" }, labelled("Date added", dateAdded))),
      labelled("Links", linksBox),
      labelled("Chords in this song", chordSet,
        el("p", { class: "hint", text: "Type the chords once, like Am C G F. While you write the lyrics they show as buttons on top of the keyboard: tap one to put it in." })),
      labelled("Lyrics & chords", body,
        el("p", { class: "hint", html: "Put chords in [brackets] before the word, like <b>[G]Amazing [G7]grace</b>, or paste chords on the line above the words. Section names go on their own line, like <b>[Chorus]</b>. Changing the Key moves all the chords." })),
      labelled("Voice notes", clipsBox),
      labelled("Notes", notes),
      el("button", { class: "btn-gold wide", text: "Save", onclick: save }),
      existing ? el("button", { class: "btn-danger wide", text: "Delete song", onclick: del }) : null
    )
  );
  if (!existing) title.focus();
  if (state.focusTitle) { state.focusTitle = false; title.focus(); title.select(); }
}

// The row of chord buttons on top of the keyboard while typing lyrics.
// "[ ]" puts in brackets with the cursor inside; a chord button puts in [Am].
function chordBar(textarea, getChords) {
  const bar = el("div", { class: "chord-bar", hidden: true, role: "toolbar", "aria-label": "Chords" });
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
      chords.length ? null : el("span", { class: "hint", text: "Add chords in “Chords in this song”" }));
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
      el("div", { class: "head-btns" }, homeBtn(), el("a", { href: "#/newset", class: "btn-gold small", text: "+ New set" }))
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
  const save = () => DB.save("sets", set);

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
            el("span", { class: "row-sub" }, s.key ? el("span", { text: "Key " + s.key }) : null, s.capo ? el("span", { text: "Capo " + roman(s.capo) }) : null, tagPills(s.tags))),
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
    await DB.save("sets", copy);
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
        el("div", { class: "top-left" }, el("a", { href: "#/sets", class: "back" }, icon("back"), "Set lists"), homeBtn()),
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
    await DB.save("sets", set);
    location.hash = "#/set/" + encodeURIComponent(set.id);
  }
  async function del() {
    if (!confirm(`Delete the set "${set.name}"? The songs stay in the songbook.`)) return;
    await DB.remove("sets", set.id);
    location.hash = "#/sets";
  }
  const labelled = (text, input) => el("div", { class: "group" }, el("span", { class: "label", text }), input);

  render(
    el("header", { class: "edit-head" },
      el("div", { class: "top-left" }, el("a", { href: existing ? "#/set/" + encodeURIComponent(set.id) : "#/sets", class: "cancel", text: "Cancel" }), homeBtn()),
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
