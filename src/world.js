// The 2D world: scenery, stick-figure people, cover, AI and hit detection.
import { LANES, LANE_DIST, WORLD_W } from './config.js';

const TAU = Math.PI * 2;
const GROUND_TOP = 620;

export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const THEMES = {
  day:   { sky: ['#7fb8e6', '#dcecf5'], far: '#9db2c4', mid: ['#c9b79c', '#b8a58b', '#d3c4ad', '#aab4bd'], road: '#6c6f74', walk: '#b3b1a8', win: '#5f7f98', lit: '#5f7f98', litP: 0, dark: 0 },
  dusk:  { sky: ['#2b2260', '#f29a63'], far: '#4b3b66', mid: ['#6a4e5d', '#5a4558', '#7b5a60', '#4b4660'], road: '#3d3a46', walk: '#6d6068', win: '#2a2236', lit: '#ffd27a', litP: 0.3, dark: 0.18 },
  night: { sky: ['#04060e', '#1b2a47'], far: '#0e1524', mid: ['#182033', '#1d263b', '#141b2b', '#202a40'], road: '#15181f', walk: '#272b35', win: '#0e131d', lit: '#f6d77a', litP: 0.4, dark: 0.3 },
};

/* ------------------------------------------------------------------ people */
export class Person {
  constructor(spec, idx) {
    this.type = spec.t;
    this.lane = spec.lane;
    this.x = spec.x;
    this.path = spec.path || null;
    this.speed = spec.speed || 36;
    this.obj = spec.obj ?? spec.t === 'target';
    this.state = 'patrol';
    this.wp = 1;
    this.dir = this.path && this.path[1] < this.x ? -1 : 1;
    this.pause = 0;
    this.lookT = 1 + Math.random() * 3;
    this.anim = Math.random() * 10;
    this.fall = 0;
    this.hp = spec.t === 'heavy' ? 2 : 1;
    this.gone = false;
    this.moving = false;
    this.shirt = ['#c05050', '#4f9a6a', '#4f78c0', '#d0a030', '#a060b0'][idx % 5];
    this.z = this.lane + 0.1;
    this.hair = idx % 4;
  }
  get s() { return LANES[this.lane].s; }
  get h() { return 92 * this.s; }
  get feetY() { return LANES[this.lane].y; }
  get alive() { return this.state !== 'dead' && !this.gone; }
  get guard() { return this.type === 'guard' || this.type === 'heavy'; }

  update(dt, w) {
    if (this.state === 'dead') { this.fall = Math.min(1, this.fall + dt * 2.5); return; }
    if (this.gone) return;
    this.anim += dt;
    this.moving = false;
    const sp = this.speed * this.s;
    if (this.state === 'flee') {
      this.dir = Math.sign(this.exit - this.x) || 1;
      this.x += this.dir * sp * 3.4 * dt;
      this.moving = true;
      if (Math.abs(this.x - this.exit) < 12) { this.gone = true; if (this.obj) w.escaped = true; }
      return;
    }
    if (this.state === 'alert') {
      this.lookT -= dt;
      if (this.lookT < 0) { this.dir *= -1; this.lookT = 1 + Math.random() * 2; }
      return;
    }
    if (this.state === 'pause') {
      this.pause -= dt;
      if (this.pause <= 0) this.state = 'patrol';
      return;
    }
    if (this.path) {
      const tx = this.path[this.wp];
      this.dir = Math.sign(tx - this.x) || 1;
      this.x += this.dir * sp * dt;
      this.moving = true;
      if (Math.abs(tx - this.x) < 4) { this.wp = 1 - this.wp; this.state = 'pause'; this.pause = 1.5 + Math.random() * 3; }
    } else {
      this.lookT -= dt;
      if (this.lookT < 0) { this.dir *= -1; this.lookT = 2 + Math.random() * 3; }
    }
  }

