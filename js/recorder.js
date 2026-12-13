// recorder.js — records from the microphone and saves a WAV file.
// iPhones play WAV files reliably from start to end.
// Sound is kept as mono at 16,000 samples a second: clear for voice and guitar,
// and about 2 MB per minute.

const Recorder = (() => {
  const CLIP_SECONDS = 120;     // voice notes on a song
  const CAPTURE_SECONDS = 600;  // quick capture (a whole song)
  const OUT_RATE = 16000;
  let ctx = null;      // the audio engine
  let stream = null;   // the microphone (kept open while the app is open, so it's asked for only once)
  let node = null;     // collects the sound samples
  let timer = null;
  let parts = [];      // pieces of sound collected so far (already made smaller)
  let finish = null;   // called once when recording stops

  function isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));
  }

  // maxSeconds: when to stop on its own.
  // onTick(seconds) runs every quarter second; onDone(blob, seconds) when it stops.
  async function start(maxSeconds, onTick, onDone) {
    if (!isSupported()) throw new Error("Recording isn't available here. Open the app from its https address.");
    // The audio engine is created right away, while the tap is still "fresh" (iPhone needs that).
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    try {
      await getMic();
    } catch (e) {
      ctx.close(); ctx = null;
      throw e;
    }
    stream.getTracks().forEach((t) => { t.enabled = true; });
    await ctx.resume();
    const source = ctx.createMediaStreamSource(stream);
    node = ctx.createScriptProcessor(4096, 1, 1);
    parts = [];
    const step = ctx.sampleRate / OUT_RATE; // e.g. 3 input samples → 1 output sample
    let count = 0;   // output samples so far
    let pos = 0;     // where the next output sample starts, in input samples
    let sum = 0, n = 0;
    node.onaudioprocess = (e) => {
      const input = e.inputBuffer.getChannelData(0);
      const out = new Int16Array(Math.ceil(input.length / step) + 1);
      let k = 0;
      // Average each small group of samples into one (smaller file, no harsh noise).
      for (let i = 0; i < input.length; i++) {
        sum += input[i]; n++;
        pos += 1;
        if (pos >= step) {
          pos -= step;
          const v = Math.max(-1, Math.min(1, sum / n));
          out[k++] = v < 0 ? v * 0x8000 : v * 0x7fff;
          sum = 0; n = 0;
        }
      }
      parts.push(out.slice(0, k));
      count += k;
    };
    source.connect(node);
    node.connect(ctx.destination); // needed so the samples keep coming; it plays nothing

    finish = () => {
      clearInterval(timer);
      node.disconnect(); source.disconnect();
      stream.getTracks().forEach((t) => { t.enabled = false; }); // pause the mic but keep it, so it isn't asked for again
      ctx.close();
      ctx = null; node = null; finish = null;
      const blob = toWav(parts);
      parts = [];
      onDone(blob, Math.max(1, Math.min(maxSeconds, Math.round(count / OUT_RATE))));
    };

    timer = setInterval(() => {
      const s = count / OUT_RATE;
      onTick(Math.min(s, maxSeconds));
      if (s >= maxSeconds) stop();
    }, 250);
  }

  function stop() {
    if (finish) finish();
  }

  // Uses the microphone we already have, or asks for it the first time.
  async function getMic() {
    if (stream && stream.getAudioTracks().some((t) => t.readyState === "live")) return stream;
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    return stream;
  }

  // Let the microphone go when the app is closed or put away
  // (the phone may take it back anyway). It is asked for again next time.
  function release() {
    if (finish) return; // still recording
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  window.addEventListener("pagehide", release);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") release(); })

  function isRecording() {
    return !!finish;
  }

  // Puts the pieces together into a mono 16-bit WAV file.
  function toWav(pieces) {
    const n = pieces.reduce((t, p) => t + p.length, 0);
    const head = new DataView(new ArrayBuffer(44));
    const text = (at, s) => { for (let i = 0; i < s.length; i++) head.setUint8(at + i, s.charCodeAt(i)); };
    text(0, "RIFF"); head.setUint32(4, 36 + n * 2, true); text(8, "WAVE");
    text(12, "fmt "); head.setUint32(16, 16, true); head.setUint16(20, 1, true); head.setUint16(22, 1, true);
    head.setUint32(24, OUT_RATE, true); head.setUint32(28, OUT_RATE * 2, true);
    head.setUint16(32, 2, true); head.setUint16(34, 16, true);
    text(36, "data"); head.setUint32(40, n * 2, true);
    return new Blob([head, ...pieces], { type: "audio/wav" });
  }

  return { start, stop, isRecording, isSupported, CLIP_SECONDS, CAPTURE_SECONDS };
})();
