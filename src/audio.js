// Synthesized sound: rifle shot with echo, bullet whiz, impacts, screams, ambience.
import { SAMPLES } from './samples.js';

let ac = null, master = null, rev = null, nb = null;
const buffers = {};
let amb = null, ambTimer = null;

function impulse(dur, decay) {
  const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
  }
  return b;
}

// Decode the recorded sounds (base64 mp3) once the audio context exists.
async function loadSamples() {
  for (const [k, b64] of Object.entries(SAMPLES)) {
    try {
      const bin = atob(b64), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      buffers[k] = await ac.decodeAudioData(u.buffer);
    } catch (e) { /* fall back to the synthesized sound */ }
  }
}

// Play a recorded sample. lp = low-pass cutoff (suppressed sound), fade = cut the tail after N seconds.
function play(name, { gain = 1, rate = 1, lp = 0, wet = 0.1, fade = 0 } = {}) {
  const b = buffers[name];
  if (!ac || !b) return false;
  const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
  let node = s;
  if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; node.connect(f); node = f; }
  const g = ac.createGain(), t = ac.currentTime;
  g.gain.setValueAtTime(gain * (lp ? 0.55 : 1), t);
  if (fade) { g.gain.setValueAtTime(gain * (lp ? 0.55 : 1), t + fade * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + fade); }
  node.connect(g); route(g, wet);
  s.start(t);
  return true;
}

export function initAudio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.9;
      const comp = ac.createDynamicsCompressor();
      master.connect(comp); comp.connect(ac.destination);
      rev = ac.createConvolver(); rev.buffer = impulse(2.6, 2.4);
      const rg = ac.createGain(); rg.gain.value = 0.55;
      rev.connect(rg); rg.connect(master);
      nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      loadSamples();
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { ac = null; }
}

function route(n, wet) {
  n.connect(master);
  if (wet > 0) { const g = ac.createGain(); g.gain.value = wet; n.connect(g); g.connect(rev); }
}

// filtered noise burst
function nz({ d = 0.2, type = 'lowpass', f = 800, f2 = 0, q = 0.7, g = 0.5, at = 0, wet = 0.2, att = 0.002 }) {
  if (!ac) return;
  const s = ac.createBufferSource(); s.buffer = nb; s.loop = true;
  const flt = ac.createBiquadFilter(); flt.type = type; flt.Q.value = q;
  const t = ac.currentTime + at;
  flt.frequency.setValueAtTime(f, t);
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + d);
  const gn = ac.createGain();
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(g, t + att);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(flt); flt.connect(gn); route(gn, wet);
  s.start(t, Math.random()); s.stop(t + d + 0.05);
}

// oscillator tone with pitch glide
function tn({ f = 100, f2 = 40, d = 0.3, g = 0.5, type = 'sine', at = 0, wet = 0.1 }) {
  if (!ac) return;
  const o = ac.createOscillator(); o.type = type;
  const t = ac.currentTime + at;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + d);
  const gn = ac.createGain();
  gn.gain.setValueAtTime(g, t);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(gn); route(gn, wet);
  o.start(t); o.stop(t + d + 0.03);
}

function voice(base, len, gain, bright) {
  if (!ac) return;
  const t = ac.currentTime;
  const o = ac.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(base * 0.8, t);
  o.frequency.linearRampToValueAtTime(base * 1.45, t + 0.12);
  o.frequency.linearRampToValueAtTime(base * 1.05, t + len);
  const lfo = ac.createOscillator(); lfo.frequency.value = 6 + Math.random() * 2;
  const lg = ac.createGain(); lg.gain.value = base * 0.04; lfo.connect(lg); lg.connect(o.frequency);
  const env = ac.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(gain, t + 0.05);
  env.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const [fr, q, gg] of [[bright ? 900 : 600, 4, 1], [bright ? 1900 : 1200, 5, 0.6]]) {
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = gg;
    o.connect(f); f.connect(g); g.connect(env);
  }
  route(env, 0.35);
  o.start(t); lfo.start(t); o.stop(t + len + 0.05); lfo.stop(t + len + 0.05);
}

