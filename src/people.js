// Articulated people: skeleton (forward kinematics), walking, anatomy-based hit zones,
// wounds and death animations. Pose angles are measured from "straight down";
// positive = toward the direction the person faces.
import { LANES, WORLD_W } from './config.js';
import { sfx } from './audio.js';

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, PI = Math.PI;
const SEG = { thigh: 0.235, shin: 0.235, torso: 0.31, neck: 0.05, head: 0.08, upper: 0.165, fore: 0.155 };
const KEYS = ['py', 'tx', 'tt', 'tn', 'th', 'aN1', 'aN2', 'aF1', 'aF2', 'lN1', 'lN2', 'lF1', 'lF2'];
const SKIN = ['#e0b88e', '#cf9f72', '#e8c8a0', '#b9875a', '#d8ac80'];

const pose = o => Object.assign({ tx: 0, tt: 0, tn: 0, th: 0, aN1: 0.08, aN2: 0.2, aF1: -0.04, aF2: 0.2, lN1: 0.04, lN2: 0.06, lF1: -0.04, lF2: 0.06 }, o);
const autoPy = p => Math.max(cos(p.lN1) * SEG.thigh + cos(p.lN1 - p.lN2) * SEG.shin, cos(p.lF1) * SEG.thigh + cos(p.lF1 - p.lF2) * SEG.shin) + 0.035;

/* ------------------------------------------------------------- poses */
function walkPose(ph, k, o = {}) {
  const s = sin(ph), c = cos(ph), A = 0.4 * k;
  const p = pose({
    tt: (o.lean ?? 0.03) + 0.035 * k, tn: -0.02, th: -(0.03 + 0.02 * k),
    aN1: -0.42 * k * s + 0.03, aN2: 0.12 + 0.55 * k * Math.max(0, -s) + 0.12 * (k - 1),
    aF1: 0.42 * k * s + 0.03, aF2: 0.12 + 0.55 * k * Math.max(0, s) + 0.12 * (k - 1),
    lN1: A * s, lN2: 0.1 + 0.66 * k * Math.max(0, c),
    lF1: -A * s, lF2: 0.1 + 0.66 * k * Math.max(0, -c),
  });
  return p;
}

function idlePose(t, o = {}) {
  const b = sin(t * 1.6) * 0.012, sh = sin(t * 0.5);
  const p = pose({
    tt: 0.01 + b + (o.stoop || 0), th: 0.05 * sin(t * 0.7),
    aN1: 0.06 + 0.02 * sin(t * 1.3), aN2: 0.18, aF1: -0.03, aF2: 0.2,
    lN1: 0.05 + 0.03 * sh, lN2: 0.06, lF1: -0.05 - 0.03 * sh, lF2: 0.12 + 0.1 * Math.max(0, sh),
  });
  if (o.phone) { p.aN1 = 1.0; p.aN2 = 1.9; p.th = 0.08; }
  return p;
}

function aimPose(t) {
  return pose({
    tt: 0.09, th: -0.06 + 0.02 * sin(t * 2), aN1: 1.45, aN2: 0.1, aF1: 1.5, aF2: 0.08,
    lN1: 0.28, lN2: 0.18, lF1: -0.22, lF2: 0.2,
  });
}

// lie = -1 supine (on the back), +1 prone (face down). n = amount of writhing.
function lyingPose(lie, k, n, arms) {
  const s = lie, w1 = sin(k * 3.1), w2 = sin(k * 5.3), w3 = sin(k * 4.4);
  const a = arms || (s < 0 ? [1.5, 0.2, 1.55, 0.15] : [1.5, 0.2, 1.4, 0.3]);
  return pose({
    py: 0.06, tt: s * 1.5708 + n * (0.32 * w1 + 0.12 * sin(k * 8.3)), tn: -s * 0.15, th: -s * 0.1 + n * 0.15 * w2,
    aN1: a[0] + n * 0.5 * w3, aN2: a[1], aF1: a[2] + n * 0.5 * sin(k * 3.7), aF2: a[3],
    lN1: (s < 0 ? 1.55 : -1.55) + n * 0.6 * w2, lN2: 0.05 + n * 0.8 * Math.max(0, w2),
    lF1: (s < 0 ? 1.45 : -1.45) + n * 0.5 * sin(k * 4.1), lF2: 0.3 + n * 0.8 * Math.max(0, sin(k * 4.1)),
  });
}

function kneelPose(tt, arms, wob = 0) {
  return pose({
    tt, tn: 0.12, th: 0.1, aN1: arms[0], aN2: arms[1], aF1: arms[2], aF2: arms[3],
    lN1: 0.15 + wob, lN2: 2.55, lF1: 0.0 - wob, lF2: 2.6,
  });
}

