import { COLORS, CONTROLS, DEFENSE, KEY_GROUPS, OFFENSE, PICKUPS, icon } from './data.js';
import { Game } from './game.js';
import { createRenderer, drawPreview } from './render.js';
import { OnlineRoom, modeCopy, packSnapshot, randomCode } from './online.js';
import { ROOM_CODE, decodeLoadout, keyBit, mergeRemoteKeys } from './online-protocol.js';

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
let online, nextSnapshot = 0, lastPhase, sounds = [];
const networked = () => Boolean(online?.activeMatch);
const guest = () => networked() && online.state?.slot === 1;

function clearInput() { for (const keys of Object.values(input)) keys.clear(); }

function startBattle(selected = loadouts) {
  unlockSound();
  const isOnline = networked();
  sounds = [];
  lastPhase = null;
  nextSnapshot = 0;
  game = new Game(selected, {emit: name => {
    play(name);
    if (isOnline) sounds.push(name);
  }});
  paused = false;
  roundLabel = '';
  accumulator = 0;
  clearInput();
  $('setup').hidden = true;
  $('online').hidden = true;
  $('battle').hidden = false;
  $('overlay').hidden = true;
  $('pause').disabled = false;
  $('pause').hidden = isOnline;
  $('online-badge').hidden = !isOnline;
  if (isOnline) $('online-badge').textContent = `ONLINE · P${online.state.slot + 1}`;
  $('online-battle-tip').hidden = !isOnline;
  $('local-battle-tip').hidden = isOnline;
  $('back').textContent = isOnline ? '← Room' : '← Loadouts';
  $('pause').textContent = 'Ⅱ Pause';
  $('hud').innerHTML = `${selected.map((p, i) => `<div class="fighter-hud side-${i}" style="--player:${p.color}">
    <div class="health-heading"><strong>P${i + 1}</strong><span>${p.weapon.name}</span><b class="wins"></b></div>
    <div class="health-track"><i></i></div>
    <div class="meter-line"><div class="meter-track"><i></i></div><span class="meter-label">SUPER</span></div>
    <div class="buffs"></div>
  </div>`).join('')}<div class="round-number"></div>`;
  hud = [...$('hud').querySelectorAll('.fighter-hud')].map(side =>
    [...side.querySelectorAll('.health-track i, .wins, .meter-track i, .meter-label, .buffs')]);
  $('battle-keys').innerHTML = selected.map((p, i) => `<div style="--player:${p.color}">${playerLabel(i)}<div class="keys">${keyMarkup(isOnline ? 0 : i, false)}</div></div>`).join('');
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  window.scrollTo(0, 0);
  drawBattle();
}

function leaveBattle(toRoom = false) {
  game = null;
  clearInput();
  $('battle').hidden = true;
  $('setup').hidden = toRoom;
  $('online').hidden = !toRoom;
  $(toRoom ? 'online-back' : 'start').focus({preventScroll: true});
  window.scrollTo(0, 0);
}

function showOverlay(isMatchOver) {
  const isOnline = networked();
  $('overlay-kicker').textContent = isMatchOver ? 'MATCH COMPLETE' : 'TAKE A BREATHER';
  $('overlay-title').textContent = isMatchOver ? `PLAYER ${game.winner.i + 1} WINS!` : 'PAUSED';
  $('overlay-copy').textContent = isMatchOver ? `Final score · ${game.players.map(p => p.wins).join(' – ')}` : 'Press Esc or P to jump back in.';
  $('resume').textContent = isMatchOver ? 'Rematch' : 'Resume';
  $('resume').hidden = false;
  $('resume').disabled = false;
  $('leave').textContent = isOnline ? 'Back to room' : 'Change loadouts';
  $('overlay').hidden = false;
  $('resume').focus({preventScroll: true});
  if (isOnline) updateRematch();
}

