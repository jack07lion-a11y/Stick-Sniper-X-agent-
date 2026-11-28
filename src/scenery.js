// Tajikistan scenery: Hissar/Pamir-style snow mountains, Dushanbe landmarks (Palace of Nations,
// Somoni arch, giant flagpole), Soviet blocks, mosque, mud-brick houses, bazaar, tea house,
// plane trees and poplars, irrigation canal, Tajik cars and market stalls.
import { LANES, WORLD_W } from './config.js';

const TAU = Math.PI * 2;
export const GROUND_TOP = 620;
const SIGNS = ['Нон', 'Чой', 'Бозор', 'Дорухона', 'Мева', 'Либос', 'Мағоза', 'Қаҳвахона', 'Ширинӣ', 'Гӯшт'];

export const THEMES = {
  day: {
    skyA: '#4f97d8', skyB: '#d4e8f4', haze: '219,232,239', rock: ['#8e7b64', '#a39178'], rock2: ['#9a8a74', '#b4a58f'], hills: '#b6a06c', snow: '#f6f9fc',
    far: '#a8b5bf', glass: '#7fa3bf', lit: '#ffe9a0', road: '#6b6e72', walk: '#bab6a9', leaf: ['#4f7d3a', '#6c9c3d', '#b0ab45'], litP: 0, ovl: null, lamps: false, stars: false, dust: '255,240,200',
  },
  dusk: {
    skyA: '#2b2862', skyB: '#f8a35e', haze: '240,160,110', rock: ['#5b4663', '#82596a'], rock2: ['#6a4f66', '#9a6a70'], hills: '#8a6350', snow: '#ffd7b8',
    far: '#7a5a6e', glass: '#4b4b6d', lit: '#ffd27a', road: '#403d49', walk: '#7e7068', leaf: ['#5e6a32', '#a0742c', '#c9862a'], litP: 0.3, ovl: 'rgba(255,110,40,0.10)', lamps: true, stars: false, dust: '255,190,120',
  },
  night: {
    skyA: '#030611', skyB: '#18253f', haze: '22,34,60', rock: ['#1b2336', '#27324b'], rock2: ['#1e2740', '#2b3652'], hills: '#1c2230', snow: '#aab8d4',
    far: '#10192b', glass: '#0e131d', lit: '#f6d77a', road: '#15181f', walk: '#292d37', leaf: ['#1c3321', '#25402a', '#403a1d'], litP: 0.42, ovl: 'rgba(0,6,26,0.48)', lamps: true, stars: true, dust: '150,170,210',
  },
};

export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function shade(hex, amt) {
  const n = parseInt((hex || '#888888').slice(1), 16), c = v => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

/* ---------------------------------------------------------------- mountains */
function makeRidge(r, base, amp, x0, x1, step) {
  const tbl = Array.from({ length: 64 }, () => r());
  const nz = x => {
    const i = Math.floor(x), f = x - i, a = tbl[((i % 64) + 64) % 64], b = tbl[(((i + 1) % 64) + 64) % 64], u = f * f * (3 - 2 * f);
    return a + (b - a) * u;
  };
  const pts = [];
  for (let x = x0; x <= x1; x += step) {
    const v = 0.42 * nz(x / 430) + 0.28 * (1 - Math.abs(2 * nz(x / 250 + 5) - 1)) + 0.2 * nz(x / 140 + 9) + 0.1 * nz(x / 50 + 3);
    pts.push([x, base - amp * v]);
  }
  const fill = new Path2D();
  fill.moveTo(x0, base + 300);
  for (const p of pts) fill.lineTo(p[0], p[1]);
  fill.lineTo(x1, base + 300); fill.closePath();
  // gullies running down from the peaks
  const gul = new Path2D();
  for (let i = 2; i < pts.length - 2; i++) {
    if (pts[i][1] < pts[i - 1][1] && pts[i][1] < pts[i + 1][1] && pts[i][1] < pts[i - 2][1] && pts[i][1] < pts[i + 2][1]) {
      for (let k = 0; k < 4; k++) {
        const sx = (r() - 0.5) * 70, len = 40 + r() * 70;
        gul.moveTo(pts[i][0] + (r() - 0.5) * 8, pts[i][1] + 6); gul.lineTo(pts[i][0] + sx, pts[i][1] + len);
      }
    }
  }
  return { pts, fill, gul };
}
function makeSnow(r, ridge, snowY) {
  const p = new Path2D();
  const pts = ridge.pts;
  p.moveTo(pts[0][0], pts[0][1]);
  for (const q of pts) p.lineTo(q[0], q[1]);
  for (let i = pts.length - 1; i >= 0; i--) p.lineTo(pts[i][0], snowY + Math.sin(pts[i][0] * 0.07) * 14 + (r() - 0.5) * 26 + Math.sin(pts[i][0] * 0.02) * 20);
  p.closePath();
  return p;
}

/* ------------------------------------------------------------------- flag */
let flagCv = null;
function flagCanvas() {
  if (flagCv) return flagCv;
  const c = document.createElement('canvas'); c.width = 300; c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = '#cc0000'; g.fillRect(0, 0, 300, 400 / 7 * 1);          // 2:3:2 stripes
  g.fillRect(0, 0, 300, 57);
  g.fillStyle = '#ffffff'; g.fillRect(0, 57, 300, 86);
  g.fillStyle = '#006600'; g.fillRect(0, 143, 300, 57);
  // crown
  g.fillStyle = '#f2b705';
  g.beginPath(); g.moveTo(125, 118); g.lineTo(125, 96); g.lineTo(137, 104); g.lineTo(150, 88); g.lineTo(163, 104); g.lineTo(175, 96); g.lineTo(175, 118); g.closePath(); g.fill();
  g.fillRect(122, 116, 56, 7);
  g.fillStyle = '#cc0000'; for (const x of [138, 150, 162]) { g.beginPath(); g.arc(x, 111, 2.6, 0, TAU); g.fill(); }
  // seven stars in an arc
  g.fillStyle = '#f2b705';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.15 + i * 0.1167), x = 150 + Math.cos(a) * 44, y = 118 + Math.sin(a) * 44 - 4;
    g.beginPath();
    for (let k = 0; k < 10; k++) { const rad = k % 2 ? 2.6 : 6, ang = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad); }
    g.closePath(); g.fill();
  }
  flagCv = c; return c;
}
function drawFlag(ctx, x, y, w, h, t) {
  const cv = flagCanvas(), n = Math.max(8, Math.floor(w / 3)), sw = cv.width / n;
  for (let i = 0; i < n; i++) {
    const f = i / n, off = Math.sin(t * 3 - f * 6) * h * 0.05 * (0.3 + f);
    ctx.drawImage(cv, i * sw, 0, sw + 0.5, cv.height, x + f * w, y + off, w / n + 0.6, h);
  }
}

