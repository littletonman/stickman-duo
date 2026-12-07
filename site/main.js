import { COLORS, CONTROLS, DEFENSE, KEY_GROUPS, OFFENSE, PICKUPS, icon } from './data.js';
import { Game } from './game.js';
import { createRenderer, drawPreview } from './render.js';
import { OnlineRoom, modeCopy, packSnapshot, randomCode } from './online.js';
import { ROOM_CODE, decodeLoadout, encodeLoadout, keyBit, mergeRemoteKeys } from './online-protocol.js';
import { DEFAULT_ARENA } from './arenas.js';
import { createArenaPicker, createLoadoutPicker, navigatePicker } from './picker.js';
import { createTouchControls, preventTouchZoom, scrollRotatedMenu } from './touch.js';
import { BOT_DIFFICULTIES, createBot } from './bot.js';
import { gearArt } from './card-art.js';

const $ = id => document.getElementById(id);
const loadouts = [
  {color: COLORS[0].value, weapon: OFFENSE[0], defense: DEFENSE[0]},
  {color: COLORS[1].value, weapon: OFFENSE[2], defense: DEFENSE[1]},
];
const actions = ['Move', 'Jump', 'Dodge', 'Attack', 'Defend', 'Super'];
const keyMarkup = (i, all = true) => KEY_GROUPS[i].map((keys, j) =>
  (all || j > 2) ? `<span class="key"><span>${keys.map(k => `<kbd>${k}</kbd>`).join('')}</span>${actions[j]}</span>` : '').join('');
const playerLabel = i => `<strong class="player-label p${i + 1}"><span>P${i + 1}</span> PLAYER ${i + 1}</strong>`;

for (const [mode, icons] of Object.entries({local: ['sword', 'saber'], computer: ['gauntlet', 'disc'], online: ['boomerang', 'cannon']})) {
  $(`play-${mode}`).querySelector('.mode-art').innerHTML = icons.map(gearArt).join('');
}
$('loadouts').insertAdjacentHTML('afterbegin', loadouts.map((p, i) => `
  <article id="player-${i}" class="loadout p${i + 1}" style="--player:${p.color}">
    <header class="player-head">${playerLabel(i)}<span>${i ? 'ARROWS · , TO PICK' : 'WASD · F TO PICK'}</span></header>
    <div id="local-picker-${i}"></div>
  </article>`).join(''));
$('key-guide').innerHTML = loadouts.map((_, i) => `<div>${playerLabel(i)}<div class="keys">${keyMarkup(i)}</div></div>`).join('');
$('pickup-list').innerHTML = PICKUPS.map(type =>
  `<div><span style="color:${type.color}">${icon(type.icon)}</span><p><strong>${type.name}</strong><br>${type.description}</p></div>`).join('');

for (const [i, p] of loadouts.entries()) {
  const refresh = createLoadoutPicker($(`local-picker-${i}`), (slot, value) => {
    Object.assign(p, decodeLoadout({...encodeLoadout(p), [slot]: value}));
    $(`player-${i}`).style.setProperty('--player', p.color);
    refresh(p, i);
  });
  refresh(p, i);
}
let localArena = DEFAULT_ARENA;
const refreshLocalArena = createArenaPicker($('local-arena'), value => {
  localArena = value;
  refreshLocalArena(value);
});
refreshLocalArena(localArena);

const notes = {
  windup: [650, 820, .09, 'sine', .023],
  attack: [340, 158, .085, 'triangle', .035],
  hit: [173, 74, .15, 'square', .045],
  block: [430, 650, .13, 'triangle', .045],
  parry: [870, 1380, .26, 'triangle', .085],
  jump: [275, 460, .11, 'sine', .055],
  dash: [350, 95, .16, 'triangle', .04],
  pickup: [560, 1050, .23, 'sine', .075],
  drop: [460, 260, .18, 'sine', .055],
  super: [245, 910, .4, 'triangle', .075],
  fight: [329, 659, .27, 'triangle', .075],
  round: [580, 280, .45, 'sine', .09],
  hazard: [250, 93, .46, 'triangle', .07],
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
  const glyph = icon(muted ? 'mute' : 'sound', 17);
  $('sound').innerHTML = `${glyph} <span>Sound ${muted ? 'off' : 'on'}</span>`;
  $('touch-sound').innerHTML = glyph;
  for (const id of ['sound', 'touch-sound']) $(id).setAttribute('aria-pressed', String(muted));
}
function toggleSound() {
  muted = !muted;
  try { localStorage.setItem('stickman-duo-muted', String(muted)); } catch {}
  refreshSound();
  unlockSound();
  play('pickup');
}
$('sound').setAttribute('aria-label', 'Mute sound');
$('sound').addEventListener('click', toggleSound);
$('touch-sound').addEventListener('click', toggleSound);
$('touch-room').innerHTML = icon('left', 19);
refreshSound();

