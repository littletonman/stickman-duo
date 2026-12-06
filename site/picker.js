import { ARENA_CHOICES } from './arenas.js';
import { arenaArt, gearArt } from './card-art.js';
import { COLORS, DEFENSE, OFFENSE, icon } from './data.js';
import { encodeLoadout } from './online-protocol.js';
import { drawPreview } from './render.js';

const group = (name, cls, items, card) =>
  `<div class="choice-group"><p>${name}</p><div class="choice-grid ${cls}" role="group" aria-label="${name}">${items.map(card).join('')}</div></div>`;

function choice(item, slot) {
  return `<button type="button" class="choice-card" data-pick="${slot}" data-choice="${item.id}" title="${item.description}" aria-pressed="false">
    ${slot === 'arena' ? arenaArt(item.id) : gearArt(item.id)}<span>${item.name}</span></button>`;
}

export function createLoadoutPicker(root, pick) {
  root.classList.add('fight-picker');
  root.innerHTML = `
    <div class="fighter-summary">
      <canvas width="170" height="142" aria-hidden="true"></canvas>
      <div class="gear-readout">
        <strong class="equipped"></strong><span class="gear-description"></span>
        <div class="super-label">${icon('power', 14)} <span>SUPER</span> <strong></strong></div>
      </div>
    </div>
    ${group(`OFFENSE · SCROLL FOR ALL ${OFFENSE.length}`, 'weapon-grid', OFFENSE, item => choice(item, 'weapon'))}
    <div class="picker-bottom">
      ${group('DEFENSE', 'defense-grid', DEFENSE, item => choice(item, 'defense'))}
      ${group('COLOR', 'color-grid', COLORS, c => `<button type="button" data-pick="color" class="swatch" style="--swatch:${c.value}" data-choice="${c.value}" aria-label="${c.name}" title="${c.name}" aria-pressed="false"></button>`)}
    </div>
  `;
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-pick]');
    if (button) pick(button.dataset.pick, button.dataset.choice);
  });
  const buttons = [...root.querySelectorAll('button')];
  const equipped = root.querySelector('.equipped');
  const description = root.querySelector('.gear-description');
  const superLabel = root.querySelector('.super-label strong');
  const canvas = root.querySelector('canvas');
  let last;
  return (loadout, seat, disabled = false) => {
    const selection = encodeLoadout(loadout);
    const key = JSON.stringify([selection, seat, disabled]);
    if (key === last) return;
    last = key;
    root.style.setProperty('--player', selection.color);
    equipped.textContent = `${loadout.weapon.name} · ${loadout.defense.name}`;
    description.textContent = loadout.weapon.description;
    superLabel.textContent = loadout.weapon.super;
    for (const button of buttons) {
      button.disabled = disabled;
      button.setAttribute('aria-pressed', button.dataset.choice === selection[button.dataset.pick]);
    }
    drawPreview(canvas, loadout, seat);
  };
}

export function createArenaPicker(root, change) {
  root.innerHTML = group('ARENA', 'arena-grid', ARENA_CHOICES, item => choice(item, 'arena'));
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) change(button.dataset.choice);
  });
  return (value, disabled = false) => {
    for (const button of root.querySelectorAll('button')) {
      button.disabled = disabled;
      button.setAttribute('aria-pressed', button.dataset.choice === value);
    }
    root.querySelector('.choice-group > p').textContent = `ARENA · ${ARENA_CHOICES.find(a => a.id === value)?.description ?? ''}`;
  };
}

export function navigatePicker(root, key, focused) {
  const grids = [...root.querySelectorAll('.choice-grid')];
  const active = root.contains(focused) && focused.matches('button') ? focused : null;
  if (!active) {
    (root.querySelector('button[aria-pressed="true"]') ?? root.querySelector('button')).focus();
    return;
  }
  const grid = active.parentElement;
  const buttons = [...grid.querySelectorAll('button')];
  const index = buttons.indexOf(active);
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  if (key === 'pick') { active.click(); return; }
  const next = index + {left: -1, right: 1, up: -columns, down: columns}[key];
  if (buttons[next]) buttons[next].focus();
  else {
    const nextGrid = grids[grids.indexOf(grid) + (next < 0 ? -1 : 1)];
    if (!nextGrid) return;
    const choices = [...nextGrid.querySelectorAll('button')];
    choices[next < 0 ? choices.length - 1 : Math.min(index % columns, choices.length - 1)].focus();
  }
}