/* --------------------------------------------------------------- patterns */
function ornament(ctx, x, y, w, h, c1, c2, bg) {
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  const n = Math.max(1, Math.round(w / (h * 1.3))), cw = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x + cw * (i + 0.5), cy = y + h / 2;
    ctx.fillStyle = c1; ctx.beginPath();
    ctx.moveTo(cx, cy - h * 0.4); ctx.lineTo(cx + cw * 0.38, cy); ctx.lineTo(cx, cy + h * 0.4); ctx.lineTo(cx - cw * 0.38, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(cx, cy, h * 0.15, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = c1; ctx.fillRect(x, y, w, h * 0.07); ctx.fillRect(x, y + h * 0.93, w, h * 0.07);
}

function win(ctx, T, lights, x, y, w, h, lit, curt) {
  ctx.fillStyle = '#4a4034'; ctx.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  ctx.fillStyle = lit ? T.lit : T.glass; ctx.fillRect(x, y, w, h);
  if (lit) lights.push([x, y, w, h]);
  else { ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.55, y); ctx.lineTo(x + w * 0.85, y); ctx.lineTo(x + w * 0.3, y + h); ctx.closePath(); ctx.fill(); }
  if (curt) { ctx.fillStyle = curt; ctx.globalAlpha = 0.75; ctx.fillRect(x, y, w * 0.32, h); ctx.fillRect(x + w * 0.68, y, w * 0.32, h); ctx.globalAlpha = 1; }
  ctx.fillStyle = '#4a4034'; ctx.fillRect(x + w / 2 - 0.7, y, 1.4, h);
}

/* ---------------------------------------------------------------- buildings */
const WALLS = ['#d9cdb0', '#cfc2a6', '#e1d6bf', '#c9b99a', '#c3cbc4', '#dcbfab'];
const SIZE = { soviet: [290, 370], neo: [380, 400], palace: [470, 500], mosque: [300, 340], mud: [170, 230], market: [400, 440], chai: [250, 290], arch: [300, 320], flag: [60, 60], soviet_s: [240, 300] };
const SEQ = {
  bazaar: ['soviet', 'market', 'soviet', 'mosque', 'soviet', 'chai', 'soviet', 'market', 'soviet', 'chai'],
  center: ['soviet', 'neo', 'arch', 'palace', 'flag', 'soviet', 'neo', 'soviet', 'mosque', 'soviet'],
  gorge: ['mud', 'mud', 'soviet_s', 'mud', 'mosque', 'mud', 'mud', 'soviet_s', 'mud', 'mud', 'mud'],
};

function makeBuilding(type, x, r, T) {
  const [a, b] = SIZE[type], w = a + r() * (b - a);
  const bd = { type, x, w, wall: WALLS[Math.floor(r() * WALLS.length)], seed: r() * 1000 };
  if (type === 'soviet' || type === 'soviet_s') {
    bd.floors = type === 'soviet' ? 4 + Math.floor(r() * 2) : 3; bd.cols = Math.max(3, Math.floor((w - 24) / 44));
    bd.h = 34 + bd.floors * 46 + 14;
    bd.cells = Array.from({ length: bd.floors * bd.cols }, () => {
      const balc = r() < 0.38;
      return { lit: r() < T.litP, balc, curt: r() < 0.5 ? ['#c0392b', '#e8d8a8', '#2e86c1', '#f5cba7'][Math.floor(r() * 4)] : null, dish: r() < 0.1, ac: r() < 0.08, laundry: balc && r() < 0.45 ? ['#e74c3c', '#f1c40f', '#3498db', '#ecf0f1'] : null };
    });
    bd.signs = Array.from({ length: Math.floor(w / 90) }, () => SIGNS[Math.floor(r() * SIGNS.length)]);
    bd.awn = ['#c0392b', '#1f8a70', '#d68910', '#2e86c1'][Math.floor(r() * 4)];
    bd.orn = r() < 0.55;
  } else if (type === 'neo') { bd.h = 250; bd.cols = 8; }
  else if (type === 'palace') { bd.h = 215; }
  else if (type === 'mosque') { bd.h = 170; }
  else if (type === 'mud') {
    bd.h = 95 + r() * 40;
    bd.spk = Array.from({ length: 70 }, () => [r(), r(), 1 + r() * 2.5, r() < 0.5 ? 0 : 1]);
    bd.wall = ['#b89968', '#a98a5c', '#c2a374'][Math.floor(r() * 3)];
  } else if (type === 'market') { bd.h = 175; bd.stripe = ['#c0392b', '#1f8a70', '#d68910'][Math.floor(r() * 3)]; }
  else if (type === 'chai') { bd.h = 130; }
  else if (type === 'arch') { bd.h = 330; }
  else if (type === 'flag') { bd.h = 560; }
  return bd;
}

function drawBuilding(ctx, b, T, W) {
  const y0 = GROUND_TOP, x = b.x, w = b.w, lights = W.lights, t = W.t;
  const fn = { soviet: soviet, soviet_s: soviet, neo, palace, mosque, mud, market, chai, arch, flag: flagpole }[b.type];
  fn(ctx, b, x, y0, w, T, lights, t);
}

function soviet(ctx, b, x, y0, w, T, lights) {
  const top = y0 - b.h;
  ctx.fillStyle = b.wall; ctx.fillRect(x, top, w, b.h + 3);
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  for (let sx = x + 58; sx < x + w - 10; sx += 58) ctx.fillRect(sx, top + 14, 1.2, b.h - 14);       // panel seams
  for (let f = 0; f <= b.floors; f++) ctx.fillRect(x, y0 - 34 - f * 46, w, 1.2);
  ctx.fillStyle = 'rgba(70,50,30,0.10)';
  for (let sx = x + 20; sx < x + w - 20; sx += 70) ctx.fillRect(sx, top + 14, 6, b.h * 0.5);          // rain stains
  ctx.fillStyle = shade(b.wall, -40); ctx.fillRect(x - 3, top, w + 6, 14);                              // roof cornice
  if (b.orn) ornament(ctx, x + 6, top + 18, w - 12, 16, '#1b8a8a', '#f4f1e6', '#1f4f7a');             // Tajik tile band
  const cw = (w - 24) / b.cols, fy0 = y0 - 34;
  for (let f = 0; f < b.floors; f++) {
    const ty = fy0 - (f + 1) * 46 + 9;
    for (let c = 0; c < b.cols; c++) {
      const cell = b.cells[f * b.cols + c], wx = x + 12 + c * cw + cw / 2 - 10;
      win(ctx, T, lights, wx, ty, 20, 26, cell.lit, cell.curt);
      if (cell.balc) {
        ctx.fillStyle = '#8c8577'; ctx.fillRect(wx - 8, ty + 24, 36, 4);
        ctx.fillStyle = 'rgba(70,110,150,0.55)'; ctx.fillRect(wx - 7, ty + 4, 34, 20);
        ctx.fillStyle = '#6a6458'; ctx.fillRect(wx - 8, ty + 3, 36, 1.5);
        if (cell.laundry) cell.laundry.forEach((c2, i) => { ctx.fillStyle = c2; ctx.fillRect(wx - 5 + i * 8, ty + 6, 6, 12 + (i % 2) * 3); });
      }
      if (cell.dish) { ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(wx + 24, ty + 6, 5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#777'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(wx + 24, ty + 6); ctx.lineTo(wx + 22, ty + 12); ctx.stroke(); }
      if (cell.ac) { ctx.fillStyle = '#e8e8e8'; ctx.fillRect(wx + 22, ty + 18, 12, 8); }
    }
  }
  // ground floor: shops with awnings and Tajik signs
  const n = b.signs.length;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y0 - 34, w, 34);
  for (let i = 0; i < n; i++) {
    const sw = (w - 20) / n, sx = x + 10 + i * sw;
    ctx.fillStyle = '#2a251f'; ctx.fillRect(sx + 6, y0 - 28, sw - 12, 26);
    ctx.fillStyle = i % 2 ? b.awn : shade(b.awn, 40); ctx.fillRect(sx + 3, y0 - 36, sw - 6, 9);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(b.signs[i], sx + sw / 2, y0 - 29);
    ctx.fillStyle = T.lit === '#ffe9a0' ? 'rgba(255,255,255,0.15)' : T.lit; ctx.fillRect(sx + 9, y0 - 24, sw - 18, 18);
    if (T.litP) lights.push([sx + 9, y0 - 24, sw - 18, 18]);
  }
  ctx.fillStyle = '#555'; ctx.fillRect(x - 3, top - 2, w + 6, 3);
  ctx.strokeStyle = '#555'; ctx.lineWidth = 1;                                                         // TV antennas
  for (let i = 0; i < 3; i++) { const ax = x + 30 + i * (w / 3); ctx.beginPath(); ctx.moveTo(ax, top); ctx.lineTo(ax, top - 22); ctx.moveTo(ax - 7, top - 15); ctx.lineTo(ax + 7, top - 15); ctx.moveTo(ax - 5, top - 20); ctx.lineTo(ax + 5, top - 20); ctx.stroke(); }
}

function neo(ctx, b, x, y0, w, T, lights) {
  const top = y0 - b.h;
  ctx.fillStyle = '#e9dfc7'; ctx.fillRect(x, top + 40, w, b.h - 40);
  ctx.fillStyle = '#cdbf9f'; ctx.fillRect(x, y0 - 22, w, 22);                                          // steps
  for (let i = 0; i < 3; i++) ctx.fillRect(x - i * 4, y0 - 6 * (i + 1), w + i * 8, 3);
  ctx.fillStyle = '#f3ecd9'; ctx.beginPath(); ctx.moveTo(x + w * 0.12, top + 40); ctx.lineTo(x + w / 2, top); ctx.lineTo(x + w * 0.88, top + 40); ctx.closePath(); ctx.fill(); // pediment
  ctx.strokeStyle = '#b8a97f'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d4c6a2'; ctx.beginPath(); ctx.arc(x + w / 2, top + 28, 11, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.moveTo(x + w / 2, top + 20); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? 3 : 8; ctx.lineTo(x + w / 2 + Math.cos(a) * rr2, top + 28 + Math.sin(a) * rr2); } ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#efe6cf'; ctx.fillRect(x + w * 0.1, top + 40, w * 0.8, 9);
  const cw = (w * 0.8) / b.cols;
  for (let i = 0; i <= b.cols; i++) {                                                                  // columns
    const cx = x + w * 0.1 + i * cw;
    ctx.fillStyle = '#f6f0df'; ctx.fillRect(cx - 5, top + 49, 10, b.h - 71);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(cx + 1, top + 49, 4, b.h - 71);
    ctx.fillStyle = '#d9cca8'; ctx.fillRect(cx - 8, top + 49, 16, 5); ctx.fillRect(cx - 8, y0 - 27, 16, 5);
  }
  for (let i = 0; i < b.cols; i++) {
    const cx = x + w * 0.1 + i * cw + cw / 2, lit = (i * 7 + 3) % 5 < 2 && T.litP > 0;
    ctx.fillStyle = '#4a4034'; rr(ctx, cx - 11, top + 62, 22, 88, 11); ctx.fill();
    ctx.fillStyle = lit ? T.lit : T.glass; rr(ctx, cx - 9, top + 64, 18, 84, 9); ctx.fill();
    if (lit) lights.push([cx - 9, top + 70, 18, 70]);
  }
  ctx.fillStyle = '#1f8a70'; ctx.fillRect(x + w * 0.3, y0 - 60, 3, 0);
}

function palace(ctx, b, x, y0, w, T, lights, t) {
  const top = y0 - b.h, cx = x + w / 2;
  ctx.fillStyle = '#f2f0ea'; ctx.fillRect(x, top + 50, w, b.h - 50);
  ctx.fillStyle = '#e1ded5'; ctx.fillRect(x, y0 - 18, w, 18);
  // central block + drum + golden dome
  ctx.fillStyle = '#f7f5ef'; ctx.fillRect(cx - 90, top, 180, b.h);
  ctx.fillStyle = '#e6e2d6'; ctx.fillRect(cx - 62, top - 40, 124, 44);
  const g = ctx.createLinearGradient(cx - 55, 0, cx + 55, 0);
  g.addColorStop(0, '#9a6f10'); g.addColorStop(0.35, '#ffd95a'); g.addColorStop(0.7, '#e0a826'); g.addColorStop(1, '#8a5f0c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 55, top - 40); ctx.bezierCurveTo(cx - 55, top - 120, cx + 55, top - 120, cx + 55, top - 40); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a5f0c'; ctx.lineWidth = 1.2;
  for (const f of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(cx + f * 55, top - 40); ctx.quadraticCurveTo(cx + f * 38, top - 96, cx, top - 100); ctx.stroke(); }
  ctx.fillStyle = '#ffd95a'; ctx.fillRect(cx - 1.5, top - 128, 3, 28); ctx.beginPath(); ctx.arc(cx, top - 130, 4, 0, TAU); ctx.fill();
  // columns and blue glass bands
  for (let i = 0; i < 9; i++) { const px = cx - 80 + i * 20; ctx.fillStyle = '#fbfaf5'; ctx.fillRect(px - 4, top + 12, 8, b.h - 30); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(px + 1, top + 12, 3, b.h - 30); }
  ctx.fillStyle = T.litP ? T.lit : '#5f8fb5';
  for (const sx of [x + 14, x + w - 14 - 150]) for (let r = 0; r < 3; r++) { ctx.fillRect(sx, top + 64 + r * 46, 150, 34); if (T.litP) lights.push([sx, top + 64 + r * 46, 150, 34]); }
  ctx.fillStyle = '#ece8dc'; for (const sx of [x + 14, x + w - 14 - 150]) for (let i = 1; i < 6; i++) ctx.fillRect(sx + i * 25 - 1.5, top + 64, 3, 134);
  ornament(ctx, x, top + 52, w, 10, '#c9a227', '#ffffff', '#1f4f7a');
  // flags on the wings
  for (const fx of [x + 40, x + w - 40]) { ctx.fillStyle = '#777'; ctx.fillRect(fx - 1, top - 16, 2, 70); drawFlag(ctx, fx + 1, top - 16, 36, 24, t); }
  ctx.fillStyle = '#dcd8cc'; for (let i = 0; i < 4; i++) ctx.fillRect(x + w * 0.3 - i * 5, y0 - 4 * (i + 1) - 18, w * 0.4 + i * 10, 4);
}

function mosque(ctx, b, x, y0, w, T, lights) {
  const top = y0 - b.h, cx = x + w / 2;
  ctx.fillStyle = '#efe9da'; ctx.fillRect(x + 50, top + 40, w - 100, b.h - 40);
  ornament(ctx, x + 50, top + 44, w - 100, 14, '#1b7a8a', '#f6f1e2', '#13506b');
  for (let i = 0; i < 4; i++) { const ax = x + 70 + i * ((w - 140) / 3); ctx.fillStyle = '#d6cdb6'; rr(ctx, ax, top + 78, 26, b.h - 78 - 4, 13); ctx.fill(); ctx.fillStyle = T.litP ? T.lit : '#2a6f86'; rr(ctx, ax + 3, top + 82, 20, b.h - 90, 10); ctx.fill(); if (T.litP) lights.push([ax + 3, top + 90, 20, 60]); }
  // turquoise dome
  const g = ctx.createLinearGradient(cx - 52, 0, cx + 52, 0);
  g.addColorStop(0, '#0e7c86'); g.addColorStop(0.4, '#3fc9c9'); g.addColorStop(1, '#0a5c68');
  ctx.fillStyle = '#efe9da'; ctx.fillRect(cx - 44, top - 8, 88, 52);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 52, top - 8); ctx.bezierCurveTo(cx - 52, top - 90, cx + 52, top - 90, cx + 52, top - 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,50,60,0.4)'; ctx.lineWidth = 1; for (const f of [-0.6, -0.3, 0, 0.3, 0.6]) { ctx.beginPath(); ctx.moveTo(cx + f * 52, top - 8); ctx.quadraticCurveTo(cx + f * 36, top - 62, cx, top - 70); ctx.stroke(); }
  ctx.fillStyle = '#f2b705'; ctx.fillRect(cx - 1, top - 90, 2, 16); ctx.beginPath(); ctx.arc(cx, top - 92, 4, 0.5, TAU - 0.5); ctx.fill();
  // minarets
  for (const mx of [x + 20, x + w - 20]) {
    ctx.fillStyle = '#efe9da'; ctx.fillRect(mx - 8, top - 140, 16, b.h + 140);
    ornament(ctx, mx - 8, top - 90, 16, 12, '#1b7a8a', '#fff', '#13506b');
    ctx.fillStyle = '#d6cdb6'; ctx.fillRect(mx - 13, top - 150, 26, 8); ctx.fillRect(mx - 13, top - 60, 26, 6);
    ctx.fillStyle = '#0e7c86'; ctx.beginPath(); ctx.moveTo(mx - 9, top - 150); ctx.lineTo(mx, top - 195); ctx.lineTo(mx + 9, top - 150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2b705'; ctx.fillRect(mx - 0.8, top - 205, 1.6, 12);
  }
}

function mud(ctx, b, x, y0, w, T, lights) {
  const top = y0 - b.h;
  ctx.fillStyle = b.wall; ctx.fillRect(x, top, w, b.h + 3);
  for (const s of b.spk) { ctx.fillStyle = s[3] ? 'rgba(80,55,30,0.35)' : 'rgba(240,220,170,0.3)'; ctx.fillRect(x + s[0] * w, top + 10 + s[1] * (b.h - 10), s[2], s[2]); }
  ctx.fillStyle = shade(b.wall, -30); ctx.fillRect(x - 4, top - 6, w + 8, 10);                         // flat clay roof edge
  ctx.fillStyle = '#5c3f25'; for (let i = 0; i < 7; i++) ctx.fillRect(x + 8 + i * (w - 16) / 6, top + 4, 5, 6);   // roof beams
  const dx = x + w * 0.3;
  ctx.fillStyle = '#2f6f9a'; ctx.fillRect(dx, y0 - 62, 34, 62); ctx.fillStyle = '#1f4f70'; ctx.fillRect(dx + 16, y0 - 62, 2, 62);  // blue wooden door
  ctx.fillStyle = '#e8c872'; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) ctx.fillRect(dx + 4 + i * 9, y0 - 56 + j * 14, 3, 3);
  win(ctx, T, lights, x + w * 0.68, top + 24, 24, 28, T.litP > 0 && b.seed % 2 < 1, null);
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x + w * 0.68 - 3, top + 52, 30, 4);                          // shutters
  // vine pergola
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x + w - 40, y0 - 60, 3, 60); ctx.fillRect(x + w - 6, y0 - 60, 3, 60); ctx.fillRect(x + w - 46, y0 - 62, 46, 4);
  ctx.fillStyle = T.leaf[0]; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(x + w - 44 + i * 6, y0 - 56, 5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#7d5a8a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + w - 40 + i * 8, y0 - 48 + (i % 2) * 4, 2.5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#d9d9d9'; ctx.beginPath(); ctx.arc(x + 14, top - 6, 6, Math.PI, 0); ctx.fill();    // satellite dish on a mud house
}

function market(ctx, b, x, y0, w, T, lights, t) {
  const top = y0 - b.h;
  ctx.fillStyle = '#e4d8bd'; ctx.fillRect(x, top + 30, w, b.h - 30);
  ornament(ctx, x, top + 30, w, 18, '#1b8a8a', '#f6f1e2', '#1f4f7a');
  ctx.fillStyle = '#c9b99a'; ctx.fillRect(x - 4, top + 22, w + 8, 10);
  // main arch with sign
  const ax = x + w / 2;
  ctx.fillStyle = '#2a251f'; ctx.beginPath(); ctx.moveTo(ax - 60, y0); ctx.lineTo(ax - 60, y0 - 70); ctx.arc(ax, y0 - 70, 60, Math.PI, 0); ctx.lineTo(ax + 60, y0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1b8a8a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ax - 66, y0); ctx.lineTo(ax - 66, y0 - 70); ctx.arc(ax, y0 - 70, 66, Math.PI, 0); ctx.lineTo(ax + 66, y0); ctx.stroke();
  ctx.fillStyle = '#c0392b'; ctx.fillRect(ax - 52, top + 52, 104, 22);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('БОЗОРИ САБЗ', ax, top + 68);
  // stalls under striped awnings, fruit piles
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const sx = ax + side * (86 + i * 46), cols = [b.stripe, '#f2f2f2'];
    for (let s = 0; s < 6; s++) { ctx.fillStyle = cols[s % 2]; ctx.fillRect(sx - 20 + s * 6.7, y0 - 62, 6.7, 14); }
    ctx.fillStyle = '#2a251f'; ctx.fillRect(sx - 20, y0 - 48, 40, 48);
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(sx - 20, y0 - 18, 40, 6);
    const fc = ['#b3121a', '#e0a826', '#6c9c3d', '#d96c1e'];
    for (let k = 0; k < 7; k++) { ctx.fillStyle = fc[(k + i) % 4]; ctx.beginPath(); ctx.arc(sx - 16 + k * 5.4, y0 - 21 - (k % 2) * 3, 3.2, 0, TAU); ctx.fill(); }
  }
  // bunting
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 8, top + 80); ctx.quadraticCurveTo(ax, top + 104, x + w - 8, top + 80); ctx.stroke();
  const cl = ['#cc0000', '#ffffff', '#006600', '#f2b705'];
  for (let i = 0; i < 18; i++) { const f = (i + 0.5) / 18, px = x + 8 + f * (w - 16), py = top + 80 + Math.sin(f * Math.PI) * 18 + 1 + Math.sin(t * 2 + i) * 0.8; ctx.fillStyle = cl[i % 4]; ctx.beginPath(); ctx.moveTo(px - 4, py); ctx.lineTo(px + 4, py); ctx.lineTo(px, py + 9); ctx.closePath(); ctx.fill(); }
  if (T.litP) lights.push([ax - 54, top + 52, 108, 22]);
}

