// chords.js — reading, converting and transposing chords.

const Chords = (() => {
  const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const FLAT_KEYS = ["F", "Bb", "Eb", "Ab", "Db", "Gb", "Dm", "Gm", "Cm", "Fm", "Bbm", "Ebm"];

  // A chord like G, Am, F#m7, Bbmaj7, Dsus4, C/E, A7(b9)
  const CHORD_RE = /^[A-H][#b♯♭]?(?:maj|min|m|M|dim|aug|sus|add|no|[0-9]|[+°øΔ#b()\-])*(?:\/[A-H][#b♯♭]?)?$/;

  function isChord(token) {
    return CHORD_RE.test(token.trim());
  }

  function noteIndex(note) {
    note = note.replace("♯", "#").replace("♭", "b");
    if (note === "H") return 11;
    let i = SHARPS.indexOf(note);
    if (i === -1) i = FLATS.indexOf(note);
    return i;
  }

  // Which spelling to use after transposing: flats for flat keys, otherwise sharps.
  function useFlats(key) {
    return FLAT_KEYS.includes((key || "").trim());
  }

  function transposeNote(note, steps, flats) {
    const i = noteIndex(note);
    if (i === -1) return note;
    const j = (i + steps + 120) % 12;
    return (flats ? FLATS : SHARPS)[j];
  }

  function transpose(chord, steps, flats) {
    if (!steps) return chord;
    // Root note, then (optionally) the bass note after a slash.
    return chord.replace(/^([A-H][#b♯♭]?)/, (n) => transposeNote(n, steps, flats))
      .replace(/\/([A-H][#b♯♭]?)/, (m, n) => "/" + transposeNote(n, steps, flats));
  }

  // Transposes a key like "G", "Am", "F#m". Returns "" for an empty key.
  function transposeKey(key, steps) {
    key = (key || "").trim();
    if (!key || !steps) return key;
    const m = key.match(/^([A-H][#b♯♭]?)(.*)$/);
    if (!m) return key;
    const sharp = transposeNote(m[1], steps, false) + m[2];
    const flat = transposeNote(m[1], steps, true) + m[2];
    return useFlats(flat) ? flat : sharp;
  }

  // ----- Chords-on-the-line-above → [bracket] form -----

  // Returns [{chord, col}] when every word on the line is a chord, else null.
  function chordLine(line) {
    if (!line.trim() || line.includes("[")) return null;
    const found = [];
    const re = /\S+/g;
    let m;
    while ((m = re.exec(line))) {
      const token = m[0].replace(/^\|+|\|+$/g, ""); // allow bar lines like | G |
      if (token === "") continue;
      if (!isChord(token)) return null;
      found.push({ chord: token, col: m.index });
    }
    return found.length ? found : null;
  }

  function mergeChordsIntoLine(chords, lyric) {
    let text = lyric;
    const last = chords[chords.length - 1].col;
    if (text.length < last) text = text + " ".repeat(last - text.length);
    for (let i = chords.length - 1; i >= 0; i--) {
      const { chord, col } = chords[i];
      text = text.slice(0, col) + "[" + chord + "]" + text.slice(col);
    }
    return text.replace(/\s+$/, "");
  }

  // Converts any chords-above-words pairs in the text to inline brackets.
  // Everything else is left exactly as typed.
  function toBrackets(body) {
    const lines = body.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const chords = chordLine(lines[i]);
      if (!chords) { out.push(lines[i]); continue; }
      const next = lines[i + 1];
      const nextIsLyric = next !== undefined && next.trim() !== "" && !chordLine(next) && !isSectionLine(next);
      if (nextIsLyric) {
        out.push(mergeChordsIntoLine(chords, next));
        i++;
      } else {
        // A chord-only line (intro, solo): keep it as chords with no words.
        out.push(chords.map((c) => "[" + c.chord + "]").join(" "));
      }
    }
    return out.join("\n");
  }

  // ----- Reading the bracket form for display -----

  // "[Chorus]" alone on a line (and not a chord) is a section label.
  function isSectionLine(line) {
    const m = line.trim().match(/^\[([^\]]+)\]$/);
    return !!m && !isChord(m[1]);
  }

  // Returns a list of blocks:
  //   {type:"section", text}
  //   {type:"line", segs:[{chord, text}], hasChords}
  //   {type:"blank"}
  function parse(body) {
    const blocks = [];
    toBrackets(body || "").split("\n").forEach((raw) => {
      const line = raw.replace(/\s+$/, "");
      if (line.trim() === "") return blocks.push({ type: "blank" });
      if (isSectionLine(line)) {
        return blocks.push({ type: "section", text: line.trim().slice(1, -1).trim() });
      }
      const segs = [];
      const parts = line.split(/\[([^\]]*)\]/); // text, chord, text, chord, ...
      if (parts[0] !== "") segs.push({ chord: "", text: parts[0] });
      for (let i = 1; i < parts.length; i += 2) {
        segs.push({ chord: fixChord(parts[i].trim()), text: parts[i + 1] || "" });
      }
      blocks.push({ type: "line", segs, hasChords: parts.length > 1 });
    });
    // Drop blank lines at the start and end.
    while (blocks.length && blocks[0].type === "blank") blocks.shift();
    while (blocks.length && blocks[blocks.length - 1].type === "blank") blocks.pop();
    return blocks;
  }

  // Lyrics only (no chords, no section labels) for searching.
  function plainText(body) {
    return parse(body).map((b) => (b.type === "line" ? b.segs.map((s) => s.text).join("") : "")).join("\n");
  }

  // ----- Added in version 1.3 -----

  // "am" → "Am", "BB" → "Bb", "c/e" → "C/E": first letter capital, the rest small,
  // and a bass note after "/" capital too.
  function chordCase(text) {
    const lower = (text || "").toLowerCase();
    return lower.replace(/^(\s*)(\p{L})/u, (m, sp, l) => sp + l.toUpperCase())
      .replace(/\/(\p{L})/gu, (m, l) => "/" + l.toUpperCase());
  }

  // "am" → "Am", but only when that makes it a chord. Real chords such as CM7 and
  // section names such as [chorus] stay as typed.
  function fixChord(text) {
    const fixed = chordCase(text);
    return !isChord(text) && isChord(fixed) ? fixed : text;
  }
  function fixBrackets(body) {
    return (body || "").replace(/\[([^\]\n]*)\]/g, (m, inside) => "[" + fixChord(inside) + "]");
  }

  // How many half steps from one key to another, e.g. G → A = 2, Am → Cm = 3.
  // Returns null when they can't be compared (empty, or major vs minor).
  function keySteps(from, to) {
    const a = (from || "").trim().match(/^([A-H][#b♯♭]?)(.*)$/);
    const b = (to || "").trim().match(/^([A-H][#b♯♭]?)(.*)$/);
    if (!a || !b) return null;
    const minor = (rest) => /^m(?!aj)/.test(rest);
    if (minor(a[2]) !== minor(b[2])) return null;
    const i = noteIndex(a[1]), j = noteIndex(b[1]);
    if (i === -1 || j === -1) return null;
    let s = (j - i + 12) % 12;
    if (s > 6) s -= 12;
    return s;
  }

  // Moves every [chord] in the lyrics by some half steps. Section names like [Chorus] stay.
  function transposeBody(body, steps, flats) {
    if (!steps) return body;
    return toBrackets(body || "").replace(/\[([^\]]*)\]/g, (m, inside) => {
      const c = inside.trim();
      return isChord(c) ? "[" + transpose(c, steps, flats === null ? c.includes("b") : flats) + "]" : m;
    });
  }

  // "Am, C G  F" → ["Am", "C", "G", "F"] (tidied up, no repeats)
  function splitList(text) {
    const out = [];
    (text || "").split(/[\s,;|]+/).map((c) => chordCase(c.replace(/[\[\]]/g, ""))).forEach((c) => {
      if (c && !out.includes(c)) out.push(c);
    });
    return out;
  }

  return { isChord, transpose, transposeKey, useFlats, toBrackets, parse, plainText, chordCase, fixBrackets, keySteps, transposeBody, splitList };
})();