function togglePause() {
  if (!game || game.phase === 'over' || networked()) return;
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
    meterLabel.textContent = p.meter >= 100 ? `READY · ${KEY_GROUPS[networked() ? 0 : i][5][0]}` : 'SUPER';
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
  if (game.phase === 'over' && $('overlay').hidden && (!networked() || online.bothConnected)) {
    $('pause').disabled = true;
    showOverlay(true);
  }
}

function frame(now) {
  const delta = Math.min((now - lastTime) / 1000, .045);
  lastTime = now;
  if (game && guest() && online.bothConnected) {
    game = online.view(now) ?? game;
    drawBattle();
  } else if (game && !guest() && !paused && (!networked() || online.bothConnected) && game.phase !== 'over') {
    accumulator += delta;
    while (accumulator >= fixedStep) {
      game.step(fixedStep, input);
      input.pressed.clear();
      input.released.clear();
      accumulator -= fixedStep;
    }
    drawBattle();
  }
  if (game && networked() && !guest() && online.bothConnected &&
      (game.phase !== lastPhase || (game.phase !== 'over' && now >= nextSnapshot))) {
    nextSnapshot = now + 1000 / 24;
    lastPhase = game.phase;
    online.send('snapshot', {match: online.activeMatch, state: packSnapshot(game, sounds)});
    sounds = [];
  }
  requestAnimationFrame(frame);
}

$('start').addEventListener('click', () => startBattle());
$('back').addEventListener('click', backFromBattle);
$('pause').addEventListener('click', togglePause);
$('leave').addEventListener('click', backFromBattle);
$('resume').addEventListener('click', () => {
  if (networked()) online.send('ready', {ready: true});
  else if (game.phase === 'over') startBattle();
  else togglePause();
});
document.addEventListener('keydown', event => {
  const {code, repeat, target} = event;
  if (!game) {
    if (!$('setup').hidden && code === 'Enter' && !repeat && !target.closest('select, button, summary, a, input')) {
      event.preventDefault();
      startBattle();
    }
    return;
  }
  if (!networked() && (code === 'Escape' || code === 'KeyP')) {
    event.preventDefault();
    if (!repeat) togglePause();
    return;
  }
  if (paused || game.phase === 'over' || (networked() && !online.bothConnected)) return;
  if (code === 'Space' && !target.closest('button, a')) event.preventDefault();
  if (!(networked() ? keyBit(code) : gameKeys.has(code))) return;
  event.preventDefault();
  if (guest()) return online.key(code, true);
  input.held.add(code);
  if (!repeat) input.pressed.add(code);
});
document.addEventListener('keyup', ({code}) => {
  if (guest()) return online.key(code, false);
  if (input.held.delete(code)) input.released.add(code);
});
window.addEventListener('blur', () => {
  if (networked()) {
    if (guest()) online.clearKeys();
    else for (const key of Object.values(CONTROLS[0])) {
      if (input.held.delete(key)) input.released.add(key);
      input.pressed.delete(key);
    }
    return;
  }
  clearInput();
  if (game && !paused && game.phase !== 'over') togglePause();
});

const messageFor = {
  idle: 'Create a room or enter the four-character code a friend sent you.',
  connecting: 'Connecting to the room…', reconnecting: 'Connection lost. Reconnecting…',
  unavailable: 'Could not connect. Check your internet connection and try again.',
  missing: 'Room not found. Ask your friend to create a room or check the code.',
  full: 'Room full. This room already has two players.',
  ended: 'The host left. This room has closed.',
  replaced: 'This seat was opened in another tab.',
  invalid: 'Could not join this room. Please try again.',
  timeout: 'Joining timed out. Please try again.',
};
const roomMenu = {
  weapon: [$('online-weapon'), OFFENSE],
  defense: [$('online-defense'), DEFENSE],
  color: [$('online-color'), COLORS],
};
for (const [slot, [select, list]] of Object.entries(roomMenu)) {
  select.replaceChildren(...list.map(item => new Option(item.name, item.id ?? item.value)));
  select.addEventListener('change', () => {
    if (online?.status !== 'connected') return;
    const loadout = Object.fromEntries(Object.entries(roomMenu).map(([name, [field]]) => [name, field.value]));
    online.send('loadout', {loadout});
    select.title = list.find(item => (item.id ?? item.value) === loadout[slot])?.description ?? '';
  });
}