function chai(ctx, b, x, y0, w, T, lights) {
  const top = y0 - b.h;
  ctx.fillStyle = '#2a1c12'; ctx.fillRect(x + 8, top + 30, w - 16, b.h - 30);
  ctx.fillStyle = T.litP ? T.lit : '#3b2a1c'; ctx.fillRect(x + 14, top + 44, w - 28, b.h - 54);
  if (T.litP) lights.push([x + 14, top + 44, w - 28, b.h - 54]);
  ctx.fillStyle = '#7a1f2a'; ctx.fillRect(x, top + 8, w, 26);                                          // carved wooden canopy
  ornament(ctx, x, top + 12, w, 18, '#e8c872', '#1f8a70', '#7a1f2a');
  ctx.fillStyle = '#5c3f25'; ctx.fillRect(x - 6, top, w + 12, 10);
  for (let i = 0; i < 5; i++) {                                                                        // painted columns
    const cx = x + 10 + i * ((w - 28) / 4);
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(cx, top + 34, 8, b.h - 34);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(cx, top + 34, 8, 5); ctx.fillStyle = '#1f8a70'; ctx.fillRect(cx, top + 48, 8, 3);
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ЧОЙХОНА', x + w / 2, top + 24);
}

function arch(ctx, b, x, y0, w, T) {
  const cx = x + w / 2, top = y0 - b.h;
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#8a5f0c'); g.addColorStop(0.3, '#ffd95a'); g.addColorStop(0.6, '#e0a826'); g.addColorStop(1, '#7a520a');
  ctx.fillStyle = '#e9e3d1'; ctx.fillRect(x - 10, y0 - 22, w + 20, 22);                                // plinth
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x + 40, y0 - 22); ctx.lineTo(x + 40, y0 - 150); ctx.bezierCurveTo(x + 40, top + 30, x + w - 40, top + 30, x + w - 40, y0 - 150); ctx.lineTo(x + w - 40, y0 - 22);
  ctx.lineTo(x + w - 62, y0 - 22); ctx.lineTo(x + w - 62, y0 - 150); ctx.bezierCurveTo(x + w - 62, top + 62, x + 62, top + 62, x + 62, y0 - 150); ctx.lineTo(x + 62, y0 - 22); ctx.closePath(); ctx.fill();
  // crown above the arch
  ctx.beginPath(); ctx.moveTo(cx - 34, top + 26); ctx.lineTo(cx - 34, top + 0); ctx.lineTo(cx - 17, top + 14); ctx.lineTo(cx, top - 8); ctx.lineTo(cx + 17, top + 14); ctx.lineTo(cx + 34, top + 0); ctx.lineTo(cx + 34, top + 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0392b'; for (const dx of [-17, 0, 17]) { ctx.beginPath(); ctx.arc(cx + dx, top + 18, 3, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.7; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.15 + i * 0.1167); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 52, top + 14 + Math.sin(a) * 40, 2.2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  // statue of the ruler
  ctx.fillStyle = g; ctx.fillRect(cx - 24, y0 - 70, 48, 48);
  ctx.beginPath(); ctx.moveTo(cx - 14, y0 - 70); ctx.lineTo(cx - 10, y0 - 130); ctx.lineTo(cx + 10, y0 - 130); ctx.lineTo(cx + 14, y0 - 70); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, y0 - 138, 10, 0, TAU); ctx.fill(); ctx.fillRect(cx - 9, y0 - 152, 18, 8);
  ctx.strokeStyle = '#8a5f0c'; ctx.lineWidth = 1; ctx.strokeRect(cx - 24, y0 - 70, 48, 48);
}