/* ------------------------------------------------------------- skeleton */
function fk(q, h, d, ox, oy) {
  const m = l => [ox + d * l[0], oy + l[1]];
  const P = [q.tx * h, -q.py * h];
  const tdx = sin(q.tt), tdy = -cos(q.tt);
  const N = [P[0] + tdx * SEG.torso * h, P[1] + tdy * SEG.torso * h];
  const S = [P[0] + tdx * (SEG.torso - 0.05) * h, P[1] + tdy * (SEG.torso - 0.05) * h];
  const a = q.tt + q.tn;
  const Nt = [N[0] + sin(a) * SEG.neck * h, N[1] - cos(a) * SEG.neck * h];
  const b = a + q.th;
  const H = [Nt[0] + sin(b) * SEG.head * h, Nt[1] - cos(b) * SEG.head * h];
  const arm = (a1, a2) => {
    const E = [S[0] + sin(a1) * SEG.upper * h, S[1] + cos(a1) * SEG.upper * h];
    return [E, [E[0] + sin(a1 + a2) * SEG.fore * h, E[1] + cos(a1 + a2) * SEG.fore * h]];
  };
  const leg = (b1, b2) => {
    const K = [P[0] + sin(b1) * SEG.thigh * h, P[1] + cos(b1) * SEG.thigh * h];
    const f = b1 - b2;
    const A = [K[0] + sin(f) * SEG.shin * h, K[1] + cos(f) * SEG.shin * h];
    return [K, A, [A[0] + cos(f) * 0.11 * h, A[1] - sin(f) * 0.11 * h]];
  };
  const [EN, WN] = arm(q.aN1, q.aN2), [EF, WF] = arm(q.aF1, q.aF2);
  const [KN, AN, TN] = leg(q.lN1, q.lN2), [KF, AF, TF] = leg(q.lF1, q.lF2);
  // keep everything above the ground
  let low = -1e9;
  for (const [pt, r] of [[AN, 0.025], [TN, 0.025], [AF, 0.025], [TF, 0.025], [KN, 0.045], [KF, 0.045], [WN, 0.03], [WF, 0.03], [EN, 0.03], [EF, 0.03], [H, 0.1], [N, 0.05], [P, 0.08], [S, 0.05]]) low = Math.max(low, pt[1] + r * h);
  const lift = Math.max(0, low);
  const out = { P, N, S, Nt, H, EN, WN, EF, WF, KN, AN, TN, KF, AF, TF };
  for (const k in out) { const w = m(out[k]); out[k] = [w[0], w[1] - lift]; }
  return out;
}

function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  let t = l2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t));
}

function cap(ctx, a, b, w, col) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
}
const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const shadeC = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

/* ------------------------------------------------------------- person */
export class Person {
  constructor(spec, idx, civIdx) {
    this.type = spec.t;
    this.lane = spec.lane; this.x = spec.x;
    this.path = spec.path || null;
    this.speed = spec.speed || 36;
    this.obj = spec.obj ?? spec.t === 'target';
    this.state = 'patrol';
    this.life = 'alive'; // alive | dying | down | dead
    this.wp = 1;
    this.dir = this.path && this.path[1] < this.x ? -1 : 1;
    this.pause = 0; this.lookT = 1 + Math.random() * 3;
    this.t = Math.random() * 10; this.ph = Math.random() * 6;
    this.lt = 0; this.dtype = null; this.dieT = 0; this.bleed = 0;
    this.groanT = 0; this.thudAt = 0; this.still = false; this.slide = 0;
    this.pool = 0; this.bump = 0; this.wz = [];
    this.armHurt = { N: false, F: false }; this.limpLeg = null;
    this.armor = spec.t === 'heavy' ? 1 : 0;
    this.gone = false; this.moving = false;
    this.z = this.lane + 0.1;
    this.skin = SKIN[(idx * 3 + 1) % SKIN.length];
    // civilian variants: Tajik men (tupi cap), elders (chapan), women (dress + kerchief)
    const variants = ['man', 'woman', 'elder', 'man', 'woman'];
    this.variant = spec.t === 'civilian' ? variants[civIdx % variants.length] : spec.t;
    this.female = this.variant === 'woman';
    this.idleKind = spec.t === 'civilian' && civIdx % 3 === 0 ? 'phone' : 'stand';
    this.k = { target: 1.05, guard: 0.95, heavy: 0.9, man: 0.95, woman: 0.85, elder: 0.62 }[this.variant] || 0.9;
    const pick = (arr, i) => arr[(idx * 7 + i) % arr.length];
    this.col = {
      jacket: { target: '#2b2b37', guard: '#16161c', heavy: '#3b4234' }[this.type] || pick(['#6f9bc0', '#c9a66b', '#86ad80', '#c27474', '#d9d2c0'], 1),
      trousers: { target: '#1c1c25', guard: '#16161c', heavy: '#343b2d' }[this.type] || pick(['#2d3446', '#4a4234', '#34383f'], 2),
      dress: pick(['#c0392b', '#1f7a8c', '#8e44ad', '#d68910'], 3),
      dress2: pick(['#f4d03f', '#ffffff', '#58d68d', '#f5b7b1'], 4),
      scarf: pick(['#1f618d', '#7d3c98', '#b03a2e', '#117a65'], 5),
      hair: pick(['#2a1c14', '#4a3222', '#111111', '#6b5a3a'], 6),
    };
    this.q = null; this.J = null;
    this.update(0.001, { events: [], spawn() {}, scream() {}, witness() {}, raise() {} });
  }

