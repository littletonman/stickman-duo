import { COLORS, CONTROLS, DEFENSE, KEY_GROUPS, OFFENSE, PICKUPS, icon } from './data.js';
import { Game } from './game.js';
import { createRenderer, drawPreview } from './render.js';

const $ = id => document.getElementById(id);
const loadouts = [
  {color: COLORS[0].value, weapon: OFFENSE[0], defense: DEFENSE[0]},
  {color: COLORS[1].value, weapon: OFFENSE[2], defense: DEFENSE[1]},
];
const actions = ['Move', 'Jump', 'Dodge', 'Attack', 'Defend', 'Super'];
const keyMarkup = (i, all = true) => KEY_GROUPS[i].map((keys, j) =>
  (all || j > 2) ? `<span class="key"><span>${keys.map(k => `<kbd>${k}</kbd>`).join('')}</span>${actions[j]}</span>` : '').join('');
const playerLabel = i => `<strong class="player-label p${i + 1}"><span>P${i + 1}</span> PLAYER ${i + 1}</strong>`;

$('loadouts').innerHTML = loadouts.map((p, i) => `
  <article id="player-${i}" class="loadout p${i + 1}" style="--player:${p.color}">
    <header class="player-head">${playerLabel(i)}<span>${i ? 'ARROWS + PUNCTUATION' : 'WASD + FGH'}</span></header>
    <div class="player-body">
      <div class="portrait">
        <canvas width="170" height="142" class="portrait-canvas" aria-hidden="true"></canvas>
        <div class="swatches" role="group" aria-label="Player ${i + 1} color">${COLORS.map(c =>
          `<button type="button" class="swatch" style="--swatch:${c.value}" aria-label="${c.name}" title="${c.name}" aria-pressed="${c.value === p.color}" data-color="${c.value}"></button>`).join('')}</div>
      </div>
      <div class="gear">
        <div class="gear-row">
          <span class="gear-icon weapon-icon"></span>
          <div class="gear-content"><label for="weapon-${i}">OFFENSE</label>
          <select id="weapon-${i}">${OFFENSE.map(w => `<option value="${w.id}" ${w === p.weapon ? 'selected' : ''}>${w.name}</option>`).join('')}</select></div>
          <span class="gear-tag weapon-tag"></span>
        </div>
        <div class="gear-row">
          <span class="gear-icon defense-icon"></span>
          <div class="gear-content"><label for="defense-${i}">DEFENSE</label>
          <select id="defense-${i}">${DEFENSE.map(w => `<option value="${w.id}" ${w === p.defense ? 'selected' : ''}>${w.name}</option>`).join('')}</select></div>
          <span class="gear-tag defense-tag"></span>
        </div>
        <div class="super-label">${icon('power', 14)} <span>SUPER</span> <strong></strong></div>
      </div>
    </div>
  </article>`).join('');
$('key-guide').innerHTML = loadouts.map((_, i) => `<div>${playerLabel(i)}<div class="keys">${keyMarkup(i)}</div></div>`).join('');
$('pickup-list').innerHTML = PICKUPS.map(type =>
  `<div><span style="color:${type.color}">${icon(type.icon)}</span><p><strong>${type.name}</strong><br>${type.description}</p></div>`).join('');

for (const [i, p] of loadouts.entries()) {
  const card = $(`player-${i}`);
  const canvas = card.querySelector('canvas');
  const refresh = () => {
    card.style.setProperty('--player', p.color);
    for (const [slot, object] of [['weapon', p.weapon], ['defense', p.defense]]) {
      card.querySelector(`.${slot}-icon`).innerHTML = icon(object.icon, 23);
      card.querySelector(`.${slot}-tag`).textContent = object.tag;
      $(`${slot}-${i}`).title = object.description;
    }
    card.querySelector('.super-label strong').textContent = p.weapon.super;
    for (const button of card.querySelectorAll('.swatch')) button.setAttribute('aria-pressed', button.dataset.color === p.color);
    drawPreview(canvas, p, i);
  };
  card.addEventListener('click', event => {
    const button = event.target.closest('.swatch');
    if (button) { p.color = button.dataset.color; refresh(); }
  });
  $(`weapon-${i}`).addEventListener('change', event => { p.weapon = OFFENSE.find(w => w.id === event.target.value); refresh(); });
  $(`defense-${i}`).addEventListener('change', event => { p.defense = DEFENSE.find(w => w.id === event.target.value); refresh(); });
  refresh();
}