function flagpole(ctx, b, x, y0, w, T, lights, t) {
  const px = x + w / 2, top = y0 - b.h;
  const g = ctx.createLinearGradient(px - 3, 0, px + 3, 0);
  g.addColorStop(0, '#9aa0a8'); g.addColorStop(0.5, '#f0f2f4'); g.addColorStop(1, '#868c94');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(px - 3.5, y0); ctx.lineTo(px - 1.6, top); ctx.lineTo(px + 1.6, top); ctx.lineTo(px + 3.5, y0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b705'; ctx.beginPath(); ctx.arc(px, top - 2, 3, 0, TAU); ctx.fill();
  drawFlag(ctx, px + 1.6, top + 2, 190, 125, t);
  ctx.fillStyle = '#b9b5a8'; ctx.fillRect(px - 16, y0 - 8, 32, 8);
  if (T.litP) { ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(px, top - 12, 2.5, 0, TAU); ctx.fill(); lights.push([px - 2, top - 14, 4, 4]); }
}

/* -------------------------------------------------------------------- cover */
const COVER_SIZE = { car: [200, 56], van: [240, 100], crate: [90, 70], dumpster: [130, 70], wall: [280, 125], stall: [200, 55], tapchan: [230, 42] };

export class Cover {
  constructor(spec) {
    Object.assign(this, spec);
    const [bw, bh] = COVER_SIZE[spec.type], s = LANES[spec.lane].s;
    this.w = bw * s; this.h = bh * s; this.s = s;
    this.y = LANES[spec.lane].y;
    this.z = spec.lane + (spec.front ? 0.2 : 0);
    this.fruit = spec.fruit ?? (spec.x * 7 | 0) % 3;
  }
  contains(x, y) { return x >= this.x - this.w / 2 && x <= this.x + this.w / 2 && y >= this.y - this.h && y <= this.y; }

  draw(ctx, T) {
    const { x, y, w, h, type, s } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, w * 0.55, h * 0.1, 0, 0, TAU); ctx.fill();
    if (type === 'car') {
      const body = this.color || '#888';
      ctx.fillStyle = body; rr(ctx, x - w / 2, y - h * 0.64, w, h * 0.48, h * 0.1); ctx.fill();
      ctx.fillStyle = shade(body, 18);
      ctx.beginPath(); ctx.moveTo(x - w * 0.3, y - h * 0.62); ctx.lineTo(x - w * 0.2, y - h); ctx.lineTo(x + w * 0.2, y - h); ctx.lineTo(x + w * 0.32, y - h * 0.62); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1f2c38';
      ctx.beginPath(); ctx.moveTo(x - w * 0.26, y - h * 0.65); ctx.lineTo(x - w * 0.18, y - h * 0.94); ctx.lineTo(x - w * 0.02, y - h * 0.94); ctx.lineTo(x - w * 0.02, y - h * 0.65); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + w * 0.02, y - h * 0.65); ctx.lineTo(x + w * 0.02, y - h * 0.94); ctx.lineTo(x + w * 0.18, y - h * 0.94); ctx.lineTo(x + w * 0.28, y - h * 0.65); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(body, -35); ctx.fillRect(x - w / 2, y - h * 0.3, w, h * 0.04); ctx.fillRect(x - w * 0.03, y - h * 0.94, w * 0.02, h * 0.3);
      ctx.fillStyle = '#fff3b0'; ctx.fillRect(x + w / 2 - w * 0.03, y - h * 0.5, w * 0.03, h * 0.1);
      ctx.fillStyle = '#c0392b'; ctx.fillRect(x - w / 2, y - h * 0.5, w * 0.025, h * 0.1);
      ctx.fillStyle = '#bbb'; ctx.fillRect(x - w / 2 - w * 0.01, y - h * 0.2, w * 0.06, h * 0.05); ctx.fillRect(x + w / 2 - w * 0.05, y - h * 0.2, w * 0.06, h * 0.05);
      if (this.taxi) { ctx.fillStyle = '#f2c500'; ctx.fillRect(x - w * 0.08, y - h * 1.1, w * 0.16, h * 0.1); ctx.fillStyle = '#000'; ctx.font = `bold ${h * 0.09}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('ТАКСӢ', x, y - h * 1.02); }
      for (const wx of [-0.3, 0.3]) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + wx * w, y - h * 0.16, h * 0.17, 0, TAU); ctx.fill(); ctx.fillStyle = '#aaa'; ctx.beginPath(); ctx.arc(x + wx * w, y - h * 0.16, h * 0.08, 0, TAU); ctx.fill(); }
    } else if (type === 'van') {
      const body = this.color || '#ddd';
      ctx.fillStyle = body; rr(ctx, x - w / 2, y - h * 0.9, w, h * 0.78, h * 0.09); ctx.fill();
      ctx.fillStyle = shade(body, -25); ctx.fillRect(x - w / 2, y - h * 0.34, w, h * 0.07);
      ctx.fillStyle = '#1f2c38'; ctx.beginPath(); ctx.moveTo(x + w * 0.3, y - h * 0.82); ctx.lineTo(x + w * 0.49, y - h * 0.82); ctx.lineTo(x + w * 0.49, y - h * 0.5); ctx.lineTo(x + w * 0.3, y - h * 0.5); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 4; i++) {
        const wx = x - w * 0.46 + i * w * 0.19;
        ctx.fillStyle = '#26323e'; ctx.fillRect(wx, y - h * 0.8, w * 0.16, h * 0.3);
        ctx.fillStyle = '#3d2f26'; ctx.beginPath(); ctx.arc(wx + w * 0.08, y - h * 0.62, h * 0.055, 0, TAU); ctx.fill();   // passenger heads
      }
      ctx.fillStyle = '#f2c500'; ctx.fillRect(x + w * 0.31, y - h * 0.97, w * 0.14, h * 0.09);
      ctx.fillStyle = '#000'; ctx.font = `bold ${h * 0.08}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('№ 14', x + w * 0.38, y - h * 0.9);
      ctx.fillStyle = '#fff3b0'; ctx.fillRect(x + w / 2 - w * 0.025, y - h * 0.3, w * 0.025, h * 0.1);
      ctx.fillStyle = '#c0392b'; ctx.fillRect(x - w / 2, y - h * 0.3, w * 0.02, h * 0.1);
      for (const wx of [-0.3, 0.3]) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + wx * w, y - h * 0.12, h * 0.15, 0, TAU); ctx.fill(); ctx.fillStyle = '#aaa'; ctx.beginPath(); ctx.arc(x + wx * w, y - h * 0.12, h * 0.07, 0, TAU); ctx.fill(); }
    } else if (type === 'crate') {
      ctx.fillStyle = '#9b7545'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.strokeStyle = '#5d4524'; ctx.lineWidth = Math.max(1.2, h * 0.04);
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2, y - h + i * h / 4); ctx.lineTo(x + w / 2, y - h + i * h / 4); ctx.stroke(); }
      ctx.strokeRect(x - w / 2, y - h, w, h);
      const cl = [['#b3121a', '#8a0c12'], ['#d9c24a', '#b3a02a'], ['#7a4f9a', '#5a3a78']][this.fruit % 3];
      for (let i = 0; i < 5; i++) { ctx.fillStyle = cl[i % 2]; ctx.beginPath(); ctx.arc(x - w * 0.36 + i * w * 0.18, y - h - h * 0.05, h * 0.14, 0, TAU); ctx.fill(); }
    } else if (type === 'dumpster') {
      ctx.fillStyle = '#2f5d46'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = '#244a37'; ctx.fillRect(x - w / 2 - 3, y - h - h * 0.12, w + 6, h * 0.16);
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; for (let i = 1; i < 5; i++) ctx.fillRect(x - w / 2 + i * w / 5, y - h, 1.5, h);
    } else if (type === 'wall') {
      ctx.fillStyle = '#b4ad9b'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = '#9a9382'; ctx.fillRect(x - w / 2 - 4, y - h - 8, w + 8, 10);
      // geometric lattice relief typical of Central Asian fences
      ctx.strokeStyle = 'rgba(70,60,45,0.45)'; ctx.lineWidth = 1.4;
      const n = Math.round(w / (h * 0.28));
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        const cx = x - w / 2 + (i + 0.5) * w / n, cy = y - h * 0.8 + j * h * 0.28, rr2 = h * 0.1;
        ctx.beginPath(); ctx.moveTo(cx, cy - rr2); ctx.lineTo(cx + rr2, cy); ctx.lineTo(cx, cy + rr2); ctx.lineTo(cx - rr2, cy); ctx.closePath(); ctx.stroke();
      }
    } else if (type === 'stall') {
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x - w / 2, y - h, w, h * 0.22);
      const fruits = ['#b3121a', '#e0a826', '#6c9c3d', '#7a4f9a', '#d96c1e'];
      for (let i = 0; i < 9; i++) { ctx.fillStyle = fruits[(i + this.fruit) % 5]; ctx.beginPath(); ctx.arc(x - w * 0.42 + i * w * 0.105, y - h - h * 0.06 - (i % 2) * h * 0.06, h * 0.13, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#c9a66b'; ctx.fillRect(x + w * 0.2, y - h - h * 0.22, w * 0.18, h * 0.22);       // dried fruit / nuts
      // striped awning and poles
      ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x - w / 2, y - 125 * s, 3 * s, 125 * s - h); ctx.fillRect(x + w / 2 - 3 * s, y - 125 * s, 3 * s, 125 * s - h);
      const cols = [this.awn || '#c0392b', '#f4f1e6'], n = 10;
      for (let i = 0; i < n; i++) { ctx.fillStyle = cols[i % 2]; ctx.beginPath(); ctx.moveTo(x - w / 2 - 8 * s + i * (w + 16 * s) / n, y - 125 * s); ctx.lineTo(x - w / 2 - 8 * s + (i + 1) * (w + 16 * s) / n, y - 125 * s); ctx.lineTo(x - w / 2 - 14 * s + (i + 1) * (w + 28 * s) / n, y - 104 * s); ctx.lineTo(x - w / 2 - 14 * s + i * (w + 28 * s) / n, y - 104 * s); ctx.closePath(); ctx.fill(); }
    } else if (type === 'tapchan') {
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = '#4a3220'; ctx.fillRect(x - w / 2, y - h, w, h * 0.12); for (const px of [-0.45, 0.45]) ctx.fillRect(x + px * w - 3, y - h, 6, h);
      ornament(ctx, x - w / 2 + 4, y - h - h * 0.2, w - 8, h * 0.22, '#e8c872', '#1f8a70', '#9b1c28');   // carpet
      ctx.fillStyle = '#e8c872'; ctx.beginPath(); ctx.ellipse(x - w * 0.25, y - h * 1.5, h * 0.18, h * 0.25, 0, 0, TAU); ctx.fill();   // samovar
      ctx.fillStyle = '#3a8fb7'; rr(ctx, x - w * 0.02, y - h * 1.5, h * 0.35, h * 0.35, 4); ctx.fill();     // teapot
      ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.ellipse(x + w * 0.28, y - h * 1.28, h * 0.28, h * 0.08, 0, 0, TAU); ctx.fill(); // nan
      ctx.fillStyle = '#c0392b'; ctx.fillRect(x + w * 0.1, y - h * 1.35, h * 0.3, h * 0.15);
    }
    if (T.ovl && type !== 'stall') { /* tint is applied globally later */ }
    ctx.restore();
  }
}