const render = createRenderer($('stage'));
const input = {held: new Set(), pressed: new Set(), released: new Set()};
const gameKeys = new Set(CONTROLS.flatMap(Object.values));
const fixedStep = 1 / 120;
let game, lastTime = 0, accumulator = 0, paused = false, hud;
let roundLabel = '';
let online, nextSnapshot = 0, lastPhase, sounds = [];
let computerMatch, bot;
let mode = 'home';
const networked = () => Boolean(online?.activeMatch);
const guest = () => networked() && online.state?.slot === 1;
const touchControls = $('touch-controls');
const computerDifficulty = $('computer-difficulty');
let seenCombatTips = false;
try {
  const stored = localStorage.getItem('stickman-duo-difficulty');
  if (Object.hasOwn(BOT_DIFFICULTIES, stored)) computerDifficulty.value = stored;
  markLastMode(localStorage.getItem('stickman-duo-mode'));
  seenCombatTips = localStorage.getItem('stickman-duo-combat-tips') === 'seen';
} catch {}
const coarse = matchMedia('(pointer: coarse)');
const portrait = matchMedia('(orientation: portrait)');
const portraitPhone = matchMedia('(orientation: portrait) and (max-width: 600px)');
let touchDevice = coarse.matches;
const root = document.documentElement;
const shell = document.querySelector('.shell');
const rotatedPhone = () => root.classList.contains('phone-rotated');
const localSources = new Map();

function applyControl(code, down, source) {
  let sources = localSources.get(code);
  if (down) {
    if (!sources) localSources.set(code, sources = new Set());
    if (sources.has(source)) return;
    sources.add(source);
    if (sources.size > 1) return;
  } else {
    if (!sources?.delete(source) || sources.size) return;
    localSources.delete(code);
  }
  if (guest()) return online.key(code, down);
  if (down) {
    input.held.add(code);
    input.pressed.add(code);
  } else if (input.held.delete(code)) input.released.add(code);
}

const canControl = () => game && !paused && game.phase !== 'over' && (!networked() || online.bothConnected);
const canUseTouch = () => !touchControls.hidden && canControl() && $('overlay').hidden && !root.classList.contains('zoomed');
const resetTouch = createTouchControls(touchControls, (action, down) => {
  applyControl(CONTROLS[0][action], down, 'touch');
}, {rotated: rotatedPhone, enabled: canUseTouch});

function updateTouch() {
  const on = touchDevice && Boolean(game) && (networked() || Boolean(computerMatch));
  document.documentElement.classList.toggle('touch-device', touchDevice);
  root.classList.toggle('phone-rotated', touchDevice && portraitPhone.matches);
  document.documentElement.classList.toggle('touch-match', on);
  $('battle').classList.toggle('touch-battle', on);
  touchControls.hidden = !on;
  $('touch-toolbar').hidden = !on;
  $('touch-pause').hidden = !on || !computerMatch;
  $('play-local').disabled = touchDevice;
  $('touch-room').setAttribute('aria-label', computerMatch ? 'Back to loadout' : 'Back to room');
  $('touch-room').title = computerMatch ? 'Back to loadout' : 'Back to room';
}

portraitPhone.addEventListener('change', () => {
  resetTouch();
  updateTouch();
});
portrait.addEventListener('change', resetTouch);
screen.orientation?.addEventListener('change', resetTouch);
scrollRotatedMenu(shell, () => rotatedPhone() && !root.classList.contains('touch-match') && !root.classList.contains('zoomed'));
document.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || touchDevice) return;
  touchDevice = true;
  updateTouch();
}, {capture: true});
preventTouchZoom(document, window.visualViewport, () => touchDevice);

function clearInput() {
  resetTouch();
  localSources.clear();
  for (const keys of Object.values(input)) keys.clear();
}