  get s() { return LANES[this.lane].s; }
  get h() { return 92 * this.s; }
  get feetY() { return LANES[this.lane].y; }
  get alive() { return this.life === 'alive' && !this.gone; }
  get hittable() { return this.life !== 'dead' && !this.gone; }
  get guard() { return this.type === 'guard' || this.type === 'heavy'; }

  /* ---- behaviour ---- */
  update(dt, w) {
    if (this.gone) return;
    this.t += dt;
    let target, rate = 30;
    if (this.life === 'alive') ({ target, rate } = this.aliveBehaviour(dt, w));
    else { this.lt += dt; this.downLogic(dt, w); ({ target, rate } = this.downPose()); }
    this.bump *= Math.exp(-dt * 6);
    const tp = target.py ?? autoPy(target);
    if (!this.q) { this.q = { ...target, py: tp }; }
    for (const key of KEYS) {
      const tv = key === 'py' ? tp : target[key];
      this.q[key] += (tv - this.q[key]) * Math.min(1, rate * dt);
    }
    const q = { ...this.q, tt: this.q.tt - this.bump };
    this.J = fk(q, this.h, this.dir, this.x, this.feetY);
    if (this.life !== 'alive') this.pool = Math.min(0.62, this.pool + dt * (this.dtype === 'head' ? 0.16 : 0.07));
  }

  aliveBehaviour(dt, w) {
    const h = this.h;
    const limp = this.limpLeg, hurt = this.armHurt.N || this.armHurt.F;
    let spMul = limp ? 0.35 : 1;
    let target, rate = 30, kk = this.k;
    const step = dx => { this.x += dx; this.ph += Math.abs(dx) * PI / (0.4 * kk * h); this.moving = true; };
    this.moving = false;
    const sp = this.speed * this.s * spMul;
    if (this.state === 'flee') {
      this.dir = Math.sign(this.exit - this.x) || 1;
      kk = limp ? 0.9 : 1.75;
      step(this.dir * sp * 3.4 * dt);
      if (Math.abs(this.x - this.exit) < 12) { this.gone = true; if (this.obj) w.escaped = true; }
      target = walkPose(this.ph, kk, { lean: limp ? 0.12 : 0.16 });
      if (!limp) { target.aN2 += 0.7; target.aF2 += 0.7; }
    } else if (this.state === 'alert') {
      this.lookT -= dt;
      if (this.lookT < 0) { this.dir *= -1; this.lookT = 1 + Math.random() * 2; }
      target = aimPose(this.t);
    } else if (this.state === 'pause') {
      this.pause -= dt;
      if (this.pause <= 0) this.state = 'patrol';
      target = idlePose(this.t, { phone: this.idleKind === 'phone', stoop: this.variant === 'elder' ? 0.1 : 0 });
    } else if (this.path) {
      const tx = this.path[this.wp];
      this.dir = Math.sign(tx - this.x) || 1;
      kk = limp ? 0.9 : this.k;
      step(this.dir * sp * dt);
      if (Math.abs(tx - this.x) < 4) { this.wp = 1 - this.wp; this.state = 'pause'; this.pause = 1.5 + Math.random() * 3; }
      target = walkPose(this.ph, kk, { lean: this.variant === 'elder' ? 0.12 : 0.03 });
    } else {
      this.lookT -= dt;
      if (this.lookT < 0) { this.dir *= -1; this.lookT = 2 + Math.random() * 3; }
      target = idlePose(this.t, { phone: this.idleKind === 'phone' });
    }
    // injuries
    if (limp) {
      const bad = limp === 'N' ? ['lN1', 'lN2'] : ['lF1', 'lF2'];
      target[bad[0]] = 0.15 + 0.2 * sin(this.ph); target[bad[1]] = 1.15;
      target.tt += 0.1; target.py = undefined;
    }
    if (hurt) {
      for (const side of ['N', 'F']) {
        if (!this.armHurt[side]) continue;
        target['a' + side + '1'] = 0.1 + 0.05 * sin(this.t * 6); target['a' + side + '2'] = 0.25;
        const o = side === 'N' ? 'F' : 'N';
        if (!this.armHurt[o]) { target['a' + o + '1'] = 0.6; target['a' + o + '2'] = 1.5; }
      }
    }
    return { target, rate };
  }