/* --------------------------------------------------------------- scenery */
export class Scenery {
  constructor(m, seed) {
    const r = rng(seed);
    this.T = THEMES[m.theme]; this.m = m; this.t = 0;
    const T = this.T, district = m.district || 'bazaar', gorge = district === 'gorge';
    // mountain layers (parallax factor, base, amp, snow line)
    const cfg = gorge
      ? [[0.35, 500, 330, 330], [0.2, 560, 230, 380], [0.1, 600, 110, 0]]
      : [[0.35, 470, 230, 345], [0.2, 545, 140, 400], [0.1, 598, 70, 0]];
    this.mtn = cfg.map(([f, base, amp, snowY], i) => {
      const ridge = makeRidge(r, base, amp, -900, WORLD_W + 900, 10);
      return { f, base, amp, snowY, ridge, snow: snowY ? makeSnow(r, ridge, snowY) : null, i };
    });
    // far city silhouette
    this.farCity = new Path2D();
    this.farCity.moveTo(-200, GROUND_TOP + 5);
    for (let x = -200; x < WORLD_W + 200;) {
      const w = 36 + r() * 60, h = 25 + r() * 80;
      this.farCity.lineTo(x, GROUND_TOP - h); this.farCity.lineTo(x + w, GROUND_TOP - h); this.farCity.lineTo(x + w, GROUND_TOP + 5);
      if (r() < 0.07) { const mh = 150 + r() * 60; this.farCity.moveTo(x + w * 0.45, GROUND_TOP - h); this.farCity.lineTo(x + w * 0.5, GROUND_TOP - mh); this.farCity.lineTo(x + w * 0.55, GROUND_TOP - h); this.farCity.moveTo(x + w, GROUND_TOP + 5); }
      x += w;
    }
    this.farCity.lineTo(WORLD_W + 200, GROUND_TOP + 5); this.farCity.closePath();
    this.tower = { x: 2650 + r() * 200 };     // glass business tower far away
    // buildings
    this.bld = [];
    const seq = SEQ[district];
    let x = -70, i = 0;
    while (x < WORLD_W + 60) {
      const type = seq[i % seq.length];
      const b = makeBuilding(type, x, r, T);
      this.bld.push(b);
      x += b.w + (type === 'flag' ? 0 : 6 + r() * 26); i++;
    }
    // clouds, birds, leaves, dust
    this.clouds = Array.from({ length: 7 }, () => ({ x: r() * WORLD_W, y: 150 + r() * 220, s: 0.7 + r() * 1.2 }));
    this.birds = Array.from({ length: 4 }, () => ({ x: r() * WORLD_W, y: 200 + r() * 160, v: 18 + r() * 14, n: 3 + Math.floor(r() * 3), ph: r() * 6 }));
    this.leaves = Array.from({ length: 160 }, () => ({ x: r() * WORLD_W, y: GROUND_TOP + 8 + r() * 230, c: T.leaf[Math.floor(r() * 3)], s: 1.5 + r() * 2.5 }));
    this.motes = Array.from({ length: 70 }, () => ({ x: r() * WORLD_W, y: 330 + r() * 480, s: 0.8 + r() * 1.6, sp: 4 + r() * 8, ph: r() * 6 }));
    this.trees = [];
    for (let k = 0; k < 11; k++) this.trees.push({ x: 120 + k * 290 + r() * 120, type: gorge || r() < 0.6 ? (r() < 0.55 ? 'poplar' : 'chinar') : 'chinar', sz: 0.85 + r() * 0.4, seed: r() * 100 });
    this.poles = Array.from({ length: 9 }, (_, k) => ({ x: 80 + k * 400 + r() * 60 }));
    this.lamps = Array.from({ length: 9 }, (_, k) => ({ x: 200 + k * 380 + r() * 80, lane: 1 + (r() < 0.3 ? 1 : 0) }));
    this.glow = null;
    this.lights = [];
    this.stars = Array.from({ length: 110 }, () => ({ x: r() * WORLD_W, y: 20 + r() * 330, s: 0.8 + r() * 1.4 }));
    this.sunX = 900 + r() * 500;
  }

