import { COLORS, CONTROLS, DEFENSE, OFFENSE } from './data.js';

export const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE = /^[A-HJ-NP-Z2-9]{4}$/;
export const ACTIONS = Object.keys(CONTROLS[0]);
export const INPUT_MASK = (1 << ACTIONS.length) - 1;
export const SOUND_EVENTS = ['attack', 'hit', 'block', 'jump', 'dash', 'pickup', 'drop', 'super', 'fight', 'round', 'hazard', 'windup', 'parry'];

export function decodeLoadout(value) {
  const weapon = OFFENSE.find(w => w.id === value?.weapon);
  const defense = DEFENSE.find(d => d.id === value?.defense);
  const color = COLORS.find(c => c.value === value?.color);
  return weapon && defense && color ? {weapon, defense, color: color.value} : null;
}

export function encodeLoadout(p) {
  return {weapon: p.weapon.id, defense: p.defense.id, color: p.color};
}

export function defaultLoadout(slot) {
  return {weapon: slot ? 'bow' : 'knife', defense: slot ? 'bubble' : 'shield', color: COLORS[slot].value};
}

export function validInput(value) {
  return ['held', 'pressed', 'released'].every(k => Number.isInteger(value?.[k]) && value[k] >= 0 && value[k] <= INPUT_MASK);
}

export function keyBit(code) {
  const index = ACTIONS.findIndex(action => CONTROLS[0][action] === code);
  return index < 0 ? 0 : 1 << index;
}

export function mergeRemoteKeys(input, frame) {
  ACTIONS.forEach((action, i) => {
    const key = CONTROLS[1][action];
    const bit = 1 << i;
    if (frame.held & bit) input.held.add(key);
    else input.held.delete(key);
    if (frame.pressed & bit) input.pressed.add(key);
    if (frame.released & bit) input.released.add(key);
  });
}
