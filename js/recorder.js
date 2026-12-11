// recorder.js — records a voice clip with the microphone, up to 60 seconds.
// It saves the clip as a WAV file. iPhones play WAV files reliably from start to end
// (the iPhone's own recorder format could stop playing after a few seconds).

const Recorder = (() => {
  const MAX_SECONDS = 60;
  let ctx = null;      // the audio engine
  let stream = null;   // the microphone
  let node = null;     // collects the sound samples
  let timer = null;
  let parts = [];      // pieces of sound collected so far
  let finish = null;   // called once when recording stops

  function isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));
  }

  // onTick(seconds) runs every quarter second; onDone(blob, seconds) when it stops.
  async function start(onTick, onDone) {
    if (!isSupported()) throw new Error("Recording isn't available here. Open the app from its https address.");
    // The audio engine is created right away, while the tap is still "fresh" (iPhone needs that).
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      ctx.close(); ctx = null;
      throw e;
    }
    await ctx.resume();
    const source = ctx.createMediaStreamSource(stream);
    node = ctx.createScriptProcessor(4096, 1, 1);
    parts = [];
    let count = 0;
    node.onaudioprocess = (e) => {
      parts.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      count += e.inputBuffer.length;
    };
    source.connect(node);
    node.connect(ctx.destination); // needed so the samples keep coming; it plays nothing

    finish = () => {
      clearInterval(timer);
      node.disconnect(); source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      const rate = ctx.sampleRate;
      ctx.close();
      ctx = null; node = null; stream = null; finish = null;
      const blob = toWav(parts, rate);
      parts = [];
      onDone(blob, Math.max(1, Math.min(MAX_SECONDS, Math.round(count / rate))));
    };

    timer = setInterval(() => {
      const s = count / ctx.sampleRate;
      onTick(Math.min(s, MAX_SECONDS));
      if (s >= MAX_SECONDS) stop();
    }, 250);
  }

  function stop() {
    if (finish) finish();
  }

  function isRecording() {
    return !!finish;
  }

  // Turns the collected samples into a mono 16-bit WAV file, at half the
  // phone's rate (22–24 kHz) — clear for voice, and half the size.
  function toWav(pieces, rate) {
    const all = new Float32Array(pieces.reduce((n, p) => n + p.length, 0));
    let at = 0;
    pieces.forEach((p) => { all.set(p, at); at += p.length; });
    const outRate = Math.round(rate / 2);
    const n = Math.floor(all.length / 2);
    const view = new DataView(new ArrayBuffer(44 + n * 2));
    const text = (pos, s) => { for (let i = 0; i < s.length; i++) view.setUint8(pos + i, s.charCodeAt(i)); };
    text(0, "RIFF"); view.setUint32(4, 36 + n * 2, true); text(8, "WAVE");
    text(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, outRate, true); view.setUint32(28, outRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    text(36, "data"); view.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const v = Math.max(-1, Math.min(1, (all[2 * i] + all[2 * i + 1]) / 2));
      view.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    }
    return new Blob([view], { type: "audio/wav" });
  }

  return { start, stop, isRecording, isSupported, MAX_SECONDS };
})();
