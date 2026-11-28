// Menus, save data and screen flow.
import { MISSIONS, UPGRADES, RIFLES, TXT, defaultSave } from './config.js';
import { sfx, initAudio } from './audio.js';
import { Game } from './game.js';

const KEY = 'stick-sniper-x-agent-save-v1';
let save;
try {
  save = { ...defaultSave(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  save.up = { ...defaultSave().up, ...save.up };
} catch (e) { save = defaultSave(); }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };

const screen = document.getElementById('screen');
const show = html => { screen.innerHTML = html; screen.classList.remove('hidden'); screen.scrollTop = 0; };
const hide = () => screen.classList.add('hidden');
const q = id => screen.querySelector('#' + id);
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const unlocked = m => m.id === 1 || (save.stars[m.id - 1] || 0) > 0;

const game = new Game(document.getElementById('c'), onEnd);
game.togglePause = () => {
  if (game.state === 'play') { game.pause(true); pauseScreen(); }
  else if (game.state === 'paused') { game.pause(false); hide(); }
};
document.getElementById('btnMenu').addEventListener('click', () => game.togglePause());

function mainMenu() {
  game.stop();
  show(`<div class="wrap">
    <h1>STICK SNIPER <b>X</b> AGENT</h1>
    <div class="sub">${TXT.sub}</div>
    <div class="col">
      <button class="btn pri" id="play">${TXT.play}</button>
      <button class="btn" id="ups">${TXT.upgrades}</button>
      <button class="btn" id="rif">${TXT.rifle}</button>
      <button class="btn" id="how">${TXT.how}</button>
      <div class="center money">$${save.money}</div>
    </div></div>`);
  q('play').onclick = missionList; q('ups').onclick = upgradeScreen; q('rif').onclick = rifleScreen; q('how').onclick = howTo;
}

function howTo() {
  show(`<div class="wrap"><h2>${TXT.how}</h2>
    ${TXT.howList.map(([h, t]) => `<div class="card" style="display:block"><div class="t">${h}</div><div class="d" style="font-size:14px;line-height:1.55;color:#cfd3d8">${t}</div></div>`).join('')}
    <div class="col"><button class="btn" id="back">${TXT.back}</button></div></div>`);
  q('back').onclick = mainMenu;
}

function missionList() {
  show(`<div class="wrap"><div class="top"><h2>${TXT.missions}</h2><span class="money">$${save.money}</span></div>
    ${MISSIONS.map(m => `<div class="card"><div><div class="t">${m.id}. ${m.name}</div>
      <div class="d">${unlocked(m) ? TXT.reward + ': $' + m.reward : TXT.locked}</div></div>
      <div><div class="stars">${starStr(save.stars[m.id] || 0)}</div>
      <button class="btn" data-m="${m.id}" ${unlocked(m) ? '' : 'disabled'}>${TXT.go}</button></div></div>`).join('')}
    <div class="col"><button class="btn" id="back">${TXT.back}</button></div></div>`);
  screen.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => briefing(MISSIONS[b.dataset.m - 1]); });
  q('back').onclick = mainMenu;
}

function briefing(m) {
  const mm = String(m.time % 60).padStart(2, '0');
  show(`<div class="wrap"><h2>${m.id}. ${m.name}</h2>
    <div class="card" style="display:block"><div class="d" style="font-size:13px;color:#8fd3a6;letter-spacing:.06em">${TXT.radio}:</div>
    <div class="d" style="font-size:15px;color:#cfd3d8;line-height:1.5;font-style:italic">${m.story}</div></div>
    <div class="card" style="display:block"><div class="d" style="font-size:16px;color:#ddd;line-height:1.5">${m.brief}</div>
    <div class="d" style="margin-top:10px">${TXT.time} ${Math.floor(m.time / 60)}:${mm} · ${TXT.ammo} ${m.ammo} · ${TXT.wind} ${Math.abs(m.wind)} ${m.wind < 0 ? '←' : m.wind > 0 ? '→' : ''}${m.noCivilian ? ' · ' + TXT.noCiv : ''}</div></div>
    <div class="col"><button class="btn pri" id="go">${TXT.start}</button><button class="btn" id="back">${TXT.back}</button></div></div>`);
  q('go').onclick = () => startMission(m);
  q('back').onclick = missionList;
}

function startMission(m) { hide(); game.start(m, save.up, save.rifle); }

