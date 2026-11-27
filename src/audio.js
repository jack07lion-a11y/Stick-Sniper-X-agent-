// Tiny synthesized sound effects (no asset files needed).
let ac = null;

export function initAudio() {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { ac = null; }
}

function noise(dur, fc, gain, delay = 0) {
  if (!ac) return;
  const n = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fc;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(ac.destination);
  src.start(ac.currentTime + delay);
}

function tone(f0, f1, dur, gain, type = 'sine', delay = 0) {
  if (!ac) return;
  const o = ac.createOscillator(); o.type = type;
  const t = ac.currentTime + delay;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  shot(suppressed) {
    if (suppressed) { noise(0.18, 2200, 0.25); tone(160, 50, 0.15, 0.4); }
    else { noise(0.6, 1000, 0.9); tone(130, 35, 0.35, 0.8); }
  },
  bolt() { tone(900, 500, 0.05, 0.12, 'square', 0.35); tone(500, 800, 0.05, 0.12, 'square', 0.55); },
  reload() { tone(700, 400, 0.06, 0.12, 'square'); tone(400, 700, 0.06, 0.12, 'square', 0.9); tone(900, 600, 0.05, 0.12, 'square', 1.6); },
  hit() { tone(220, 80, 0.12, 0.35, 'triangle'); },
  empty() { tone(300, 250, 0.04, 0.15, 'square'); },
  alarm() { tone(900, 700, 0.25, 0.1, 'sawtooth'); },
  zoom() { tone(1200, 1500, 0.03, 0.05, 'square'); },
};