const notes = {
  attack: [340, 158, .085, 'triangle', .035],
  hit: [173, 74, .15, 'square', .045],
  block: [430, 650, .13, 'triangle', .045],
  jump: [275, 460, .11, 'sine', .055],
  dash: [350, 95, .16, 'triangle', .04],
  pickup: [560, 1050, .23, 'sine', .075],
  drop: [460, 260, .18, 'sine', .055],
  super: [245, 910, .4, 'triangle', .075],
  fight: [329, 659, .27, 'triangle', .075],
  round: [580, 280, .45, 'sine', .09],
};
let sound;
let muted = false;
try { muted = localStorage.getItem('stickman-duo-muted') === 'true'; } catch {}
function unlockSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || muted) return;
  sound ??= new Audio();
  if (sound.state === 'suspended') void sound.resume().catch(() => {});
}
function play(name) {
  if (!sound || sound.state !== 'running' || muted) return;
  const [start, end, length, wave, volume] = notes[name];
  const now = sound.currentTime;
  const osc = sound.createOscillator();
  const amp = sound.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(start, now);
  osc.frequency.exponentialRampToValueAtTime(end, now + length);
  amp.gain.setValueAtTime(.001, now);
  amp.gain.exponentialRampToValueAtTime(volume, now + .012);
  amp.gain.exponentialRampToValueAtTime(.001, now + length);
  osc.connect(amp).connect(sound.destination);
  osc.start(now);
  osc.stop(now + length);
}
function refreshSound() {
  $('sound').innerHTML = `${icon(muted ? 'mute' : 'sound', 17)} <span>Sound ${muted ? 'off' : 'on'}</span>`;
  $('sound').setAttribute('aria-pressed', String(muted));
  $('sound').setAttribute('aria-label', 'Mute sound');
}
$('sound').addEventListener('click', () => {
  muted = !muted;
  try { localStorage.setItem('stickman-duo-muted', String(muted)); } catch {}
  refreshSound();
  unlockSound();
  play('pickup');
});
refreshSound();

const render = createRenderer($('stage'));
const input = {held: new Set(), pressed: new Set(), released: new Set()};
const gameKeys = new Set(CONTROLS.flatMap(Object.values));
const fixedStep = 1 / 120;
let game, lastTime = 0, accumulator = 0, paused = false, hud;
let roundLabel = '';

function clearInput() { for (const keys of Object.values(input)) keys.clear(); }

function startBattle() {
  unlockSound();
  game = new Game(loadouts, {emit: play});
  paused = false;
  roundLabel = '';
  accumulator = 0;
  clearInput();
  $('setup').hidden = true;
  $('battle').hidden = false;
  $('overlay').hidden = true;
  $('pause').disabled = false;
  $('pause').textContent = 'Ⅱ Pause';
  $('hud').innerHTML = `${loadouts.map((p, i) => `<div class="fighter-hud side-${i}" style="--player:${p.color}">
    <div class="health-heading"><strong>P${i + 1}</strong><span>${p.weapon.name}</span><b class="wins"></b></div>
    <div class="health-track"><i></i></div>
    <div class="meter-line"><div class="meter-track"><i></i></div><span class="meter-label">SUPER</span></div>
    <div class="buffs"></div>
  </div>`).join('')}<div class="round-number"></div>`;
  hud = [...$('hud').querySelectorAll('.fighter-hud')].map(side =>
    [...side.querySelectorAll('.health-track i, .wins, .meter-track i, .meter-label, .buffs')]);
  $('battle-keys').innerHTML = loadouts.map((p, i) => `<div style="--player:${p.color}">${playerLabel(i)}<div class="keys">${keyMarkup(i, false)}</div></div>`).join('');
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  window.scrollTo(0, 0);
  drawBattle();
}

function leaveBattle() {
  game = null;
  clearInput();
  $('battle').hidden = true;
  $('setup').hidden = false;
  $('start').focus({preventScroll: true});
  window.scrollTo(0, 0);
}