function pauseScreen() {
  show(`<div class="wrap"><h1 style="margin-top:12vh">${TXT.paused}</h1>
    <div class="col"><button class="btn pri" id="res">${TXT.resume}</button><button class="btn" id="re">${TXT.restart}</button><button class="btn" id="quit">${TXT.quit}</button></div></div>`);
  q('res').onclick = () => { game.pause(false); hide(); };
  q('re').onclick = () => startMission(game.m);
  q('quit').onclick = missionList;
}

function rifleScreen() {
  show(`<div class="wrap"><h2>${TXT.rifle}</h2>
    ${RIFLES.map(r => `<div class="card"><div><div class="t">${r.name}</div><div class="d">${r.desc}</div></div>
      <div style="display:flex;flex-direction:column;gap:6px"><button class="btn" data-l="${r.id}">▶ ${TXT.listen}</button>
      <button class="btn ${save.rifle === r.id ? '' : 'pri'}" data-r="${r.id}" ${save.rifle === r.id ? 'disabled' : ''}>${save.rifle === r.id ? TXT.picked : TXT.pick}</button></div></div>`).join('')}
    <div class="col"><button class="btn" id="back">${TXT.back}</button></div></div>`);
  screen.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { initAudio(); sfx.shot(b.dataset.l, false); sfx.bolt(b.dataset.l); }; });
  screen.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { save.rifle = b.dataset.r; persist(); rifleScreen(); }; });
  q('back').onclick = mainMenu;
}

function upgradeScreen() {
  show(`<div class="wrap"><div class="top"><h2>${TXT.upgrades}</h2><span class="money">$${save.money}</span></div>
    ${Object.entries(UPGRADES).map(([k, u]) => {
      const l = save.up[k], maxed = l >= u.max, cost = u.cost(l);
      return `<div class="card"><div><div class="t">${u.name} <span class="stars">${'■'.repeat(l)}${'□'.repeat(u.max - l)}</span></div><div class="d">${u.desc}</div></div>
        <button class="btn" data-u="${k}" ${maxed || save.money < cost ? 'disabled' : ''}>${maxed ? 'МАКС' : '$' + cost}</button></div>`;
    }).join('')}
    <div class="col"><button class="btn" id="back">${TXT.back}</button></div></div>`);
  screen.querySelectorAll('[data-u]').forEach(b => {
    b.onclick = () => {
      const k = b.dataset.u, u = UPGRADES[k], c = u.cost(save.up[k]);
      if (save.money >= c && save.up[k] < u.max) { save.money -= c; save.up[k]++; persist(); upgradeScreen(); }
    };
  });
  q('back').onclick = mainMenu;
}

function onEnd(r) {
  if (r.win) {
    save.money += r.money;
    save.stars[r.mission.id] = Math.max(save.stars[r.mission.id] || 0, r.stars);
    persist();
  }
  const next = MISSIONS[r.mission.id];
  show(`<div class="wrap center"><h1 style="margin-top:8vh;font-size:clamp(28px,7vw,44px)">${r.win ? TXT.done : TXT.failed}</h1>
    <div class="sub">${r.reason}</div>
    ${r.win ? `<div class="stars" style="font-size:40px">${starStr(r.stars)}</div>
      <div class="card" style="display:block;margin:20px 0"><div>${TXT.shots}: ${r.shots} (${TXT.par} ${r.mission.par}) · ${TXT.heads}: ${r.heads} · ${TXT.time}: ${r.time} ${TXT.secs}</div>
      <div class="money" style="margin-top:8px">+$${r.money}</div></div>` : ''}
    <div class="col">
      ${r.win && next ? '<button class="btn pri" id="next">${TXT.next}</button>' : ''}
      <button class="btn ${r.win ? '' : 'pri'}" id="retry">${r.win ? TXT.replay : TXT.retry}</button>
      <button class="btn" id="ups">${TXT.upgrades}</button>
      <button class="btn" id="menu">${TXT.menu}</button>
    </div></div>`);
  if (r.win && next) q('next').onclick = () => briefing(next);
  q('retry').onclick = () => startMission(r.mission);
  q('ups').onclick = upgradeScreen;
  q('menu').onclick = mainMenu;
}

addEventListener('pointerdown', () => initAudio(), { once: true });
window.__game = game;
mainMenu();