  /* ---- being hurt ---- */
  hitTest(x, y) {
    const J = this.J, h = this.h;
    if (!J || !this.hittable) return null;
    if (Math.hypot(x - J.H[0], y - J.H[1]) <= 0.092 * h) return { zone: 'head' };
    if (segDist(x, y, J.N, J.Nt) <= 0.04 * h) return { zone: 'neck' };
    const arm = side => {
      const S = J.S, E = J['E' + side], W = J['W' + side];
      if (segDist(x, y, S, E) <= 0.045 * h) return { zone: 'upperArm', side };
      if (segDist(x, y, E, W) <= 0.042 * h || Math.hypot(x - W[0], y - W[1]) <= 0.045 * h) return { zone: 'forearm', side };
      return null;
    };
    const leg = side => {
      const K = J['K' + side], A = J['A' + side], T = J['T' + side];
      if (segDist(x, y, J.P, K) <= 0.062 * h) return { zone: 'thigh', side };
      if (segDist(x, y, K, A) <= 0.052 * h || segDist(x, y, A, T) <= 0.04 * h) return { zone: 'shin', side };
      return null;
    };
    let r;
    const ax = J.N[0] - J.P[0], ay = J.N[1] - J.P[1], L = Math.hypot(ax, ay) || 1;
    const px = x - J.P[0], py = y - J.P[1];
    const along = (px * ax + py * ay) / (L * L);        // 0 at pelvis .. 1 at neck
    const perp = Math.abs(px * ay - py * ax) / L;
    if (along >= -0.15 && along <= 1.03 && perp <= 0.085 * h) {
      const t = 1 - along;                                // 0 at neck .. 1 at pelvis
      if (t > 0.8) return { zone: 'groin' };
      if (t < 0.46) return (t > 0.1 && perp < 0.042 * h) ? { zone: 'heart' } : { zone: 'lung' };
      return { zone: 'belly' };
    }
    r = arm('N'); if (r) return r;
    r = arm('F'); if (r) return r;
    r = leg('N'); if (r) return r;
    return leg('F');
  }

  // Apply a hit to a body zone. Returns what happened.
  applyHit(zone, side, w) {
    if (this.life === 'dead') return { kind: 'none', zone };
    if (this.armor > 0 && ['heart', 'lung', 'belly'].includes(zone)) {
      this.armor--; this.bump = 0.4; this.react(w); sfx.impact('armor');
      return { kind: 'armor', zone };
    }
    this.markWound(zone, side);
    if (this.life !== 'alive') {
      if (zone === 'head' || zone === 'heart') { this.die(w, this.dtype, true); return { kind: 'kill', zone }; }
      this.bleed = Math.max(0.5, this.bleed * 0.6);
      return { kind: 'wound', zone };
    }
    switch (zone) {
      case 'head': this.die(w, 'head'); return { kind: 'kill', zone };
      case 'heart': this.die(w, 'heart'); return { kind: 'kill', zone };
      case 'neck': this.dying(w, 2.8, 'neck'); return { kind: 'dying', zone };
      case 'lung': this.dying(w, 5, 'lung'); return { kind: 'dying', zone };
      case 'belly': this.downed(w, 22); return { kind: 'down', zone };
      case 'groin':
        if (Math.random() < 0.5) { this.dying(w, 2.2, 'lung'); return { kind: 'dying', zone }; }
        this.downed(w, 20); return { kind: 'down', zone };
      case 'thigh': this.downed(w, 12); return { kind: 'down', zone };
      case 'shin':
        if (this.limpLeg) { this.downed(w, 16); return { kind: 'down', zone }; }
        this.limpLeg = side; this.wounded(w); return { kind: 'wound', zone };
      default: // upperArm / forearm
        this.armHurt[side] = true; this.wounded(w); return { kind: 'wound', zone };
    }
  }

  markWound(zone, side) { this.wz.push({ zone, side }); if (this.wz.length > 8) this.wz.shift(); }

  react(w) {
    if (this.life !== 'alive') return;
    if (this.guard) w.raise(this);
    else this.state = 'flee';
  }