function startBattle(selected = loadouts, computer = null) {
  unlockSound();
  const isOnline = networked();
  computerMatch = computer;
  bot = computer ? createBot(computer.difficulty) : null;
  sounds = [];
  lastPhase = null;
  nextSnapshot = 0;
  game = new Game(selected, {emit: name => {
    play(name);
    if (isOnline) sounds.push(name);
  }, arena: isOnline ? online.state.arena : localArena});
  paused = false;
  roundLabel = '';
  accumulator = 0;
  clearInput();
  if (!history.state?.match) history.pushState({mode, match: true}, '');
  $('home').hidden = true;
  $('setup').hidden = true;
  $('online').hidden = true;
  $('battle').hidden = false;
  updateTouch();
  if (touchDevice && screen.orientation?.lock)
    screen.orientation.lock('landscape').catch(() => {});
  $('overlay').hidden = true;
  $('pause').disabled = false;
  $('pause').hidden = isOnline;
  $('online-badge').hidden = !isOnline;
  if (computer) {
    $('online-badge').hidden = false;
    $('online-badge').textContent = `COMPUTER · ${computer.difficulty.toUpperCase()}`;
    $('mode-badge').textContent = 'VS COMPUTER';
    $('mode-tagline').textContent = 'ONE PLAYER, ONE COMPUTER';
  }
  $('arena-name').textContent = game.arena.name.toUpperCase();
  if (isOnline) $('online-badge').textContent = `ONLINE · P${online.state.slot + 1}`;
  $('online-battle-tip').hidden = !isOnline;
  $('local-battle-tip').hidden = isOnline;
  $('back').textContent = isOnline ? '← Room' : '← Loadouts';
  $('pause').textContent = 'Ⅱ Pause';
  $('hud').innerHTML = `${selected.map((p, i) => `<div class="fighter-hud side-${i}" style="--player:${p.color}">
    <div class="health-heading"><strong>${computer && i ? 'CPU' : `P${i + 1}`}</strong><span>${p.weapon.name}</span><b class="wins"></b></div>
    <div class="health-track"><i></i></div>
    <div class="meter-line"><div class="meter-track"><i></i></div><span class="meter-label">SUPER</span></div>
    <div class="buffs"></div>
  </div>`).join('')}<div class="round-number"></div>`;
  hud = [...$('hud').querySelectorAll('.fighter-hud')].map(side =>
    [...side.querySelectorAll('.health-track i, .wins, .meter-track i, .meter-label, .buffs')]);
  $('battle-keys').innerHTML = (computer ? selected.slice(0, 1) : selected).map((p, i) => `<div style="--player:${p.color}">${playerLabel(i)}<div class="keys">${keyMarkup(isOnline ? 0 : i, false)}</div></div>`).join('');
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  shell.scrollTop = 0;
  window.scrollTo(0, 0);
  drawBattle();
  if (computer && !seenCombatTips) {
    seenCombatTips = true;
    try { localStorage.setItem('stickman-duo-combat-tips', 'seen'); } catch {}
    paused = true;
    showOverlay(false);
    $('overlay-kicker').textContent = 'FIRST MATCH';
    $('overlay-title').textContent = 'Watch for the flash';
    $('overlay-copy').textContent = 'Press Defend just before the hit to PARRY and stun your opponent. Dodge to slip past a hit, then strike while they recover.';
    $('resume').textContent = 'Let’s fight';
  }
}

function leaveBattle() {
  computerMatch = null;
  bot = null;
  game = null;
  clearInput();
  $('battle').hidden = true;
  updateTouch();
  screen.orientation?.unlock?.();
}

