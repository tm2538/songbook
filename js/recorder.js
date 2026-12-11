// recorder.js — records a voice clip with the microphone, up to 60 seconds.

const Recorder = (() => {
  const MAX_SECONDS = 60;
  let media = null;
  let stream = null;
  let timer = null;
  let startedAt = 0;

  function pickType() {
    const types = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return "";
    return types.find((t) => MediaRecorder.isTypeSupported(t)) || "";
  }

  function isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  }

  // onTick(seconds) runs every quarter second; onDone(blob, seconds) when it stops.
  async function start(onTick, onDone) {
    if (!isSupported()) throw new Error("Recording isn't available here. Open the app from its https address.");
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const type = pickType();
    media = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks = [];
    media.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    media.onstop = () => {
      clearInterval(timer);
      const seconds = Math.min(MAX_SECONDS, Math.round((Date.now() - startedAt) / 1000));
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: media.mimeType || type || "audio/mp4" });
      media = null;
      onDone(blob, Math.max(1, seconds));
    };
    startedAt = Date.now();
    media.start();
    timer = setInterval(() => {
      const s = (Date.now() - startedAt) / 1000;
      onTick(Math.min(s, MAX_SECONDS));
      if (s >= MAX_SECONDS) stop();
    }, 250);
  }

  function stop() {
    if (media && media.state !== "inactive") media.stop();
  }

  function isRecording() {
    return !!media;
  }

  return { start, stop, isRecording, isSupported, MAX_SECONDS };
})();