  glowSprite() {
    if (this.glow) return this.glow;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,230,160,0.95)'); gr.addColorStop(0.35, 'rgba(255,200,110,0.35)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (this.glow = c);
  }

  /* backdrop: sky, mountains, city, ground */
  drawBack(ctx, v, t, windV) {
    this.t = t; this.lights = [];
    const T = this.T, cx = v.cx, W = { lights: this.lights, t, wind: windV };
    const par = f => (cx - WORLD_W / 2) * f;
    // sky
    const g = ctx.createLinearGradient(0, v.y0, 0, GROUND_TOP);
    g.addColorStop(0, T.skyA); g.addColorStop(1, T.skyB);
    ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, v.y0 - 20, v.x1 - v.x0 + 40, GROUND_TOP - v.y0 + 40);
    ctx.save(); ctx.translate(par(0.35), 0);
    if (T.stars) { ctx.fillStyle = '#fff'; for (const s of this.stars) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.x); ctx.fillRect(s.x, s.y, s.s, s.s); } ctx.globalAlpha = 1; }
    // sun / moon
    const night = this.m.theme === 'night', dusk = this.m.theme === 'dusk';
    const sx = this.sunX, sy = night ? 220 : dusk ? 470 : 250, sr = night ? 20 : 34;
    const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr * 6);
    sg.addColorStop(0, night ? 'rgba(200,215,255,0.5)' : dusk ? 'rgba(255,170,90,0.7)' : 'rgba(255,248,215,0.8)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(sx - sr * 6, sy - sr * 6, sr * 12, sr * 12);
    ctx.fillStyle = night ? '#e8eefc' : dusk ? '#ffd9a0' : '#fffbe6'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
    if (night) { ctx.fillStyle = 'rgba(120,130,160,0.35)'; for (const [dx, dy, rr2] of [[-6, -4, 5], [5, 5, 4], [3, -8, 3]]) { ctx.beginPath(); ctx.arc(sx + dx, sy + dy, rr2, 0, TAU); ctx.fill(); } }
    // clouds
    ctx.fillStyle = night ? 'rgba(60,75,110,0.35)' : dusk ? 'rgba(255,200,170,0.5)' : 'rgba(255,255,255,0.75)';
    for (const c of this.clouds) {
      const px = ((c.x + t * 3 * c.s) % (WORLD_W + 600)) - 300;
      for (const [dx, dy, rr2] of [[0, 0, 22], [24, 6, 26], [52, 2, 20], [-24, 8, 18], [78, 9, 14]]) { ctx.beginPath(); ctx.ellipse(px + dx * c.s, c.y + dy * c.s, rr2 * c.s * 1.5, rr2 * c.s * 0.7, 0, 0, TAU); ctx.fill(); }
    }
    // birds
    ctx.strokeStyle = night ? 'rgba(0,0,0,0)' : '#2a2a2a'; ctx.lineWidth = 1.3;
    for (const f of this.birds) for (let k = 0; k < f.n; k++) {
      const bx = ((f.x + t * f.v + k * 22) % (WORLD_W + 400)) - 200, by = f.y + Math.sin(t * 0.7 + k) * 14 + k * 6, fl = Math.sin(t * 9 + k + f.ph) * 5;
      ctx.beginPath(); ctx.moveTo(bx - 7, by - fl); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by); ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by - fl); ctx.stroke();
    }
    ctx.restore();

    // mountains: far snowy range, middle range, tawny foothills (parallax)
    for (const mt of this.mtn) {
      ctx.save(); ctx.translate(par(mt.f), 0);
      const top = mt.base - mt.amp, grd = ctx.createLinearGradient(0, top, 0, mt.base + 40);
      const col = mt.i === 2 ? [T.hills, T.hills] : mt.i === 1 ? T.rock2 : T.rock;
      grd.addColorStop(0, col[0]); grd.addColorStop(1, col[1]);
      ctx.fillStyle = grd; ctx.fill(mt.ridge.fill);
      ctx.strokeStyle = 'rgba(30,20,10,0.16)'; ctx.lineWidth = 2; ctx.stroke(mt.ridge.gul);
      if (mt.snow) { ctx.save(); ctx.clip(mt.ridge.fill); const sg2 = ctx.createLinearGradient(0, top, 0, mt.snowY + 30); sg2.addColorStop(0, T.snow); sg2.addColorStop(1, 'rgba(255,255,255,0.3)'); ctx.fillStyle = sg2; ctx.fill(mt.snow); ctx.restore(); }
      // atmospheric haze toward the base
      const hz = ctx.createLinearGradient(0, mt.base - mt.amp * 0.4, 0, mt.base + 30);
      hz.addColorStop(0, `rgba(${T.haze},0)`); hz.addColorStop(1, `rgba(${T.haze},${mt.i === 0 ? 0.75 : mt.i === 1 ? 0.5 : 0.25})`);
      ctx.fillStyle = hz; ctx.fill(mt.ridge.fill);
      ctx.restore();
    }
    // far city + glass tower
    ctx.fillStyle = T.far; ctx.globalAlpha = 0.85; ctx.fill(this.farCity); ctx.globalAlpha = 1;
    const tw = this.tower.x;
    ctx.fillStyle = shade(T.far, 10); ctx.fillRect(tw, GROUND_TOP - 230, 34, 232);
    ctx.fillStyle = T.litP ? T.lit : T.glass; for (let i = 0; i < 18; i++) if (!T.litP || i % 3) ctx.fillRect(tw + 4, GROUND_TOP - 224 + i * 12, 26, 6);
    // buildings
    for (const b of this.bld) { if (b.x > v.x1 + 40 || b.x + b.w < v.x0 - 40) continue; drawBuilding(ctx, b, T, W); }
    // utility wires between poles
    ctx.strokeStyle = 'rgba(20,20,20,0.7)'; ctx.lineWidth = 1;
    for (let i = 0; i < this.poles.length - 1; i++) for (const dy of [0, 7]) {
      const a = this.poles[i], b = this.poles[i + 1], y1 = GROUND_TOP + 8 - 108 + dy;
      ctx.beginPath(); ctx.moveTo(a.x, y1); ctx.quadraticCurveTo((a.x + b.x) / 2, y1 + 22, b.x, y1); ctx.stroke();
    }
    this.drawGround(ctx, v, T);
  }

  drawGround(ctx, v, T) {
    const y0 = GROUND_TOP, x0 = v.x0 - 20, wd = v.x1 - v.x0 + 40;
    ctx.fillStyle = T.walk; ctx.fillRect(x0, y0, wd, 80);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1;
    for (let x = Math.floor(x0 / 40) * 40; x < v.x1 + 20; x += 40) { ctx.beginPath(); ctx.moveTo(x, y0 + 4); ctx.lineTo(x, y0 + 76); ctx.stroke(); }
    for (let yy = y0 + 28; yy < y0 + 80; yy += 28) { ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + wd, yy); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0, y0 + 76, wd, 5);
    // irrigation canal (aryk)
    ctx.fillStyle = '#8b887c'; ctx.fillRect(x0, y0 + 81, wd, 3);
    const wg = ctx.createLinearGradient(0, y0 + 84, 0, y0 + 92); wg.addColorStop(0, '#3e6b7d'); wg.addColorStop(1, '#2a4a58');
    ctx.fillStyle = wg; ctx.fillRect(x0, y0 + 84, wd, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let x = Math.floor(x0 / 30) * 30; x < v.x1; x += 30) ctx.fillRect(x + Math.sin(this.t * 2 + x) * 4, y0 + 86, 9, 1.2);
    ctx.fillStyle = '#8b887c'; ctx.fillRect(x0, y0 + 92, wd, 3);
    // road
    ctx.fillStyle = T.road; ctx.fillRect(x0, y0 + 95, wd, 1700);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = Math.floor(x0 / 170) * 170; x < v.x1; x += 170) { ctx.beginPath(); ctx.ellipse(x + 40, y0 + 150 + (x % 3) * 20, 34, 5, 0, 0, TAU); ctx.fill(); }   // patches
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (let x = Math.floor(x0 / 120) * 120; x < v.x1; x += 120) ctx.fillRect(x, 785, 60, 5);
    for (const zx of [1050, 2450]) {                                                                    // zebra crossings
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; for (let i = 0; i < 6; i++) ctx.fillRect(zx + i * 14, 706, 8, 150);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (const mx of [400, 1700, 2900]) { ctx.beginPath(); ctx.ellipse(mx, 880, 14, 3.5, 0, 0, TAU); ctx.fill(); }   // manholes
    // fallen autumn leaves
    for (const l of this.leaves) { if (l.x < v.x0 - 10 || l.x > v.x1 + 10) continue; ctx.fillStyle = l.c; ctx.fillRect(l.x, l.y, l.s, l.s * 0.7); }
  }

  /* z-sorted decor (trees, poles, lamps) */
  decor() {
    const out = [];
    for (const tr of this.trees) out.push({ z: -0.6, d: ctx => this.drawTree(ctx, tr) });
    for (const p of this.poles) out.push({ z: -0.5, d: ctx => this.drawPole(ctx, p) });
    for (const l of this.lamps) out.push({ z: l.lane - 0.3, d: ctx => this.drawLamp(ctx, l) });
    return out;
  }

  drawTree(ctx, tr) {
    const T = this.T, y = GROUND_TOP + 32, sway = Math.sin(this.t * 0.8 + tr.seed) * (1.2 + Math.abs(this.m.wind) * 0.8);
    ctx.save(); ctx.translate(tr.x, y); ctx.scale(tr.sz, tr.sz);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 55, 6, 0, 0, TAU); ctx.fill();
    if (tr.type === 'poplar') {
      ctx.fillStyle = '#6a5a48'; ctx.fillRect(-3, -50, 6, 50);
      const r = rng(Math.floor(tr.seed * 100));
      for (let i = 0; i < 16; i++) { const f = i / 15, yy = -50 - f * 230, rw = 26 * Math.sin(Math.PI * Math.pow(f, 0.7)) + 6; ctx.fillStyle = T.leaf[i % 3]; ctx.beginPath(); ctx.ellipse(sway * f + (r() - 0.5) * 4, yy, rw * 0.62, 20, 0, 0, TAU); ctx.fill(); }
    } else { // plane tree (chinar): pale mottled trunk, wide crown
      ctx.fillStyle = '#9a9384'; ctx.fillRect(-8, -90, 16, 90);
      ctx.fillStyle = '#7a7466'; for (let i = 0; i < 6; i++) ctx.fillRect(-8 + (i * 5) % 14, -88 + i * 14, 5, 7);
      ctx.strokeStyle = '#8a8374'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(-34, -125); ctx.moveTo(0, -85); ctx.lineTo(36, -130); ctx.stroke();
      const r = rng(Math.floor(tr.seed * 100));
      for (let i = 0; i < 13; i++) { const a = r() * TAU, d = r() * 62; ctx.fillStyle = T.leaf[i % 3]; ctx.beginPath(); ctx.arc(Math.cos(a) * d + sway, -150 + Math.sin(a) * d * 0.55, 26 + r() * 14, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(sway, -118, 70, 16, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  drawPole(ctx, p) {
    const y = GROUND_TOP + 8;
    ctx.fillStyle = '#6f6a60'; ctx.fillRect(p.x - 3, y - 125, 6, 125);
    ctx.fillStyle = '#4a4640'; ctx.fillRect(p.x - 18, y - 110, 36, 3); ctx.fillRect(p.x - 14, y - 103, 28, 3);
    ctx.fillStyle = '#cfd3d8'; for (const dx of [-16, 16, -12, 12]) ctx.fillRect(p.x + dx - 1, y - 114, 2, 4);
  }

  drawLamp(ctx, l) {
    const s = LANES[l.lane].s, y = LANES[l.lane].y, h = 170 * s;
    ctx.fillStyle = '#2b2d33'; ctx.fillRect(l.x - 2 * s, y - h, 4 * s, h);
    ctx.fillRect(l.x - 2 * s, y - h, 26 * s, 4 * s);
    ctx.fillStyle = this.T.lamps ? '#fff1c0' : '#d8d8d8'; ctx.fillRect(l.x + 14 * s, y - h + 4 * s, 12 * s, 4 * s);
    if (this.T.lamps) this.lights.push({ glow: [l.x + 20 * s, y - h + 8 * s, 70 * s] });
  }

  /* overlays drawn after all objects: lighting, haze, dust */
  drawFront(ctx, v, t) {
    const T = this.T;
    if (T.ovl) { ctx.fillStyle = T.ovl; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    // light sources shine through the darkness
    const gl = this.glowSprite();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of this.lights) {
      if (l.glow) { const [gx, gy, gr] = l.glow; ctx.globalAlpha = 0.85; ctx.drawImage(gl, gx - gr, gy - gr, gr * 2, gr * 2); }
      else if (T.litP) { ctx.globalAlpha = 0.55; ctx.fillStyle = T.lit; ctx.fillRect(l[0], l[1], l[2], l[3]); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // floating dust in the sunlight
    ctx.fillStyle = `rgba(${T.dust},0.5)`;
    for (const m of this.motes) {
      const px = ((m.x + t * m.sp * (1 + Math.abs(this.m.wind))) % WORLD_W), py = m.y + Math.sin(t * 0.6 + m.ph) * 10;
      if (px < v.x0 || px > v.x1 || py < v.y0 || py > v.y1) continue;
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t + m.ph); ctx.beginPath(); ctx.arc(px, py, m.s, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