export const sfx = {
  // A shot is two sounds: the muzzle blast ("boom") and the bullet's supersonic crack ("crack").
  // variants: bolt (.308), heavy (.50 cal), svd (semi-auto), sub (built-in suppressor)
  shot(variant = 'bolt', muffled = false) {
    if (!ac) return;
    const m = muffled ? 0.35 : 1;
    if (buffers.shot && variant !== 'sub') {
      const lp = muffled ? 900 : 0;
      if (variant === 'heavy') {               // same recording pitched down, plus a synthesized sub rumble
        play('shot', { gain: 1.05, rate: 0.8, lp: muffled ? 700 : 0, wet: 0.25 });
        tn({ f: 80, f2: 24, d: 0.9, g: 0.7 * (muffled ? 0.6 : 1), wet: 0.5 });
        nz({ d: 1.6, f: 160, f2: 50, g: 0.35 * m, wet: 1 });
      } else if (variant === 'svd') play('shot', { gain: 0.95, rate: 1.18, lp, wet: 0.1, fade: 1.3 });
      else play('shot', { gain: 1, rate: 1, lp, wet: 0.12 });
      return;
    }
    if (variant === 'sub') {
      nz({ d: 0.25, f: 700, f2: 200, g: 0.5, wet: 0.2 });
      tn({ f: 100, f2: 50, d: 0.26, g: 0.6, wet: 0.15 });
      nz({ d: 0.03, type: 'bandpass', f: 1800, q: 4, g: 0.3, at: 0.02, wet: 0.05 });   // action clack
      nz({ d: 0.5, f: 400, f2: 120, g: 0.12, at: 0.28, wet: 0.8 });
    } else if (variant === 'heavy') {
      nz({ d: 0.09, type: 'highpass', f: 1000, g: 1.0 * m, wet: 0.6 });
      nz({ d: 0.9, f: 1100 * (muffled ? 0.5 : 1), f2: 70, g: 1.25 * (muffled ? 0.6 : 1), wet: 0.8 });
      tn({ f: 90, f2: 22, d: 0.9, g: 1.2 * (muffled ? 0.6 : 1), wet: 0.5 });
      nz({ d: 1.6, f: 160, f2: 50, g: 0.5 * m, at: 0.02, wet: 1 });                      // ground-shaking rumble
      nz({ d: 1.2, f: 450, f2: 90, g: 0.45 * m, at: 0.4, wet: 1 });
      nz({ d: 1.6, f: 320, f2: 70, g: 0.3 * m, at: 0.9, wet: 1 });
      nz({ d: 2.0, f: 220, f2: 60, g: 0.18 * m, at: 1.5, wet: 1 });
    } else if (variant === 'svd') {
      nz({ d: 0.05, type: 'highpass', f: 2200, g: 1.0 * m, wet: 0.4 });
      nz({ d: 0.3, f: 2200 * (muffled ? 0.5 : 1), f2: 400, g: 0.8 * (muffled ? 0.6 : 1), wet: 0.5 });
      tn({ f: 200, f2: 70, d: 0.25, g: 0.65, wet: 0.2 });
      nz({ d: 0.6, f: 600, f2: 150, g: 0.22 * m, at: 0.22, wet: 1 });
      nz({ d: 0.04, type: 'bandpass', f: 2800, q: 6, g: 0.18, at: 0.12, wet: 0.1 });   // ejected case
    } else { // bolt (.308)
      nz({ d: 0.07, type: 'highpass', f: 1400, g: 1.0 * m, wet: 0.5 });
      nz({ d: 0.55, f: 1400 * (muffled ? 0.5 : 1), f2: 120, g: 1.0 * (muffled ? 0.6 : 1), wet: 0.7 });
      tn({ f: 120, f2: 32, d: 0.55, g: 1.0 * (muffled ? 0.6 : 1), wet: 0.4 });
      nz({ d: 0.9, f: 500, f2: 120, g: 0.35 * m, at: 0.32, wet: 1 });               // echo off the buildings
      nz({ d: 1.3, f: 350, f2: 90, g: 0.2 * m, at: 0.75, wet: 1 });                 // echo off the mountains
    }
  },
  bolt(variant = 'bolt') {
    if (variant === 'svd') { nz({ d: 0.04, type: 'bandpass', f: 2200, q: 6, g: 0.18, at: 0.15, wet: 0.05 }); return; }
    const lo = variant === 'heavy' ? 0.7 : 1, sf = variant === 'sub' ? 0.5 : 1;
    nz({ d: 0.05, type: 'bandpass', f: 2600 * lo, q: 6, g: 0.25 * sf, at: 0.45, wet: 0.1 });
    nz({ d: 0.06, type: 'bandpass', f: 1500 * lo, q: 6, g: 0.28 * sf, at: 0.62, wet: 0.1 });
    nz({ d: 0.05, type: 'bandpass', f: 3000 * lo, q: 8, g: 0.2 * sf, at: 0.78, wet: 0.1 });
    if (variant === 'heavy') tn({ f: 160, f2: 90, d: 0.08, g: 0.3, at: 0.62, type: 'square', wet: 0.1 });
  },
  reload(seconds = 2.4) {
    const b = buffers.reload;
    if (b) { play('reload', { gain: 1, rate: Math.max(0.85, Math.min(1.5, b.duration / Math.max(0.6, seconds - 0.1))), wet: 0.05 }); return; }
    for (const [t, f] of [[0, 1800], [0.5, 2400], [1.1, 1500], [1.7, 2800]]) nz({ d: 0.05, type: 'bandpass', f, q: 7, g: 0.22, at: t, wet: 0.05 });
  },
  whiz(dur) { nz({ d: Math.max(0.15, dur), type: 'bandpass', f: 4200, f2: 700, q: 3, g: 0.12, wet: 0.2, att: 0.03 }); },
  impact(kind) {
    if (!ac) return;
    if (kind === 'flesh') { nz({ d: 0.14, f: 600, g: 0.8, wet: 0.1 }); tn({ f: 150, f2: 55, d: 0.14, g: 0.7 }); }
    else if (kind === 'head') {
      nz({ d: 0.06, type: 'highpass', f: 900, g: 0.7, wet: 0.2 });
      nz({ d: 0.22, f: 800, f2: 200, g: 0.9, wet: 0.2 }); tn({ f: 180, f2: 50, d: 0.2, g: 0.8 });
    } else if (kind === 'armor') { tn({ f: 500, f2: 200, d: 0.12, g: 0.5, type: 'triangle' }); nz({ d: 0.1, f: 1800, g: 0.5 }); }
    else if (kind === 'cover') { tn({ f: 2300, f2: 1500, d: 0.3, g: 0.22, type: 'sine', wet: 0.4 }); nz({ d: 0.06, type: 'highpass', f: 3000, g: 0.4 }); }
    else { nz({ d: 0.12, f: 1300, g: 0.4, wet: 0.1 }); } // dirt / ground
  },
  scream(female, len = 0.9) { voice(female ? 640 : 340, len, 0.32, true); },
  groan(female) { voice(female ? 260 : 150, 0.7, 0.18, false); },
  thud() { nz({ d: 0.16, f: 260, g: 0.7, wet: 0.1 }); tn({ f: 80, f2: 38, d: 0.2, g: 0.6 }); },
  empty() { nz({ d: 0.04, type: 'bandpass', f: 1200, q: 5, g: 0.2 }); },
  alarm() { tn({ f: 900, f2: 700, d: 0.25, g: 0.1, type: 'sawtooth' }); },
  zoom() { nz({ d: 0.03, type: 'bandpass', f: 3000, q: 6, g: 0.06 }); },
  hit() {},
  ambient(on, wind = 0) {
    if (!ac) return;
    if (!on) {
      if (amb) { try { amb.src.stop(); } catch (e) { /* ignore */ } amb = null; }
      clearTimeout(ambTimer); ambTimer = null; return;
    }
    if (amb) return;
    const src = ac.createBufferSource(); src.buffer = nb; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.4;
    const g = ac.createGain(); g.gain.value = 0.03 + Math.abs(wind) * 0.012;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.15;
    const lg = ac.createGain(); lg.gain.value = 0.02; lfo.connect(lg); lg.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(); lfo.start(); amb = { src };
    const tick = () => {
      if (!amb) return;
      const r = Math.random();
      if (r < 0.6) for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) tn({ f: 3200 + Math.random() * 1400, f2: 4200 + Math.random() * 1000, d: 0.07, g: 0.04, at: i * 0.11, wet: 0.3 });
      else if (r < 0.8) { nz({ d: 0.13, type: 'bandpass', f: 700, q: 2, g: 0.07, wet: 0.7 }); tn({ f: 380, f2: 220, d: 0.13, g: 0.05, type: 'sawtooth', wet: 0.7 }); }
      else { tn({ f: 420, f2: 410, d: 0.35, g: 0.025, type: 'square', wet: 0.8 }); }
      ambTimer = setTimeout(tick, 2500 + Math.random() * 6000);
    };
    ambTimer = setTimeout(tick, 1500);
  },
};