  wounded(w) { this.bump = 0.25; sfx.scream(this.female, 0.7); this.react(w); w.scream(this); }

  dying(w, T, ty) {
    this.life = 'dying'; this.lt = 0; this.dtype = ty; this.dieT = T; this.lie = -1;
    sfx.scream(this.female, Math.min(1.2, T * 0.6)); w.scream(this);
  }

  downed(w, B) {
    this.life = 'down'; this.lt = 0; this.dtype = 'writhe'; this.bleed = B; this.lie = -1;
    this.groanT = 1.0; sfx.scream(this.female, 1.0); w.scream(this);
  }

  die(w, ty, still) {
    const was = this.life;
    this.life = 'dead';
    if (was === 'alive') { this.lt = 0; this.dtype = ty; }
    if (still) this.still = true;
    this.thudAt = was === 'alive' ? 0.55 : 0.05;
    this.lie = ty === 'heart' ? 1 : -1;
    w.events.push({ type: 'death', p: this });
  }

  downLogic(dt, w) {
    if (this.life === 'dying' && this.lt >= this.dieT) this.die(w, this.dtype);
    if (this.life === 'down') {
      this.bleed -= dt; this.groanT -= dt;
      if (this.groanT < 0) { sfx.groan(this.female); w.scream(this, true); this.groanT = 1.6 + Math.random() * 1.6; }
      if (this.bleed <= 0) this.die(w, this.dtype);
    }
    if (this.thudAt > 0) { this.thudAt -= dt; if (this.thudAt <= 0) sfx.thud(); }
    if (this.dtype === 'head' && this.lt < 0.4) this.x -= this.dir * 70 * dt * (1 - this.lt / 0.4);
    if (this.dtype === 'neck' && this.lt < 1.1) this.x += this.dir * 12 * dt;
    if (this.dtype === 'lung' && this.lt < 0.6) this.x += this.dir * 10 * dt;
  }

  downPose() {
    const t = this.lt, k = this.t, dead = this.life === 'dead';
    const n = dead ? 0 : this.dtype === 'writhe' ? 1 : 0.35;
    const wob = 0.25 * sin(k * 6);
    switch (this.dtype) {
      case 'head':
        if (t < 0.14) return { rate: 16, target: pose({ tt: -0.4, tn: -0.4, th: -0.5, aN1: -0.9, aN2: 0.5, aF1: -1.3, aF2: 0.4, lN1: 0.35, lN2: 0.1, lF1: -0.15, lF2: 0.1 }) };
        return { rate: 5.5, target: lyingPose(-1, k, 0, [-2.0, 0.3, 0.9, 0.2]) };
      case 'heart':
        if (t < 0.6) return { rate: 7, target: kneelPose(0.3, [0.75, 1.45, 0.55, 1.6]) };
        return { rate: 3.2, target: lyingPose(1, k, 0) };
      case 'neck': {
        const arms = [1.0, 1.9, 0.9, 2.0];
        if (t < 1.1) return { rate: 10, target: pose({ tt: -0.12, tn: 0.1, th: -0.2, aN1: arms[0], aN2: arms[1], aF1: arms[2], aF2: arms[3], lN1: 0.25 * sin(k * 5), lN2: 0.3, lF1: -0.25 * sin(k * 5), lF2: 0.35 }) };
        if (t < 1.9) return { rate: 5, target: kneelPose(-0.1, arms, wob * 0.3) };
        return { rate: 5, target: lyingPose(-1, k, n, [-1.2, 1.6, -1.0, 1.7]) };
      }
      case 'lung': {
        const arms = [0.75, 1.5, 0.6, 1.6];
        if (t < 0.5) return { rate: 9, target: pose({ tt: 0.15, tn: 0.1, th: 0.05, aN1: arms[0], aN2: arms[1], aF1: arms[2], aF2: arms[3], lN1: 0.2, lN2: 0.4, lF1: -0.1, lF2: 0.3 }) };
        if (t < 2.2) return { rate: 5, target: kneelPose(0.25, arms, wob * 0.3) };
        return { rate: 4, target: lyingPose(-1, k, n, [0.6, 1.5, 0.5, 1.6]) };
      }
      default: // writhe: belly / groin / thigh
        if (t < 0.5) return { rate: 8, target: pose({ tt: 0.65, tn: 0.2, th: 0.1, aN1: 0.6, aN2: 1.7, aF1: 0.5, aF2: 1.8, lN1: 0.45, lN2: 0.9, lF1: -0.1, lF2: 0.4 }) };
        if (t < 1.0) return { rate: 5, target: kneelPose(0.8, [0.6, 1.7, 0.5, 1.8], wob * 0.4) };
        return { rate: 6, target: lyingPose(-1, k, n, [0.7, 1.7, 0.6, 1.8]) };
    }
  }