function showOverlay(isMatchOver) {
  $('overlay-kicker').textContent = isMatchOver ? 'MATCH COMPLETE' : 'TAKE A BREATHER';
  $('overlay-title').textContent = isMatchOver ? `PLAYER ${game.winner.i + 1} WINS!` : 'PAUSED';
  $('overlay-copy').textContent = isMatchOver ? `Final score · ${game.players.map(p => p.wins).join(' – ')}` : 'Press Esc or P to jump back in.';
  $('resume').textContent = isMatchOver ? 'Rematch' : 'Resume';
  $('overlay').hidden = false;
  $('resume').focus({preventScroll: true});
}

function togglePause() {
  if (!game || game.phase === 'over') return;
  clearInput();
  paused = !paused;
  $('pause').textContent = paused ? '▶ Resume' : 'Ⅱ Pause';
  if (paused) showOverlay(false);
  else { $('overlay').hidden = true; $('resume').blur(); unlockSound(); }
}

function drawBattle() {
  render(game);
  for (const [i, p] of game.players.entries()) {
    const [wins, health, meter, meterLabel, buffs] = hud[i];
    wins.textContent = '●'.repeat(p.wins) + '○'.repeat(2 - p.wins);
    health.style.width = `${p.health}%`;
    meter.style.width = `${p.meter}%`;
    meterLabel.textContent = p.meter >= 100 ? `READY · ${KEY_GROUPS[i][5][0]}` : 'SUPER';
    const active = PICKUPS.filter(type => p.buffs[type.id]).map(type => type.name);
    if (p.buffs.chill) active.push('Chilled');
    if (p.bubbleCooldown) active.push(p.bubble ? 'Bubble up' : `Bubble ${Math.ceil(p.bubbleCooldown)}s`);
    const status = active.join(' · ');
    if (buffs.textContent !== status) buffs.textContent = status;
  }
  $('hud').querySelector('.round-number').textContent = `ROUND ${game.round} / 3`;
  const text = game.phase === 'intro' ? (game.timer > .63 ? `ROUND ${game.round}` : 'FIGHT!')
    : game.phase === 'result' ? (game.winner ? `PLAYER ${game.winner.i + 1} TAKES IT` : 'DOUBLE K.O. · RETRY') : '';
  if (text !== roundLabel) { $('round-text').textContent = text; roundLabel = text; }
  const notice = game.phase === 'play' ? game.notice : null;
  $('stage').parentElement.dataset.notice = notice?.text ?? '';
  if (notice) $('stage').parentElement.style.setProperty('--notice', notice.color);
  if (game.phase === 'over' && $('overlay').hidden) {
    $('pause').disabled = true;
    showOverlay(true);
  }
}

function frame(now) {
  const delta = Math.min((now - lastTime) / 1000, .045);
  lastTime = now;
  if (game && !paused && game.phase !== 'over') {
    accumulator += delta;
    while (accumulator >= fixedStep) {
      game.step(fixedStep, input);
      input.pressed.clear();
      input.released.clear();
      accumulator -= fixedStep;
    }
    drawBattle();
  }
  requestAnimationFrame(frame);
}

$('start').addEventListener('click', startBattle);
$('back').addEventListener('click', leaveBattle);
$('pause').addEventListener('click', togglePause);
$('leave').addEventListener('click', leaveBattle);
$('resume').addEventListener('click', () => game.phase === 'over' ? startBattle() : togglePause());
document.addEventListener('keydown', event => {
  const {code, repeat, target} = event;
  if (!game) {
    if (code === 'Enter' && !repeat && !target.closest('select, button, summary, a')) {
      event.preventDefault();
      startBattle();
    }
    return;
  }
  if (code === 'Escape' || code === 'KeyP') {
    event.preventDefault();
    if (!repeat) togglePause();
    return;
  }
  if (paused || game.phase === 'over') return;
  if (code === 'Space' && !target.closest('button, a')) event.preventDefault();
  if (!gameKeys.has(code)) return;
  event.preventDefault();
  input.held.add(code);
  if (!repeat) input.pressed.add(code);
});
document.addEventListener('keyup', ({code}) => {
  if (input.held.delete(code)) input.released.add(code);
});
window.addEventListener('blur', () => {
  clearInput();
  if (game && !paused && game.phase !== 'over') togglePause();
});
requestAnimationFrame(frame);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    $('offline-status').textContent = '✦ OFFLINE READY';
  }).catch(() => { $('offline-status').textContent = 'OFFLINE UNAVAILABLE'; });
} else {
  $('offline-status').textContent = 'OFFLINE UNAVAILABLE';
}