function showOverlay(isMatchOver) {
  resetTouch();
  const isOnline = networked();
  $('overlay-kicker').textContent = isMatchOver ? 'MATCH COMPLETE' : 'TAKE A BREATHER';
  $('overlay-title').textContent = isMatchOver
    ? computerMatch ? (game.winner.i ? 'COMPUTER WINS!' : 'YOU WIN!') : `PLAYER ${game.winner.i + 1} WINS!`
    : 'PAUSED';
  $('overlay-copy').textContent = isMatchOver ? `Final score · ${game.players.map(p => p.wins).join(' – ')}`
    : !touchControls.hidden ? 'Tap Resume to jump back in.' : 'Press Esc or P to jump back in.';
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
  const touchActive = !touchControls.hidden;
  if (touchActive) touchControls.classList.toggle('super-ready', game.players[networked() ? online.state.slot : 0].meter >= 100);
  for (const [i, p] of game.players.entries()) {
    const [wins, health, meter, meterLabel, buffs] = hud[i];
    wins.textContent = '●'.repeat(p.wins) + '○'.repeat(2 - p.wins);
    health.style.width = `${p.health}%`;
    meter.style.width = `${p.meter}%`;
    meterLabel.textContent = p.meter >= 100 ? (touchActive ? 'READY' : `READY · ${KEY_GROUPS[networked() ? 0 : i][5][0]}`) : 'SUPER';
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
  const notice = game.phase === 'play' || game.phase === 'result' ? game.notice : null;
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
      if (bot) {
        const combined = {held: new Set(input.held), pressed: new Set(input.pressed), released: new Set(input.released)};
        bot(game, combined);
        game.step(fixedStep, combined);
      } else game.step(fixedStep, input);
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

$('start').addEventListener('click', startSelectedMode);
$('back').addEventListener('click', backFromBattle);
$('touch-room').addEventListener('click', backFromBattle);
$('touch-pause').addEventListener('click', togglePause);
$('pause').addEventListener('click', togglePause);
$('leave').addEventListener('click', backFromBattle);
$('resume').addEventListener('click', () => {
  if (networked()) online.send('ready', {ready: true});
  else if (game.phase === 'over') startBattle(computerMatch ? game.loadouts : loadouts, computerMatch);
  else togglePause();
});
document.addEventListener('keydown', event => {
  const {code, repeat, target} = event;
  if (!game) {
    if (!$('setup').hidden && !target.closest('input, select, summary, #local-arena')) {
      for (const [i, keys] of CONTROLS.entries()) {
        if (i && mode === 'computer') break;
        const matches = {left: keys.left, right: keys.right, up: keys.jump, down: keys.down, pick: keys.attack};
        const intent = Object.keys(matches).find(action => matches[action] === code);
        if (!intent || (intent === 'pick' && repeat)) continue;
        event.preventDefault();
        navigatePicker($(`local-picker-${i}`), intent, target);
        return;
      }
    }
    if (!$('setup').hidden && code === 'Enter' && !repeat && !target.closest('select, button, summary, a, input')) {
      event.preventDefault();
      startSelectedMode();
    }
    return;
  }
  if (!networked() && (code === 'Escape' || code === 'KeyP')) {
    event.preventDefault();
    if (!repeat) togglePause();
    return;
  }
  if (!canControl()) return;
  if (code === 'Space' && !target.closest('button, a')) event.preventDefault();
  if (!(networked() || computerMatch ? keyBit(code) : gameKeys.has(code))) return;
  event.preventDefault();
  if (!repeat) applyControl(code, true, 'keyboard');
});
document.addEventListener('keyup', ({code}) => applyControl(code, false, 'keyboard'));
function releaseControls() {
  resetTouch();
  localSources.clear();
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
}
window.addEventListener('blur', releaseControls);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseControls();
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
const refreshOnlinePicker = createLoadoutPicker($('online-picker'), (slot, value) => {
  if (online?.status !== 'connected') return;
  online.send('loadout', {pick: slot, value});
});
const refreshOnlineArena = createArenaPicker($('online-arena'), arena => {
  if (online?.status === 'connected') online.send('arena', {arena});
});

function setRoomUrl(code) {
  const url = new URL(location.href);
  if (code) url.searchParams.set('room', code);
  else url.searchParams.delete('room');
  return url;
}

function markLastMode(lastMode) {
  for (const card of document.querySelectorAll('.mode-card')) {
    card.classList.toggle('last-mode', card.dataset.mode === lastMode);
  }
}

function showMode(next, focus = true) {
  const previous = mode;
  mode = next;
  const computer = mode === 'computer';
  $('home').hidden = mode !== 'home';
  $('setup').hidden = !computer && mode !== 'local';
  $('online').hidden = mode !== 'online';
  $('player-1').hidden = computer;
  $('player-0').querySelector('.player-label').lastChild.textContent = computer ? ' YOUR FIGHTER' : ' PLAYER 1';
  $('computer-options').hidden = !computer;
  $('computer-info').hidden = !computer;
  updateSetupTitle();
  updateLobby();
  shell.scrollTop = 0;
  window.scrollTo(0, 0);
  if (focus) {
    const target = mode === 'home' ? $(`play-${previous}`) ?? $('home-title')
      : mode === 'online' ? $('online-title') : $('title');
    target.focus({preventScroll: true});
  }
}

function selectMode(next, code) {
  history.pushState({mode: next}, '', setRoomUrl(code));
  try { localStorage.setItem('stickman-duo-mode', next); } catch {}
  markLastMode(next);
  showMode(next);
}

function updateSetupTitle() {
  const difficulty = computerDifficulty.selectedOptions[0].textContent;
  $('title').textContent = mode === 'computer' ? `VS Computer · ${difficulty}` : '2 Players · Same Device';
}

window.addEventListener('popstate', () => {
  const next = history.state?.mode ?? 'home';
  if (history.state?.match && !game) return history.back();
  if (game) {
    if (networked() && next === 'online') online.send('lobby');
    leaveBattle();
  }
  if (next !== 'online' && online) closeRoom();
  showMode(next);
  const code = new URL(location.href).searchParams.get('room');
  if (next === 'online' && !online && ROOM_CODE.test(code ?? '')) joinRoom(code);
});

function backHome() {
  if (mode !== 'home') history.back();
}

function joinRoom(code, create = false, collisions = 0) {
  if (!ROOM_CODE.test(code)) {
    $('room-status').textContent = 'Enter a valid four-character room code.';
    return;
  }
  if (!navigator.onLine) {
    $('room-status').textContent = 'Online play needs internet. You can play VS Computer offline.';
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

function closeRoom() {
  online?.leave();
  online = null;
  history.replaceState(history.state, '', setRoomUrl());
  updateLobby();
}

function updateLobby() {
  const status = online?.status ?? 'idle';
  const showRoom = Boolean(online?.state && ['connected', 'reconnecting'].includes(status));
  const {badge, tagline} = mode === 'home' ? {badge: '', tagline: 'CHOOSE HOW TO PLAY'}
    : mode === 'computer' ? {badge: 'VS COMPUTER', tagline: 'ONE PLAYER, ONE COMPUTER'}
    : modeCopy(mode === 'online', showRoom ? online.code : null);
  $('mode-badge').parentElement.hidden = !badge;
  $('mode-badge').textContent = badge;
  $('mode-tagline').textContent = tagline;
  $('online-title').textContent = showRoom ? `Online · Room ${online.code}` : 'Play Online';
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
  refreshOnlinePicker(mine, slot, status !== 'connected' || self.ready);
  refreshOnlineArena(online.state.arenaChoice ?? DEFAULT_ARENA, status !== 'connected' || slot !== 0 || self.ready);
  $('ready-room').disabled = status !== 'connected';
  $('ready-room').textContent = self.ready ? 'Not ready' : 'Ready';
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
  if (networked() && online.status === 'connected') online.send('lobby');
  else history.back();
}

function onRoomChange(message) {
  if (message?.type === 'input' && !guest() && online.bothConnected) return mergeRemoteKeys(input, message.keys);
  if (message?.type === 'snapshot' && guest()) return online.accept(message.state, play);
  const {state, status} = online;
  updateLobby();
  if (status === 'connected') {
    history.replaceState(history.state, '', setRoomUrl(online.code));
    if (state.phase === 'lobby' && networked()) {
      online.setMatch(null);
      if (game && history.state?.match) history.back();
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
    if (history.state?.match) history.back();
  } else if (!online.bothConnected) showConnectionWait();
  else if (!$('overlay').hidden && $('resume').hidden) {
    $('overlay').hidden = true;
    if (game.phase === 'over') showOverlay(true);
  } else if (state.phase === 'finished') updateRematch();
}

function startSelectedMode() {
  if (mode === 'local') return startBattle();
  if (mode !== 'computer') return;
  const difficulty = computerDifficulty.value;
  const choose = items => items[Math.floor(Math.random() * items.length)];
  const opponent = {weapon: choose(OFFENSE), defense: choose(DEFENSE),
    color: choose(COLORS.filter(({value}) => value !== loadouts[0].color)).value};
  startBattle([loadouts[0], opponent], {difficulty});
}
for (const card of document.querySelectorAll('.mode-card')) {
  card.addEventListener('click', () => selectMode(card.dataset.mode));
}
computerDifficulty.addEventListener('change', () => {
  try { localStorage.setItem('stickman-duo-difficulty', computerDifficulty.value); } catch {}
  updateSetupTitle();
});
$('setup-back').addEventListener('click', backHome);
$('online-back').addEventListener('click', backHome);
document.querySelector('.brand').addEventListener('click', event => {
  event.preventDefault();
  if (mode !== 'home') history.go(history.state?.match ? -2 : -1);
});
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
const installHint = $('install-hint');
const safari = /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installDismissed;
try { installDismissed = localStorage.getItem('stickman-duo-install-dismissed'); } catch {}
installHint.hidden = !ios || !safari || Boolean(installDismissed) || navigator.standalone || matchMedia('(display-mode: standalone)').matches;
$('dismiss-install').addEventListener('click', () => {
  installHint.hidden = true;
  try { localStorage.setItem('stickman-duo-install-dismissed', '1'); } catch {}
});
updateTouch();
history.replaceState({mode: 'home'}, '', setRoomUrl());
if (ROOM_CODE.test(invited ?? '')) {
  selectMode('online', invited);
  $('room-input').value = invited;
  joinRoom(invited);
} else showMode('home', false);
requestAnimationFrame(frame);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    $('offline-status').textContent = '✦ OFFLINE READY';
  }).catch(() => { $('offline-status').textContent = 'OFFLINE UNAVAILABLE'; });
} else {
  $('offline-status').textContent = 'OFFLINE UNAVAILABLE';
}