  /* ---- drawing ---- */
  woundPoint(z) {
    const J = this.J;
    switch (z.zone) {
      case 'head': return J.H;
      case 'neck': return mix(J.N, J.Nt, 0.5);
      case 'heart': case 'lung': return mix(J.N, J.P, 0.25);
      case 'belly': return mix(J.N, J.P, 0.6);
      case 'groin': return mix(J.P, J.N, 0.06);
      case 'thigh': return mix(J.P, J['K' + z.side], 0.5);
      case 'shin': return mix(J['K' + z.side], J['A' + z.side], 0.5);
      case 'upperArm': return mix(J.S, J['E' + z.side], 0.5);
      default: return mix(J['E' + z.side], J['W' + z.side], 0.5);
    }
  }

  draw(ctx) {
    const J = this.J;
    if (this.gone || !J) return;
    const h = this.h, d = this.dir, c = this.col, q = this.q;
    const lying = Math.abs(q.tt) > 1 ? 1 : 0;
    const V = this.variant;

    // blood pool + shadow
    if (this.pool > 0) {
      const m = mix(J.P, J.N, 0.5);
      ctx.fillStyle = 'rgba(105,8,12,0.88)';
      ctx.beginPath(); ctx.ellipse(m[0], this.feetY + 1, this.pool * h, this.pool * h * 0.16, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(J.P[0] + (lying ? -d * 0.1 * h : 0), this.feetY, h * (0.26 + lying * 0.35), h * 0.045, 0, 0, TAU); ctx.fill();

    const skin = this.skin;
    const sleeve = V === 'woman' ? c.dress : V === 'elder' ? '#2f6b4f' : c.jacket;
    const trou = V === 'woman' ? '#e6dccb' : c.trousers;
    const shoe = V === 'woman' ? '#3a2a22' : '#0e0e12';
    const dark = col => shadeC(col, -32);

    const arm = (side, far) => {
      const S = J.S, E = J['E' + side], W = J['W' + side];
      const sl = far ? dark(sleeve) : sleeve;
      cap(ctx, S, E, 0.056 * h, sl); cap(ctx, E, W, 0.046 * h, sl);
      ctx.fillStyle = far ? dark(skin) : skin;
      ctx.beginPath(); ctx.arc(W[0], W[1], 0.03 * h, 0, TAU); ctx.fill();
      if (!far && this.state === 'alert' && this.life === 'alive' && !this.armHurt.N) { // weapon
        const L = this.type === 'heavy' ? 0.4 : 0.17;
        ctx.strokeStyle = '#111'; ctx.lineWidth = 0.035 * h; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(W[0] - d * 0.03 * h, W[1]); ctx.lineTo(W[0] + d * L * h, W[1] - 0.01 * h); ctx.stroke();
      }
      if (!far && this.type === 'target' && this.state !== 'alert' && !this.armHurt[side] && this.life === 'alive') { // briefcase
        ctx.fillStyle = '#6b4a2b'; ctx.fillRect(W[0] - 0.07 * h, W[1] + 0.02 * h, 0.14 * h, 0.1 * h);
        ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 1; ctx.strokeRect(W[0] - 0.07 * h, W[1] + 0.02 * h, 0.14 * h, 0.1 * h);
      }
      if (!far && this.idleKind === 'phone' && this.state !== 'flee' && this.life === 'alive' && q.aN1 > 0.8) {
        ctx.fillStyle = '#111'; ctx.fillRect(W[0] - 0.015 * h, W[1] - 0.05 * h, 0.03 * h, 0.07 * h);
      }
    };
    const leg = (side, far) => {
      const K = J['K' + side], A = J['A' + side], T = J['T' + side];
      const tr = far ? dark(trou) : trou;
      cap(ctx, J.P, K, 0.082 * h, tr); cap(ctx, K, A, 0.06 * h, tr);
      cap(ctx, A, T, 0.05 * h, far ? '#050507' : shoe);
    };

    arm('F', true);
    leg('F', true); leg('N', false);

    // torso (drawn in body frame)
    ctx.save();
    ctx.translate(J.P[0], J.P[1]); ctx.rotate(d * (q.tt - this.bump)); ctx.scale(d, 1);
    const tw = (this.type === 'heavy' ? 0.19 : V === 'woman' ? 0.135 : 0.16) * h;
    ctx.lineCap = 'round';
    ctx.strokeStyle = V === 'woman' ? c.dress : V === 'elder' ? '#2f6b4f' : c.jacket; ctx.lineWidth = tw;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -SEG.torso * h); ctx.stroke();
    if (this.type === 'target' || this.type === 'guard') {
      ctx.fillStyle = '#ececec'; ctx.beginPath(); ctx.moveTo(0.02 * h, -0.31 * h); ctx.lineTo(0.075 * h, -0.29 * h); ctx.lineTo(0.03 * h, -0.2 * h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = this.type === 'target' ? '#cf1f2a' : '#222';
      ctx.beginPath(); ctx.moveTo(0.04 * h, -0.285 * h); ctx.lineTo(0.065 * h, -0.275 * h); ctx.lineTo(0.06 * h, -0.14 * h); ctx.lineTo(0.045 * h, -0.14 * h); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0.01 * h, -0.3 * h); ctx.lineTo(0.05 * h, -0.14 * h); ctx.stroke();
    }
    if (this.type === 'heavy') { // armour plate + straps
      ctx.fillStyle = this.armor > 0 ? '#59624d' : '#6a5a4a'; ctx.fillRect(-0.02 * h, -0.27 * h, 0.14 * h, 0.2 * h);
      ctx.fillStyle = '#2a2f25'; ctx.fillRect(-0.1 * h, -0.1 * h, 0.2 * h, 0.03 * h);
    }
    if (V === 'man' || V === 'elder') { // shirt placket / sash
      ctx.fillStyle = V === 'elder' ? '#8a1f2c' : 'rgba(255,255,255,0.35)';
      if (V === 'elder') ctx.fillRect(-0.1 * h, -0.07 * h, 0.2 * h, 0.04 * h);
      else ctx.fillRect(0.0, -0.3 * h, 0.012 * h, 0.22 * h);
    }
    if (V === 'elder') { // chapan stripes
      ctx.strokeStyle = '#c9b04a'; ctx.lineWidth = 0.014 * h;
      for (const sx of [-0.06, 0.0, 0.06]) { ctx.beginPath(); ctx.moveTo(sx * h, 0); ctx.lineTo(sx * h, -0.28 * h); ctx.stroke(); }
    }
    ctx.restore();

    // skirts / robes (woman dress, elder chapan)
    if (V === 'woman' || V === 'elder') {
      const mk = mix(J.KN, J.KF, 0.5), ma = mix(J.AN, J.AF, 0.5), hem = mix(mk, ma, V === 'woman' ? 0.3 : 0.0);
      const ax = J.N[0] - J.P[0], ay = J.N[1] - J.P[1], L = Math.hypot(ax, ay) || 1;
      const fx = -ay / L, fy = ax / L;                          // perpendicular to torso
      const wd = (V === 'woman' ? 0.08 : 0.08) * h, hd = (V === 'woman' ? 0.17 : 0.12) * h;
      const wx = J.P[0] + (ax / L) * 0.03 * h, wy = J.P[1] + (ay / L) * 0.03 * h;
      const lx = hem[0], ly = hem[1];
      const dx = hem[0] - wx, dy = hem[1] - wy, dl = Math.hypot(dx, dy) || 1, px = -dy / dl, py = dx / dl;
      ctx.fillStyle = V === 'woman' ? c.dress : '#2f6b4f';
      ctx.beginPath();
      ctx.moveTo(wx + fx * wd, wy + fy * wd); ctx.lineTo(wx - fx * wd, wy - fy * wd);
      ctx.lineTo(lx - px * hd, ly - py * hd); ctx.lineTo(lx + px * hd, ly + py * hd); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = V === 'woman' ? c.dress2 : '#c9b04a'; ctx.lineWidth = 0.014 * h;
      for (const f of [-0.5, 0, 0.5]) {
        ctx.beginPath(); ctx.moveTo(wx + fx * wd * f, wy + fy * wd * f); ctx.lineTo(lx + px * hd * f, ly + py * hd * f); ctx.stroke();
      }
    }

    leg('N', false);
    // neck + head
    cap(ctx, J.N, J.Nt, 0.042 * h, skin);
    const b = q.tt + q.tn + q.th;
    ctx.save();
    ctx.translate(J.H[0], J.H[1]); ctx.rotate(d * b); ctx.scale(d, 1);
    const r = 0.082 * h;
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = shadeC(skin, -25); ctx.beginPath(); ctx.moveTo(r * 0.95, -r * 0.05); ctx.lineTo(r * 1.2, r * 0.22); ctx.lineTo(r * 0.85, r * 0.3); ctx.closePath(); ctx.fill(); // nose
    ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.1, r * 0.1, 0, TAU); ctx.fill(); // eye
    if (this.life !== 'alive') { ctx.strokeStyle = '#1a1210'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 0.2); ctx.lineTo(r * 0.6, 0); ctx.moveTo(r * 0.3, 0); ctx.lineTo(r * 0.6, -r * 0.2); ctx.stroke(); }
    const hat = (col, ext) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r * ext, Math.PI * 1.02, Math.PI * 2.0); ctx.closePath(); ctx.fill(); };
    if (this.type === 'target') { // fedora
      ctx.fillStyle = '#17171c'; ctx.beginPath(); ctx.ellipse(r * 0.05, -r * 0.62, r * 1.45, r * 0.2, 0, 0, TAU); ctx.fill();
      ctx.fillRect(-r * 0.7, -r * 1.3, r * 1.5, r * 0.75);
      ctx.fillStyle = '#7a1c24'; ctx.fillRect(-r * 0.7, -r * 0.82, r * 1.5, r * 0.14);
    } else if (this.type === 'guard') {
      ctx.fillStyle = '#16100e'; ctx.beginPath(); ctx.arc(-r * 0.05, -r * 0.05, r * 1.04, Math.PI * 0.95, Math.PI * 1.9); ctx.lineTo(0, -r * 0.2); ctx.closePath(); ctx.fill(); // short hair
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(r * 0.45, -r * 0.1, r * 0.42, r * 0.2, 0, 0, TAU); ctx.fill(); // sunglasses
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.1); ctx.lineTo(r * 0.1, -r * 0.1); ctx.moveTo(-r * 0.4, r * 0.1); ctx.quadraticCurveTo(-r * 0.6, r * 0.8, -r * 0.2, r * 1.3); ctx.stroke(); // earpiece wire
    } else if (this.type === 'heavy') {
      hat('#454d3c', 1.12); ctx.fillStyle = '#2a2f25'; ctx.fillRect(-r * 1.1, -r * 0.1, r * 2.2, r * 0.12);
    } else if (V === 'woman') {
      ctx.fillStyle = c.scarf; ctx.beginPath(); ctx.arc(-r * 0.1, 0, r * 1.18, Math.PI * 0.55, Math.PI * 2.05); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.9, r * 0.2); ctx.lineTo(-r * 1.5, r * 1.5); ctx.lineTo(-r * 0.2, r * 1.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.dress2; ctx.beginPath(); ctx.arc(-r * 0.5, -r * 0.4, r * 0.12, 0, TAU); ctx.fill();
    } else { // Tajik tupi cap (embroidered black cap with white pattern)
      ctx.fillStyle = '#15151a'; ctx.beginPath(); ctx.moveTo(-r * 1.0, -r * 0.3); ctx.lineTo(r * 1.0, -r * 0.3); ctx.lineTo(r * 0.8, -r * 1.05); ctx.lineTo(-r * 0.8, -r * 1.05); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2f2f2';
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.5, -r * 0.5); ctx.lineTo(i * r * 0.5 + r * 0.14, -r * 0.65); ctx.lineTo(i * r * 0.5, -r * 0.8); ctx.lineTo(i * r * 0.5 - r * 0.14, -r * 0.65); ctx.closePath(); ctx.fill(); }
      if (V === 'man') { ctx.fillStyle = c.hair; ctx.beginPath(); ctx.arc(-r * 0.6, -r * 0.1, r * 0.55, Math.PI * 0.6, Math.PI * 1.4); ctx.fill(); }
    }
    if (V === 'elder') { ctx.fillStyle = '#ecece8'; ctx.beginPath(); ctx.moveTo(r * 0.2, r * 0.3); ctx.lineTo(r * 0.95, r * 0.35); ctx.lineTo(r * 0.7, r * 1.35); ctx.lineTo(r * 0.1, r * 0.95); ctx.closePath(); ctx.fill(); }
    ctx.restore();

    arm('N', false);

    // wounds (blood on the injured spot)
    for (const z of this.wz) {
      const p = this.woundPoint(z);
      ctx.fillStyle = 'rgba(160,10,16,0.5)'; ctx.beginPath(); ctx.arc(p[0], p[1], 0.04 * h, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a060b'; ctx.beginPath(); ctx.arc(p[0], p[1], 0.018 * h, 0, TAU); ctx.fill();
    }

    if (this.life === 'alive' && (this.state === 'alert' || this.state === 'flee')) {
      ctx.save();
      ctx.fillStyle = this.state === 'alert' ? '#ff3b30' : '#ffd400';
      ctx.font = `bold ${h * 0.3}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(this.state === 'alert' ? '!' : '?', J.H[0], J.H[1] - 0.28 * h);
      ctx.restore();
    }
  }
}
