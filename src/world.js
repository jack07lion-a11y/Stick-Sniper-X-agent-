// The world: scenery + people + cover, hit detection, detection (alarm) logic.
import { LANE_DIST, WORLD_W } from './config.js';
import { Person } from './people.js';
import { Scenery, Cover } from './scenery.js';
import { sfx } from './audio.js';

const TAU = Math.PI * 2;

export class World {
  constructor(m, stats) {
    this.m = m; this.stats = stats;
    this.rangeMul = m.rangeMul || 1;
    let civ = 0;
    this.people = m.people.map((s, i) => new Person(s, i, s.t === 'civilian' ? civ++ : 0));
    this.covers = m.covers.map(c => new Cover(c));
    for (const p of this.people) p.exit = p.x < WORLD_W / 2 ? -60 : WORLD_W + 60;
    this.scenery = new Scenery(m, m.seed);
    this.decor = this.scenery.decor();
    this.parts = []; this.events = [];
    this.t = 0;
    this.alertLevel = 0; this.maxAlert = 0;
    this.escaped = false; this.alarmed = false;
    this.windNow = m.wind;
  }

  dist(lane) { return Math.round(LANE_DIST[lane] * this.rangeMul); }
  objectivesLeft() { return this.people.filter(p => p.obj && p.life !== 'dead').length; }

  update(dt) {
    this.t += dt;
    this.windNow = this.m.wind + Math.sin(this.t * 0.35) * 0.2 * this.m.wind;
    let rate = 0;
    for (const p of this.people) {
      p.update(dt, this);
      if (p.life === 'alive' && p.state === 'alert') rate += p.type === 'heavy' ? 7 : 5;
    }
    this.alertLevel = Math.min(100, this.alertLevel + rate * dt);
    this.maxAlert = Math.max(this.maxAlert, this.alertLevel);
    for (const q of this.parts) {
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt;
      if (q.y > q.floor) { q.y = q.floor; q.vy = 0; q.vx *= 0.6; if (q.c === '#a30c14' && q.life > 2) q.life = 2; }
    }
    this.parts = this.parts.filter(q => q.life > 0);
  }

  items() {
    return [...this.covers, ...this.people.filter(p => p.hittable)].sort((a, b) => b.z - a.z);
  }

  // What would a bullet hit at world point (x,y)? Front-most object wins.
  pick(x, y) {
    for (const o of this.items()) {
      if (o instanceof Person) {
        const hit = o.hitTest(x, y);
        if (hit) return { o, ...hit };
      } else if (o.contains(x, y)) return { o, cover: true };
    }
    return null;
  }

  // Range (metres) to whatever is under the crosshair.
  probe(x, y) {
    const hit = this.pick(x, y);
    return hit ? this.dist(hit.o.lane) : Math.round(450 * this.rangeMul);
  }

  spawn(x, y, n, color, spd = 90, dir = 0, floor = 1e9) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = Math.random() * spd;
      this.parts.push({ x, y, vx: Math.cos(a) * v + dir * spd * 0.6, vy: Math.sin(a) * v - 40, life: 0.6 + Math.random() * 0.9, c: color, r: 1.4 + Math.random() * 2.4, floor });
    }
  }

  // A bullet lands at (x,y). Returns a description of the result.
  shoot(x, y) {
    const hit = this.pick(x, y);
    this.noise(x);
    if (!hit) { this.spawn(x, y, 8, '#c9bfa6', 50); sfx.impact('dirt'); return { type: 'miss' }; }
    if (hit.cover) { this.spawn(x, y, 10, '#ffd98a', 130); sfx.impact('cover'); return { type: 'cover' }; }
    const p = hit.o, floor = p.feetY;
    const res = p.applyHit(hit.zone, hit.side, this);
    if (res.kind === 'armor') { this.spawn(x, y, 8, '#d8d8c8', 110); }
    else {
      sfx.impact(hit.zone === 'head' ? 'head' : 'flesh');
      this.spawn(x, y, hit.zone === 'head' ? 26 : 14, '#a30c14', hit.zone === 'head' ? 170 : 110, -p.dir, floor);
    }
    this.witness(p);
    return { type: 'person', kind: res.kind, zone: hit.zone, victim: p };
  }

  noise(x) {
    const R = this.stats.noiseR;
    if (!R) return;
    for (const p of this.people) if (p.alive && p.guard && p.state !== 'alert' && Math.abs(p.x - x) < R) this.raise(p);
  }

  // Anyone close enough sees what happened.
  witness(victim) {
    const R = this.stats.witnessR;
    for (const p of this.people) {
      if (p === victim || !p.alive || Math.abs(p.x - victim.x) > R) continue;
      if (p.guard) this.raise(p);
      else if (p.state !== 'flee') p.state = 'flee';
    }
  }

  // A wounded person's screams carry far, whatever the suppressor.
  scream(src, quiet) {
    for (const p of this.people) {
      if (p === src || !p.alive || Math.abs(p.x - src.x) > (quiet ? 600 : 900)) continue;
      if (p.guard) this.raise(p);
      else if (!quiet && p.state !== 'flee') p.state = 'flee';
    }
  }

  raise(p) {
    if (p.life !== 'alive' || p.state === 'alert') return;
    p.state = 'alert'; p.lookT = 1;
    this.alarmed = true;
  }

  draw(ctx, v) {
    const sc = this.scenery;
    sc.drawBack(ctx, v, this.t, this.windNow);
    const list = [...this.covers, ...this.people, ...this.decor].sort((a, b) => a.z - b.z);
    for (const o of list) {
      if (o.d) o.d(ctx);
      else if (o instanceof Person) o.draw(ctx);
      else o.draw(ctx, sc.T);
    }
    for (const q of this.parts) {
      ctx.globalAlpha = Math.min(1, q.life * 2);
      ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.r, q.r);
    }
    ctx.globalAlpha = 1;
    sc.drawFront(ctx, v, this.t);
  }
}