function setRoomUrl(code) {
  const url = new URL(location.href);
  if (code) url.searchParams.set('room', code);
  else url.searchParams.delete('room');
  return url;
}

function openOnline() {
  $('setup').hidden = true;
  $('online').hidden = false;
  updateLobby();
  window.scrollTo(0, 0);
}

function joinRoom(code, create = false, collisions = 0) {
  if (!ROOM_CODE.test(code)) {
    $('room-status').textContent = 'Enter a valid four-character room code.';
    return;
  }
  if (!navigator.onLine) {
    $('room-status').textContent = 'Online play needs internet. Local play still works offline.';
    return;
  }
  online?.leave();
  unlockSound();
  online = new OnlineRoom(code, create, (room, message) => {
    if (room !== online) return;
    if (room.status === 'taken' && create && collisions < 5) return joinRoom(randomCode(), true, collisions + 1);
    onRoomChange(message);
  });
  updateLobby();
}

function closeRoom(goLocal = false) {
  online?.leave();
  online = null;
  history.replaceState(null, '', setRoomUrl());
  if (game) leaveBattle(!goLocal);
  else if (goLocal) {
    $('online').hidden = true;
    $('setup').hidden = false;
    $('play-online').focus({preventScroll: true});
  }
  updateLobby();
}

function updateLobby() {
  const status = online?.status ?? 'idle';
  const showRoom = Boolean(online?.state && ['connected', 'reconnecting'].includes(status));
  const {badge, tagline} = modeCopy(!$('online').hidden || networked(), showRoom ? online.code : null);
  $('mode-badge').textContent = badge;
  $('mode-tagline').textContent = tagline;
  $('room-info').hidden = !showRoom;
  $('room-entry').hidden = showRoom;
  $('create-room').disabled = status === 'connecting';
  if (!showRoom) {
    $('room-status').textContent = messageFor[status] ?? 'Could not open this room. Please try another.';
    return;
  }
  const {players, slot} = online.state;
  const self = players[slot];
  const peer = players[1 - slot];
  const mine = decodeLoadout(self.loadout);
  const theirs = decodeLoadout(peer?.loadout);
  $('room-status').textContent = status === 'reconnecting' ? messageFor.reconnecting
    : peer?.connected ? (self.ready ? 'Ready! Waiting for your opponent.' : 'Choose your fighter, then press Ready.')
      : peer ? 'Opponent disconnected. Waiting for them to reconnect…' : 'Waiting for an opponent. Share the code or link below.';
  $('room-code').textContent = online.code;
  $('room-link').value = setRoomUrl(online.code).href;
  $('your-seat').textContent = `P${slot + 1} · ${self.ready ? 'READY' : 'EDITING'}`;
  $('their-seat').textContent = peer?.connected ? `P${2 - slot} · ${peer.ready ? 'READY' : 'EDITING'}` : 'OPEN SEAT';
  for (const [item, [select]] of Object.entries(roomMenu)) {
    select.disabled = status !== 'connected' || self.ready;
    select.value = self.loadout[item];
  }
  $('ready-room').disabled = status !== 'connected';
  $('ready-room').textContent = self.ready ? 'Not ready' : 'Ready';
  drawPreview($('your-portrait'), mine, slot);
  if (theirs) drawPreview($('their-portrait'), theirs, 1 - slot);
  $('their-portrait').hidden = !theirs;
  $('their-loadout').textContent = theirs ? `${theirs.weapon.name}\n${theirs.defense.name}\n${COLORS.find(c => c.value === theirs.color).name}` : 'Share the code to invite a friend.';
}