  draw(ctx) {
    if (this.gone) return;
    const h = this.h, lw = Math.max(2, h * 0.07);
    const dead = this.state === 'dead';
    ctx.save();
    ctx.translate(this.x, this.feetY);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 0, h * 0.28, h * 0.05, 0, 0, TAU); ctx.fill();
    ctx.scale(this.dir, 1);
    if (dead) ctx.rotate(this.fall * Math.PI / 2);

    const ph = this.moving ? this.anim * 7 : 0;
    const sw = this.moving ? Math.sin(ph) : 0;
    const civ = this.type === 'civilian';
    const suit = civ ? this.shirt : this.type === 'target' ? '#2c2c36' : this.type === 'heavy' ? '#3a3f33' : '#15151b';
    const hip = -0.45 * h, neck = -0.76 * h;

    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // legs
    ctx.strokeStyle = civ ? '#2d3446' : '#0e0e12'; ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, hip); ctx.lineTo(sw * 0.15 * h, 0);
    ctx.moveTo(0, hip); ctx.lineTo(-sw * 0.15 * h, 0);
    ctx.stroke();
    // torso
    ctx.strokeStyle = suit; ctx.lineWidth = h * (this.type === 'heavy' ? 0.27 : 0.2);
    ctx.beginPath(); ctx.moveTo(0, hip); ctx.lineTo(0, neck + h * 0.03); ctx.stroke();
    if (this.type === 'heavy') { // armour plate
      ctx.fillStyle = '#6b7360'; ctx.fillRect(-h * 0.1, -0.72 * h, h * 0.2, h * 0.2);
    }
    if (this.type === 'target') { // white shirt + red tie
      ctx.fillStyle = '#f0f0f0'; ctx.fillRect(h * 0.0, -0.74 * h, h * 0.07, h * 0.12);
      ctx.fillStyle = '#d6232a'; ctx.fillRect(h * 0.02, -0.73 * h, h * 0.045, h * 0.2);
    }
    // arms
    ctx.strokeStyle = suit; ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    if (this.state === 'alert') {
      ctx.moveTo(0, -0.72 * h); ctx.lineTo(h * 0.28, -0.74 * h);
    } else {
      ctx.moveTo(0, -0.72 * h); ctx.lineTo(-sw * 0.12 * h, -0.47 * h);
      ctx.moveTo(0, -0.72 * h); ctx.lineTo(sw * 0.12 * h, -0.47 * h);
    }
    ctx.stroke();
    if (this.state === 'alert') { ctx.fillStyle = '#111'; ctx.fillRect(h * 0.26, -0.78 * h, h * 0.14, h * 0.05); }
    // head
    ctx.fillStyle = '#e8c9a4';
    ctx.beginPath(); ctx.arc(0, -0.88 * h, 0.105 * h, 0, TAU); ctx.fill();
    if (this.guard) { ctx.fillStyle = '#000'; ctx.fillRect(h * 0.0, -0.915 * h, h * 0.11, h * 0.035); }
    if (this.type === 'heavy') { ctx.fillStyle = '#4b5440'; ctx.beginPath(); ctx.arc(0, -0.9 * h, 0.112 * h, Math.PI, TAU); ctx.fill(); }
    if (this.type === 'target') {
      ctx.fillStyle = '#1b1b22';
      ctx.fillRect(-0.12 * h, -0.97 * h, 0.24 * h, 0.03 * h);
      ctx.fillRect(-0.075 * h, -1.04 * h, 0.15 * h, 0.08 * h);
    }
    if (civ) { ctx.fillStyle = ['#3b2a1e', '#a0522d', '#111', '#c8a64e'][this.hair]; ctx.beginPath(); ctx.arc(-0.01 * h, -0.9 * h, 0.108 * h, Math.PI, TAU); ctx.fill(); }
    ctx.restore();

    if (this.state === 'alert' || this.state === 'flee') {
      ctx.save();
      ctx.fillStyle = this.state === 'alert' ? '#ff3b30' : '#ffd400';
      ctx.font = `bold ${h * 0.3}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(this.state === 'alert' ? '!' : '?', this.x, this.feetY - 1.15 * h);
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------- cover */
const COVER_SIZE = { car: [200, 56], van: [240, 100], crate: [90, 70], dumpster: [130, 70], wall: [280, 125] };

class Cover {
  constructor(spec) {
    Object.assign(this, spec);
    const [bw, bh] = COVER_SIZE[spec.type];
    const s = LANES[spec.lane].s;
    this.w = bw * s; this.h = bh * s;
    this.y = LANES[spec.lane].y;
    this.z = spec.lane + (spec.front ? 0.2 : 0);
  }
  contains(x, y) { return x >= this.x - this.w / 2 && x <= this.x + this.w / 2 && y >= this.y - this.h && y <= this.y; }
  draw(ctx, theme) {
    const { x, y, w, h, type } = this;
    const dk = theme.dark;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y, w * 0.55, h * 0.1, 0, 0, TAU); ctx.fill();
    if (type === 'car' || type === 'van') {
      const bodyH = type === 'car' ? h * 0.62 : h * 0.8;
      ctx.fillStyle = this.color || '#888';
      rr(ctx, x - w / 2, y - bodyH - h * 0.08, w, bodyH, h * 0.12); ctx.fill();
      ctx.fillStyle = type === 'car' ? shade(this.color, -20) : shade(this.color, -10);
      if (type === 'car') { rr(ctx, x - w * 0.28, y - h - 0.02 * h, w * 0.56, h * 0.42, h * 0.12); ctx.fill(); }
      ctx.fillStyle = '#26323e';
      if (type === 'car') rr(ctx, x - w * 0.24, y - h * 0.96, w * 0.48, h * 0.34, h * 0.08);
      else rr(ctx, x + w * 0.05, y - h * 0.85, w * 0.4, h * 0.34, h * 0.06);
      ctx.fill();
      ctx.fillStyle = '#111';
      for (const wx of [-0.3, 0.3]) { ctx.beginPath(); ctx.arc(x + wx * w, y - h * 0.08, h * 0.16, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#999';
      for (const wx of [-0.3, 0.3]) { ctx.beginPath(); ctx.arc(x + wx * w, y - h * 0.08, h * 0.07, 0, TAU); ctx.fill(); }
    } else if (type === 'crate') {
      ctx.fillStyle = '#8a6a3e'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.strokeStyle = '#5d4524'; ctx.lineWidth = Math.max(1.5, h * 0.05);
      ctx.strokeRect(x - w / 2, y - h, w, h);
      ctx.beginPath(); ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x + w / 2, y); ctx.moveTo(x + w / 2, y - h); ctx.lineTo(x - w / 2, y); ctx.stroke();
    } else if (type === 'dumpster') {
      ctx.fillStyle = '#2f5d46'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = '#244a37'; ctx.fillRect(x - w / 2 - 3, y - h - h * 0.12, w + 6, h * 0.14);
    } else { // wall
      ctx.fillStyle = '#9a968c'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2;
      for (let r = 1; r < 5; r++) { ctx.beginPath(); ctx.moveTo(x - w / 2, y - h + r * h / 5); ctx.lineTo(x + w / 2, y - h + r * h / 5); ctx.stroke(); }
      ctx.fillStyle = '#85817a'; ctx.fillRect(x - w / 2 - 4, y - h - 8, w + 8, 10);
    }
    if (dk) { ctx.fillStyle = `rgba(0,0,10,${dk})`; ctx.fillRect(x - w / 2 - 6, y - h - 12, w + 12, h + 12); }
    ctx.restore();
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function shade(hex, amt) {
  const n = parseInt((hex || '#888888').slice(1), 16);
  const c = v => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

/* ------------------------------------------------------------------- world */
export class World {
  constructor(m, stats) {
    this.m = m; this.stats = stats;
    this.theme = THEMES[m.theme];
    this.rangeMul = m.rangeMul || 1;
    const r = rng(m.seed);

    this.far = []; this.mid = [];
    for (let x = -100; x < WORLD_W + 100;) {
      const w = 90 + r() * 130; this.far.push({ x, w, h: 130 + r() * 270 }); x += w - 10;
    }
    for (let x = -60; x < WORLD_W + 100;) {
      const w = 200 + r() * 170, h = 300 + r() * 290;
      const cols = Math.floor(w / 36), rows = Math.floor(h / 48), lit = [];
      for (let i = 0; i < cols * rows; i++) lit.push(r() < this.theme.litP);
      this.mid.push({ x, w, h, cols, rows, lit, c: this.theme.mid[Math.floor(r() * this.theme.mid.length)] });
      x += w + r() * 30;
    }
    this.lamps = [];
    for (let i = 0; i < 9; i++) this.lamps.push({ x: 150 + i * 380 + r() * 80, lane: 1 + (r() < 0.3 ? 1 : 0) });

    this.people = m.people.map((s, i) => new Person(s, i));
    this.covers = m.covers.map(c => new Cover(c));
    for (const p of this.people) p.exit = p.x < WORLD_W / 2 ? -60 : WORLD_W + 60;
    this.parts = [];
    this.t = 0;
    this.alertLevel = 0; this.maxAlert = 0;
    this.civKilled = 0; this.escaped = false; this.alarmed = false;
    this.windNow = m.wind;
  }

  dist(lane) { return Math.round(LANE_DIST[lane] * this.rangeMul); }
  objectivesLeft() { return this.people.filter(p => p.obj && p.state !== 'dead').length; }

  update(dt) {
    this.t += dt;
    this.windNow = this.m.wind + Math.sin(this.t * 0.35) * 0.2 * this.m.wind;
    let rate = 0;
    for (const p of this.people) {
      p.update(dt, this);
      if (p.state === 'alert') rate += p.type === 'heavy' ? 7 : 5;
    }
    this.alertLevel = Math.min(100, this.alertLevel + rate * dt);
    this.maxAlert = Math.max(this.maxAlert, this.alertLevel);
    for (const q of this.parts) {
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 260 * dt;
    }
    this.parts = this.parts.filter(q => q.life > 0);
  }

  items() {
    return [...this.covers, ...this.people.filter(p => p.alive)].sort((a, b) => b.z - a.z);
  }

  // What would a bullet hit at world point (x,y)? Front-most object wins.
  pick(x, y) {
    for (const o of this.items()) {
      if (o instanceof Person) {
        const h = o.h, fy = o.feetY;
        const dx = x - o.x, dy = y - (fy - 0.88 * h);
        if (dx * dx + dy * dy <= (0.125 * h) ** 2) return { o, head: true };
        if (Math.abs(x - o.x) <= 0.19 * h && y <= fy && y >= fy - 0.78 * h) return { o, head: false };
      } else if (o.contains(x, y)) return { o, cover: true };
    }
    return null;
  }

  // Range (metres) to whatever is under the crosshair.
  probe(x, y) {
    const hit = this.pick(x, y);
    return hit ? this.dist(hit.o.lane) : Math.round(450 * this.rangeMul);
  }

  spawn(x, y, n, color, spd = 90) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = Math.random() * spd;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.5 + Math.random() * 0.5, c: color, r: 1.5 + Math.random() * 2.5 });
    }
  }

  // Fire a bullet that lands at (x,y). Returns a result description.
  shoot(x, y) {
    const hit = this.pick(x, y);
    this.noise(x);
    if (!hit) { this.spawn(x, y, 8, '#c9bfa6', 50); return { type: 'miss' }; }
    if (hit.cover) { this.spawn(x, y, 10, '#ffd98a', 120); return { type: 'cover' }; }
    const p = hit.o;
    p.hp -= hit.head ? 99 : 1;
    this.spawn(x, y, 14, '#b3121a', 110);
    if (p.hp > 0) return { type: 'wound', victim: p };
    p.state = 'dead'; p.fall = 0; p.fallDir = 1;
    if (p.type === 'civilian') this.civKilled++;
    this.witness(p);
    return { type: hit.head ? 'head' : 'body', killed: true, victim: p };
  }

  noise(x) {
    const R = this.stats.noiseR;
    if (!R) return;
    for (const p of this.people) if (p.alive && p.guard && p.state !== 'alert' && Math.abs(p.x - x) < R) this.raise(p);
  }

  witness(victim) {
    const R = this.stats.witnessR;
    for (const p of this.people) {
      if (!p.alive || Math.abs(p.x - victim.x) > R) continue;
      if (p.guard) this.raise(p);
      else if (p.state !== 'flee') p.state = 'flee';
    }
  }

  raise(p) {
    if (p.state === 'alert') return;
    p.state = 'alert'; p.lookT = 1;
    this.alarmed = true;
  }

  /* ---- drawing ---- */
  draw(ctx, v) {
    const T = this.theme;
    const g = ctx.createLinearGradient(0, v.y0, 0, GROUND_TOP);
    g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, GROUND_TOP - v.y0 + 2);
    if (this.m.theme === 'night') {
      ctx.fillStyle = '#fff';
      const r = rng(5);
      for (let i = 0; i < 90; i++) { const sx = r() * WORLD_W, sy = 20 + r() * 300; ctx.fillRect(sx, sy, 1.6, 1.6); }
    }
    // far skyline
    ctx.fillStyle = T.far;
    for (const b of this.far) if (b.x < v.x1 && b.x + b.w > v.x0) ctx.fillRect(b.x, GROUND_TOP - b.h, b.w, b.h + 4);
    // mid buildings
    for (const b of this.mid) {
      if (b.x > v.x1 || b.x + b.w < v.x0) continue;
      const top = GROUND_TOP - b.h;
      ctx.fillStyle = b.c; ctx.fillRect(b.x, top, b.w, b.h + 4);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(b.x, top, b.w, 8);
      const gx = (b.w - b.cols * 36) / 2 + 8;
      for (let i = 0; i < b.cols; i++) for (let j = 0; j < b.rows; j++) {
        ctx.fillStyle = b.lit[j * b.cols + i] ? T.lit : T.win;
        ctx.fillRect(b.x + gx + i * 36, top + 26 + j * 48, 20, 28);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(b.x, GROUND_TOP - 70, b.w, 74); // shop fronts
    }
    // ground
    ctx.fillStyle = T.walk; ctx.fillRect(v.x0, GROUND_TOP, v.x1 - v.x0, 80);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(v.x0, GROUND_TOP + 78, v.x1 - v.x0, 4);
    ctx.fillStyle = T.road; ctx.fillRect(v.x0, GROUND_TOP + 82, v.x1 - v.x0, 1600);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let x = Math.floor(v.x0 / 120) * 120; x < v.x1; x += 120) ctx.fillRect(x, 785, 60, 5);

    // lamps + objects, back to front
    const list = [...this.covers, ...this.people, ...this.lamps.map(l => ({ lamp: l, z: l.lane - 0.3 }))].sort((a, b) => a.z - b.z);
    for (const o of list) {
      if (o.lamp) this.drawLamp(ctx, o.lamp);
      else if (o instanceof Person) o.draw(ctx);
      else o.draw(ctx, T);
    }
    for (const q of this.parts) {
      ctx.globalAlpha = Math.min(1, q.life * 2);
      ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.r, q.r);
    }
    ctx.globalAlpha = 1;
    if (T.dark) { ctx.fillStyle = `rgba(0,0,12,${T.dark * 0.6})`; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
  }

  drawLamp(ctx, l) {
    const s = LANES[l.lane].s, y = LANES[l.lane].y, h = 170 * s;
    ctx.fillStyle = '#2b2d33'; ctx.fillRect(l.x - 2 * s, y - h, 4 * s, h);
    ctx.fillRect(l.x - 2 * s, y - h, 26 * s, 4 * s);
    if (this.theme.dark) {
      ctx.fillStyle = 'rgba(255,225,150,0.9)'; ctx.fillRect(l.x + 14 * s, y - h + 4 * s, 12 * s, 4 * s);
    }
  }
}
