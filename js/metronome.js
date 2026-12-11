// metronome.js — a simple click at the song's tempo (beats per minute).

const Metronome = (() => {
  let ctx = null;
  let timer = null;
  let nextAt = 0;
  let bpm = 80;

  function click(at) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 1500;
    gain.gain.setValueAtTime(0.6, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.06);
  }

  // Plans the clicks a little ahead, so they stay even.
  function plan() {
    while (nextAt < ctx.currentTime + 0.15) {
      click(nextAt);
      nextAt += 60 / bpm;
    }
  }

  function start(tempo) {
    stop();
    bpm = Math.min(300, Math.max(20, Number(tempo) || 80));
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    nextAt = ctx.currentTime + 0.05;
    plan();
    timer = setInterval(plan, 25);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  const isOn = () => !!timer;

  return { start, stop, isOn };
})();
