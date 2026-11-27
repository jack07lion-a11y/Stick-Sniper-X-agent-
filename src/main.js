// Menus, save data and screen flow.
import { MISSIONS, UPGRADES, defaultSave } from './config.js';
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
    <div class="sub">One shot. One target. No witnesses.</div>
    <div class="col">
      <button class="btn pri" id="play">PLAY</button>
      <button class="btn" id="ups">UPGRADES</button>
      <button class="btn" id="how">HOW TO PLAY</button>
      <div class="center money">$${save.money}</div>
    </div></div>`);
  q('play').onclick = missionList; q('ups').onclick = upgradeScreen; q('how').onclick = howTo;
}

function howTo() {
  show(`<div class="wrap"><h2>How to play</h2>
    <div class="card"><div class="d" style="font-size:15px;line-height:1.6">
    <b>Aim:</b> drag on screen (or WASD / arrow keys).<br>
    <b>Zoom:</b> ＋ / － buttons, mouse wheel, or Q / E.<br>
    <b>Hold breath:</b> hold the wave button or Shift. It steadies the scope, but the air runs out.<br>
    <b>Fire:</b> ◎ button or Space. Bolt action: wait between shots. <b>Reload:</b> ⟳ or R.<br>
    <b>Range &amp; wind:</b> the range to whatever is under the crosshair is shown on the left of the scope. Wind pushes the bullet sideways and distance drops it, so compensate.<br>
    <b>Headshots</b> kill instantly. Cover blocks bullets.<br>
    <b>Detection:</b> guards who see a kill or hear a shot sound the alarm. The bar fills, and at 100% the mission is lost. Suppressors help. Civilians flee. Kill a civilian and some missions fail.</div></div>
    <div class="col"><button class="btn" id="back">BACK</button></div></div>`);
  q('back').onclick = mainMenu;
}

function missionList() {
  show(`<div class="wrap"><div class="top"><h2>Missions</h2><span class="money">$${save.money}</span></div>
    ${MISSIONS.map(m => `<div class="card"><div><div class="t">${m.id}. ${m.name}</div>
      <div class="d">${unlocked(m) ? 'Reward $' + m.reward : 'Locked: finish the previous mission'}</div></div>
      <div><div class="stars">${starStr(save.stars[m.id] || 0)}</div>
      <button class="btn" data-m="${m.id}" ${unlocked(m) ? '' : 'disabled'}>GO</button></div></div>`).join('')}
    <div class="col"><button class="btn" id="back">BACK</button></div></div>`);
  screen.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => briefing(MISSIONS[b.dataset.m - 1]); });
  q('back').onclick = mainMenu;
}

function briefing(m) {
  const mm = String(m.time % 60).padStart(2, '0');
  show(`<div class="wrap"><h2>${m.id}. ${m.name}</h2>
    <div class="card" style="display:block"><div class="d" style="font-size:16px;color:#ddd;line-height:1.5">${m.brief}</div>
    <div class="d" style="margin-top:10px">Time ${Math.floor(m.time / 60)}:${mm} · Ammo ${m.ammo} · Wind ${Math.abs(m.wind)} ${m.wind < 0 ? '←' : m.wind > 0 ? '→' : ''}${m.noCivilian ? ' · No civilian casualties' : ''}</div></div>
    <div class="col"><button class="btn pri" id="go">START MISSION</button><button class="btn" id="back">BACK</button></div></div>`);
  q('go').onclick = () => startMission(m);
  q('back').onclick = missionList;
}

function startMission(m) { hide(); game.start(m, save.up); }

function pauseScreen() {
  show(`<div class="wrap"><h1 style="margin-top:12vh">PAUSED</h1>
    <div class="col"><button class="btn pri" id="res">RESUME</button><button class="btn" id="re">RESTART</button><button class="btn" id="quit">QUIT</button></div></div>`);
  q('res').onclick = () => { game.pause(false); hide(); };
  q('re').onclick = () => startMission(game.m);
  q('quit').onclick = missionList;
}

function upgradeScreen() {
  show(`<div class="wrap"><div class="top"><h2>Upgrades</h2><span class="money">$${save.money}</span></div>
    ${Object.entries(UPGRADES).map(([k, u]) => {
      const l = save.up[k], maxed = l >= u.max, cost = u.cost(l);
      return `<div class="card"><div><div class="t">${u.name} <span class="stars">${'■'.repeat(l)}${'□'.repeat(u.max - l)}</span></div><div class="d">${u.desc}</div></div>
        <button class="btn" data-u="${k}" ${maxed || save.money < cost ? 'disabled' : ''}>${maxed ? 'MAX' : '$' + cost}</button></div>`;
    }).join('')}
    <div class="col"><button class="btn" id="back">BACK</button></div></div>`);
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
  show(`<div class="wrap center"><h1 style="margin-top:8vh;font-size:clamp(28px,7vw,44px)">${r.win ? 'MISSION COMPLETE' : 'MISSION FAILED'}</h1>
    <div class="sub">${r.reason}</div>
    ${r.win ? `<div class="stars" style="font-size:40px">${starStr(r.stars)}</div>
      <div class="card" style="display:block;margin:20px 0"><div>Shots: ${r.shots} (par ${r.mission.par}) · Headshots: ${r.heads} · Time: ${r.time}s</div>
      <div class="money" style="margin-top:8px">+$${r.money}</div></div>` : ''}
    <div class="col">
      ${r.win && next ? '<button class="btn pri" id="next">NEXT MISSION</button>' : ''}
      <button class="btn ${r.win ? '' : 'pri'}" id="retry">${r.win ? 'REPLAY' : 'RETRY'}</button>
      <button class="btn" id="ups">UPGRADES</button>
      <button class="btn" id="menu">MENU</button>
    </div></div>`);
  if (r.win && next) q('next').onclick = () => briefing(next);
  q('retry').onclick = () => startMission(r.mission);
  q('ups').onclick = upgradeScreen;
  q('menu').onclick = mainMenu;
}

window.__game = game;
mainMenu();