function updateRematch() {
  if (!online?.state || game?.phase !== 'over') return;
  const {slot, players} = online.state;
  const waiting = players[slot].ready;
  $('resume').disabled = waiting;
  $('resume').textContent = waiting ? 'Waiting for opponent…' : 'Rematch';
  const score = `Final score · ${game.players.map(p => p.wins).join(' – ')}`;
  $('overlay-copy').textContent = players[1 - slot].ready ? `${score}. Opponent is ready for a rematch.` : score;
}

function showConnectionWait() {
  clearInput();
  online.clearKeys();
  accumulator = 0;
  lastPhase = null;
  $('overlay-kicker').textContent = 'ONLINE DUEL';
  $('overlay-title').textContent = online.status === 'reconnecting' ? 'RECONNECTING…' : 'OPPONENT DISCONNECTED';
  $('overlay-copy').textContent = 'The match is paused while the connection is restored.';
  $('resume').hidden = true;
  $('leave').textContent = 'Back to room';
  $('overlay').hidden = false;
}

function backFromBattle() {
  if (!networked()) return leaveBattle();
  if (online.status === 'connected') online.send('lobby');
  else closeRoom();
}

function onRoomChange(message) {
  if (message?.type === 'input' && !guest() && online.bothConnected) return mergeRemoteKeys(input, message.keys);
  if (message?.type === 'snapshot' && guest()) return online.accept(message.state, play);
  const {state, status} = online;
  updateLobby();
  if (status === 'connected') {
    history.replaceState(null, '', setRoomUrl(online.code));
    if (state.phase === 'lobby' && networked()) {
      online.setMatch(null);
      leaveBattle(true);
    }
    if (state.phase === 'playing' && state.match !== online.activeMatch) {
      const selected = state.players.map(p => decodeLoadout(p?.loadout));
      if (selected.every(Boolean)) {
        online.setMatch(state.match);
        startBattle(selected);
      }
    }
  }
  if (!networked() || !game) return;
  if (!['connected', 'reconnecting'].includes(status)) {
    online.setMatch(null);
    leaveBattle(true);
  } else if (!online.bothConnected) showConnectionWait();
  else if (!$('overlay').hidden && $('resume').hidden) {
    $('overlay').hidden = true;
    if (game.phase === 'over') showOverlay(true);
  } else if (state.phase === 'finished') updateRematch();
}

$('play-online').addEventListener('click', openOnline);
$('online-back').addEventListener('click', () => closeRoom(true));
$('leave-room').addEventListener('click', () => closeRoom());
$('create-room').addEventListener('click', () => joinRoom(randomCode(), true));
$('join-room').addEventListener('submit', event => {
  event.preventDefault();
  joinRoom($('room-input').value.trim().toUpperCase());
});
$('ready-room').addEventListener('click', () => {
  const {players, slot} = online.state;
  online.send('ready', {ready: !players[slot].ready});
});
for (const [button, getValue] of [['copy-code', () => online.code], ['copy-link', () => $('room-link').value]]) {
  $(button).addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(getValue());
      const original = $(button).textContent;
      $(button).textContent = 'Copied!';
      setTimeout(() => { $(button).textContent = original; }, 1250);
    } catch { $('room-link').select(); }
  });
}

const invited = new URL(location.href).searchParams.get('room')?.toUpperCase();
if (ROOM_CODE.test(invited ?? '')) {
  openOnline();
  $('room-input').value = invited;
  joinRoom(invited);
}
requestAnimationFrame(frame);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    $('offline-status').textContent = '✦ OFFLINE READY';
  }).catch(() => { $('offline-status').textContent = 'OFFLINE UNAVAILABLE'; });
} else {
  $('offline-status').textContent = 'OFFLINE UNAVAILABLE';
}
