// Scope controller: aiming, zoom, breath, sway, bullets in flight, mission rules, rendering, HUD.
import { WORLD_W, calcStats, TXT } from './config.js';
import { World } from './world.js';
import { sfx, initAudio } from './audio.js';

const TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(canvas, onEnd) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.onEnd = onEnd;
    this.state = 'idle'; // idle | play | killcam | paused | over
    this.keys = new Set();
    this.drag = null; this.holdBtn = false;
    this.bullets = [];
    this.last = performance.now();
    this.el = {
      obj: $('objective'), time: $('timer'), det: $('detectFill'), ammo: $('ammo'),
      wind: $('wind'), breath: $('breathFill'), fire: $('btnFire'), toast: $('toast'),
      reloadBtn: $('btnReload'), ring: $('reloadRing'), reserve: $('reserve'),
    };
    this.resize();
    addEventListener('resize', () => this.resize());
    this.bindInput();
    requestAnimationFrame(t => this.loop(t));
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = innerWidth; this.H = innerHeight;
    this.cv.width = this.W * dpr; this.cv.height = this.H * dpr;
    this.cv.style.width = this.W + 'px'; this.cv.style.height = this.H + 'px';
    this.dpr = dpr;
    this.R = Math.min(this.W, this.H) * 0.46;
  }

  get scale() { return (2 * this.R / 1400) * this.zoom; }

  /* ---------------------------------------------------------------- setup */
  start(mission, upgrades, rifle = 'bolt') {
    this.m = mission;
    this.st = calcStats(upgrades, rifle);
    this.world = new World(mission, this.st);
    this.ax = WORLD_W / 2 - 300; this.ay = 640;
    this.zoom = 2.5; this.zoomT = 2.5;
    this.timeLeft = mission.time;
    this.total = mission.ammo;
    this.mag = Math.min(this.st.mag, this.total);
    this.reserve = this.total - this.mag;
    this.cooldown = 0; this.reloading = 0;
    this.breathLeft = this.st.breath; this.exhausted = 0;
    this.recoil = 0; this.flash = 0; this.t = 0;
    this.shots = 0; this.heads = 0; this.kc = null; this.lastAlarm = false;
    this.bullets = [];
    this.state = 'play';
    $('hud').classList.remove('hidden');
    this.el.obj.textContent = mission.name;
    this.toast(TXT.find);
    sfx.ambient(true, mission.wind);
  }

  pause(on) {
    if (this.state === 'play' && on) { this.state = 'paused'; sfx.ambient(false); }
    else if (this.state === 'paused' && !on) { this.state = 'play'; sfx.ambient(true, this.m.wind); }
  }

  stop() { this.state = 'idle'; this.bullets = []; sfx.ambient(false); $('hud').classList.add('hidden'); }

  toast(msg, ms = 2400) {
    const t = this.el.toast; t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), ms);
  }

  /* ---------------------------------------------------------------- input */
  bindInput() {
    const cv = this.cv;
    cv.addEventListener('pointerdown', e => {
      initAudio();
      if (this.drag) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', e => {
      if (!this.drag || this.drag.id !== e.pointerId || this.state !== 'play') return;
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      this.drag.x = e.clientX; this.drag.y = e.clientY;
      this.aim(dx, dy); // the scope follows the finger: drag right -> look right, drag down -> look down
    });
    const up = e => { if (this.drag && this.drag.id === e.pointerId) this.drag = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.setZoom(this.zoomT + (e.deltaY < 0 ? 0.5 : -0.5)); }, { passive: false });

    const btn = (id, down, upFn) => {
      const el = $(id);
      el.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); el.setPointerCapture(e.pointerId); down(); });
      if (upFn) { el.addEventListener('pointerup', upFn); el.addEventListener('pointercancel', upFn); }
    };
    btn('btnFire', () => this.fire());
    btn('btnReload', () => this.reload());
    btn('btnZoomIn', () => this.setZoom(this.zoomT + 1));
    btn('btnZoomOut', () => this.setZoom(this.zoomT - 1));
    btn('btnBreath', () => { this.holdBtn = true; }, () => { this.holdBtn = false; });

    addEventListener('keydown', e => {
      if (e.repeat) return;
      initAudio();
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === ' ' || k === 'f') { e.preventDefault(); this.fire(); }
      else if (k === 'r') this.reload();
      else if (k === '=' || k === '+' || k === 'e') this.setZoom(this.zoomT + 1);
      else if (k === '-' || k === 'q') this.setZoom(this.zoomT - 1);
      else if (k === 'escape' || k === 'p') this.togglePause?.();
    });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
  }

  aim(dx, dy) { // dx,dy in screen px; the aim point moves with them
    const s = this.scale;
    this.ax = clamp(this.ax + dx / s, 200, WORLD_W - 200);
    this.ay = clamp(this.ay + dy / s, 250, 820);
  }

  setZoom(z) {
    const nz = clamp(z, 1.5, this.st ? this.st.maxZoom : 6);
    if (nz !== this.zoomT) sfx.zoom();
    this.zoomT = nz;
  }

  get holding() {
    return (this.holdBtn || this.keys.has('shift')) && this.breathLeft > 0 && this.exhausted <= 0;
  }

  /* ---------------------------------------------------------------- actions */
  reload() {
    if (this.state !== 'play' || this.reloading > 0 || this.reserve <= 0 || this.mag >= this.st.mag) return;
    this.reloading = this.reloadTotal = this.st.reload; sfx.reload(this.st.reload);
  }

  fire() {
    if (this.state !== 'play') return;
    if (this.reloading > 0 || this.cooldown > 0) return;
    if (this.mag <= 0) { sfx.empty(); this.reload(); return; }
    const cam = this.cam(); // aim point at the moment of the shot (before recoil)
    this.mag--; this.shots++;
    this.cooldown = this.st.cool; this.recoil = this.st.recoil; this.flash = 0.12;
    sfx.shot(this.st.rifle, this.st.muffled); sfx.bolt(this.st.rifle);

    const range = this.world.probe(cam.x, cam.y);
    const drift = this.world.windNow * range * 0.012;
    const drop = range * range * 0.00004;
    const flight = 0.05 + range * 0.0006;           // seconds the bullet is in the air
    this.bullets.push({ t: flight, dur: flight, ix: cam.x + drift, iy: cam.y + drop });
    sfx.whiz(flight);
  }

  // The bullet has arrived: see what it hit.
  resolve(b) {
    const w = this.world, res = w.shoot(b.ix, b.iy);
    if (res.type === 'cover') this.toast(TXT.t.cover, 1200);
    else if (res.type === 'person') {
      const v = res.victim, kind = res.kind;
      if (kind === 'kill' && res.zone === 'head') this.heads++;
      let msg = TXT.t[kind === 'armor' ? 'armor' : res.zone] || '';
      if (v.type === 'civilian') msg = TXT.t.civ;
      this.toast(msg);
    }
  }

  // deaths happen over time (bleeding out), so they are reported as events
  pumpEvents() {
    const w = this.world;
    while (w.events.length) {
      const ev = w.events.shift();
      if (ev.type !== 'death' || this.state !== 'play') continue;
      const v = ev.p;
      if (v.type === 'civilian') {
        if (this.m.noCivilian) { this.end(false, TXT.r.civ); return; }
      } else if (v.obj && w.objectivesLeft() === 0) {
        const c = this.cam();
        this.kcx = c.x; this.kcy = c.y;
        this.kc = { t: 0, dur: 6, p: v };
        this.state = 'killcam';
      } else if (v.obj) this.toast(TXT.t.dead);
    }
  }

  end(win, reason) {
    if (this.state === 'over') return;
    this.state = 'over'; sfx.ambient(false);
    const m = this.m, used = m.time - this.timeLeft;
    let stars = 0;
    if (win) {
      stars = 1;
      if (this.shots <= m.par) stars++;
      if (used <= m.parTime && this.world.maxAlert < 50) stars++;
    }
    const money = win ? Math.round(m.reward * (1 + (stars - 1) * 0.25) + this.heads * 50) : 0;
    setTimeout(() => this.onEnd({ win, reason, stars, money, shots: this.shots, heads: this.heads, time: Math.round(used), mission: m }), win ? 300 : 800);
  }

  /* ---------------------------------------------------------------- update */
  cam() {
    if (this.kc && this.kcx !== undefined) return { x: this.kcx, y: this.kcy };
    const s = this.scale, t = this.t;
    let amp = 9 * (0.6 + 0.15 * this.zoom);
    if (this.holding) amp *= 0.15;
    if (this.exhausted > 0) amp *= 2.4;
    const sx = (Math.sin(t * 1.3) * 1.0 + Math.sin(t * 2.9 + 1) * 0.5) * amp;
    const sy = (Math.cos(t * 1.1) * 0.8 + Math.sin(t * 2.3) * 0.5 + Math.sin(t * 7.5) * 0.15) * amp;
    return { x: this.ax + sx / s, y: this.ay + sy / s - this.recoil / s };
  }

  update(dt) {
    if (this.state === 'paused' || this.state === 'idle' || this.state === 'over') return;
    const killcam = this.state === 'killcam';
    const ts = killcam ? (this.kc.t < 3.2 ? 0.25 : 1) : 1;
    this.t += dt;

    if (killcam) {
      this.kc.t += dt;
      this.zoomT = Math.min(this.st.maxZoom, 7);
      const J = this.kc.p.J, tgt = J ? J.H : [this.kcx, this.kcy];
      this.kcx += (tgt[0] - this.kcx) * Math.min(1, dt * 3);
      this.kcy += (tgt[1] - this.kcy) * Math.min(1, dt * 3);
      if (this.kc.t >= this.kc.dur) { this.kc = null; this.end(true, TXT.r.done); }
    } else {
      const sp = 700 / this.zoom * dt * this.scale;
      let dx = 0, dy = 0;
      if (this.keys.has('arrowleft') || this.keys.has('a')) dx -= sp;
      if (this.keys.has('arrowright') || this.keys.has('d')) dx += sp;
      if (this.keys.has('arrowup') || this.keys.has('w')) dy -= sp;
      if (this.keys.has('arrowdown') || this.keys.has('s')) dy += sp;
      if (dx || dy) this.aim(dx, dy);

      if (this.holding) {
        this.breathLeft -= dt;
        if (this.breathLeft <= 0) { this.breathLeft = 0; this.exhausted = 1.6; }
      } else if (this.exhausted > 0) this.exhausted -= dt;
      else this.breathLeft = Math.min(this.st.breath, this.breathLeft + dt * 1.1);
      this.timeLeft -= dt;
    }
    this.zoom += (this.zoomT - this.zoom) * Math.min(1, dt * 8);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.recoil *= Math.exp(-dt * 4.5);
    this.flash = Math.max(0, this.flash - dt);
    if (this.reloading > 0) {
      this.reloading -= dt;
      if (this.reloading <= 0) {
        const n = Math.min(this.st.mag - this.mag, this.reserve);
        this.mag += n; this.reserve -= n; this.reloading = 0;
      }
    }
    if (this.state === 'play' && this.mag === 0 && this.reserve > 0 && this.reloading <= 0 && this.cooldown <= 0) this.reload();

    // bullets in flight
    for (const b of this.bullets) b.t -= dt * ts;
    const arrived = this.bullets.filter(b => b.t <= 0);
    this.bullets = this.bullets.filter(b => b.t > 0);
    for (const b of arrived) this.resolve(b);

    this.world.update(dt * ts);
    this.pumpEvents();

    if (this.state === 'play') {
      const w = this.world;
      if (w.alarmed && !this.lastAlarm) { this.lastAlarm = true; this.toast(TXT.t.alarm); sfx.alarm(); }
      if (w.escaped) return this.end(false, TXT.r.escaped);
      if (w.alertLevel >= 100) return this.end(false, TXT.r.compromised);
      if (this.timeLeft <= 0) { this.timeLeft = 0; return this.end(false, TXT.r.time); }
      const pending = w.people.some(p => p.obj && (p.life === 'dying' || p.life === 'down'));
      if (this.mag === 0 && this.reserve === 0 && this.cooldown <= 0 && !this.bullets.length && !pending && w.objectivesLeft() > 0) return this.end(false, TXT.r.ammo);
    }
  }

  /* ---------------------------------------------------------------- render */
  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.update(dt);
    this.render();
    this.updateHud();
    requestAnimationFrame(t => this.loop(t));
  }

  render() {
    const { ctx, W, H, R, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (!this.world || this.state === 'idle') return;
    const cx = W / 2, cy = H / 2, s = this.scale, cam = this.cam();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
    const hw = R / s;
    this.world.draw(ctx, { x0: cam.x - hw, x1: cam.x + hw, y0: cam.y - hw, y1: cam.y + hw, cx: cam.x });
    ctx.restore();

    // bullet streaks flying away from the shooter
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    for (const b of this.bullets) {
      const prog = 1 - b.t / b.dur, e = 1 - Math.pow(1 - prog, 3), e0 = 1 - Math.pow(1 - Math.max(0, prog - 0.12), 3);
      const ex = cx + (b.ix - cam.x) * s, ey = cy + (b.iy - cam.y) * s, sx0 = cx + R * 0.04, sy0 = cy + R * 1.0;
      const hx = sx0 + (ex - sx0) * e, hy = sy0 + (ey - sy0) * e, tx = sx0 + (ex - sx0) * e0, ty = sy0 + (ey - sy0) * e0;
      const g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,245,210,0.9)');
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(1, 3 * (1 - e)); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    }
    ctx.restore();

    // lens shading
    const g = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.78)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = R * 0.05;
    ctx.beginPath(); ctx.arc(cx, cy, R + R * 0.025, 0, TAU); ctx.stroke();

    // reticle
    ctx.strokeStyle = 'rgba(0,0,0,0.95)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - R, cy); ctx.lineTo(cx - R * 0.35, cy); ctx.moveTo(cx + R * 0.35, cy); ctx.lineTo(cx + R, cy);
    ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy - R * 0.35); ctx.moveTo(cx, cy + R * 0.35); ctx.lineTo(cx, cy + R);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    for (let i = 1; i <= 6; i++) {
      const d = R * 0.05 * i;
      ctx.beginPath(); ctx.moveTo(cx + d, cy - 5); ctx.lineTo(cx + d, cy + 5); ctx.moveTo(cx - d, cy - 5); ctx.lineTo(cx - d, cy + 5);
      ctx.moveTo(cx - 5, cy + d); ctx.lineTo(cx + 5, cy + d); ctx.moveTo(cx - 5, cy - d); ctx.lineTo(cx + 5, cy - d); ctx.stroke();
    }

    // range finder
    const range = this.world.probe(cam.x, cam.y);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `${Math.round(R * 0.07)}px monospace`; ctx.textAlign = 'left';
    ctx.fillText(`${range} м`, cx - R * 0.85, cy - R * 0.06);
    ctx.fillText(`${this.zoom.toFixed(1)}x`, cx - R * 0.85, cy + R * 0.14);

    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 5})`; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill(); }
    if (this.exhausted > 0) { ctx.fillStyle = 'rgba(120,0,0,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill(); }
  }

  updateHud() {
    if (!this.world || this.state === 'idle') return;
    const e = this.el, w = this.world;
    const left = w.objectivesLeft();
    const t = Math.max(0, Math.ceil(this.timeLeft));
    e.time.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    e.obj.textContent = `${this.m.name} · ${TXT.targets}: ${left}`;
    e.det.style.width = w.alertLevel + '%';
    e.det.style.background = w.alertLevel > 66 ? '#ff3b30' : w.alertLevel > 33 ? '#ffb020' : '#46d369';
    e.breath.style.height = (this.breathLeft / this.st.breath * 100) + '%';
    e.breath.style.background = this.exhausted > 0 ? '#ff3b30' : '#6fd0ff';
    const wv = w.windNow;
    e.wind.textContent = `${TXT.windHud} ${wv >= 0 ? '→' : '←'} ${Math.abs(wv).toFixed(1)}`;
    const mags = '▮'.repeat(this.mag) + '▯'.repeat(Math.max(0, this.st.mag - this.mag));
    e.ammo.textContent = `${mags}  +${this.reserve}${this.reloading > 0 ? '  ' + TXT.reloading : ''}`;
    e.fire.classList.toggle('busy', this.cooldown > 0 || this.reloading > 0);
    // reload button: ring shows progress, badge shows spare rounds, pulses when the magazine is empty
    const rb = this.el.reloadBtn, circ = 163.4;
    this.el.ring.style.strokeDashoffset = this.reloading > 0 ? circ * (this.reloading / this.reloadTotal) : circ;
    this.el.reserve.textContent = this.reserve;
    rb.classList.toggle('need', this.mag === 0 && this.reserve > 0 && this.reloading <= 0);
    rb.classList.toggle('off', this.reserve <= 0 || (this.mag >= this.st.mag && this.reloading <= 0));
  }
}
