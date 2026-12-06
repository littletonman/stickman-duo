export const COLORS = [
  {name: 'Coral', value: '#ff765c'}, {name: 'Cyan', value: '#49e5dd'},
  {name: 'Gold', value: '#ffce63'}, {name: 'Lilac', value: '#b69cff'},
  {name: 'Mint', value: '#a5ed85'}, {name: 'Pink', value: '#ff93c6'},
];

export const OFFENSE = [
  {id: 'knife', name: 'Knife', tag: 'Quick melee', icon: 'knife', super: 'Flash Combo', description: 'Steps into a quick strike; no protection on entry.', damage: 9.4, range: 80, lunge: 18, cooldown: 0.3},
  {id: 'sword', name: 'Great Sword', tag: 'Heavy melee', icon: 'sword', super: 'Sky Splitter', description: 'Powerful sweep; slow recovery if you miss.', damage: 15, range: 122, cooldown: 1.24},
  {id: 'bow', name: 'Bow', tag: 'Charge shot', icon: 'bow', super: 'Triple Arrow', description: 'Hold and release; full power takes time.', damage: 10, reach: 490, cooldown: 0.56},
  {id: 'pistol', name: 'Pop Pistol', tag: 'Rapid ranged', icon: 'pistol', super: 'Pop Barrage', description: 'Fast foam shots; low damage per hit.', damage: 8.1, reach: 485, cooldown: 0.32},
  {id: 'spear', name: 'Spear', tag: 'Long reach', icon: 'spear', super: 'Comet Dash', description: 'Long pokes; less power up close than heavy hitters.', damage: 10, range: 159, cooldown: 0.72},
  {id: 'boomerang', name: 'Boomerang', tag: 'Returning throw', icon: 'boomerang', super: 'Cyclone Returns', description: 'One throw in flight at a time; weaker on the way back.', damage: 7, reach: 328, cooldown: 0.82},
  {id: 'ice', name: 'Ice Staff', tag: 'Slowing magic', icon: 'ice', super: 'Deep Freeze', description: 'Slows on hit; its bolt is easy to jump.', damage: 9.5, reach: 400, cooldown: 0.54},
  {id: 'hammer', name: 'Moon Hammer', tag: 'Heavy launch', icon: 'hammer', super: 'Moonquake', description: 'Launches fighters; needs close range and time to recover.', damage: 15, range: 101, cooldown: 1.34},
  {id: 'gauntlet', name: 'Spring Glove', tag: 'Lunging punch', icon: 'gauntlet', super: 'Rocket Uppercut', description: 'Lunges through light shots; heavy shots and melee still connect.', damage: 9.5, range: 89, lunge: 66, cooldown: 0.40},
  {id: 'slingshot', name: 'Slingshot', tag: 'Arcing shot', icon: 'slingshot', super: 'Marble Shower', description: 'Arcing marbles can miss nearby or crouching fighters.', damage: 8.8, reach: 390, cooldown: 0.57},
  {id: 'spark', name: 'Spark Wand', tag: 'Fast magic', icon: 'spark', super: 'Chain Sparks', description: 'Fast bolts; light damage and they fade early.', damage: 9.4, reach: 430, cooldown: 0.40},
  {id: 'paint', name: 'Paint Blaster', tag: 'Spread shot', icon: 'paint', super: 'Rainbow Burst', description: 'Three paint bubbles; only close fighters take the full spread.', damage: 3.7, reach: 360, cooldown: 0.69},
  {id: 'fan', name: 'Wind Fan', tag: 'Ranged push', icon: 'fan', super: 'Gale Force', description: 'Pushes fighters; takes many hits to drain health.', damage: 8.5, reach: 415, cooldown: 0.62},
  {id: 'stars', name: 'Star Toss', icon: 'stars', super: 'Star Shower', description: 'Quick little stars; weak one at a time.', damage: 7.4, reach: 425, cooldown: 0.28, shot: {speed: 780, radius: 10}, burst: {damage: 9, shots: 4, delay: .08, spread: 43}},
  {id: 'dart', name: 'Foam Darts', icon: 'dart', super: 'Comet Volley', description: 'Long-range darts; a narrow hitbox leaves room to dodge.', damage: 8.5, reach: 575, cooldown: 0.33, shot: {speed: 890, radius: 5}, burst: {damage: 10, shots: 3, delay: .12, spread: 32}},
  {id: 'cannon', name: 'Confetti Cannon', icon: 'cannon', super: 'Party Cannon', description: 'Heavy knockback; slow shot with a long reload.', damage: 12, reach: 380, cooldown: 1.42, shot: {speed: 440, radius: 17, force: 1.35}, burst: {damage: 31, radius: 34, force: 1.6}},
  {id: 'ribbon', name: 'Ribbon Whip', icon: 'ribbon', super: 'Ribbon Spiral', description: 'Long sweep; less punch than a sword.', damage: 11, range: 170, cooldown: 0.76, meleeSuper: {range: 251, damage: 29}},
  {id: 'saber', name: 'Glow Saber', icon: 'saber', super: 'Prism Slice', description: 'Fast slices; only works close up.', damage: 10.5, range: 98, cooldown: 0.44, meleeSuper: {range: 153, damage: 32}},
  {id: 'bubbles', name: 'Bubble Blower', icon: 'bubbles', super: 'Bubble Parade', description: 'Wide bubbles; slow and easy to see coming.', damage: 7.9, reach: 375, cooldown: 0.64, shot: {speed: 388, radius: 17, vy: -14}, burst: {damage: 11, shots: 3, radius: 23, delay: .11, spread: 48}},
  {id: 'disc', name: 'Glow Disc', icon: 'disc', super: 'Orbit Rings', description: 'A broad midrange disc; slower than darts and fades early.', damage: 8.5, reach: 320, cooldown: 0.56, shot: {speed: 575, radius: 14}, burst: {damage: 13, shots: 3, radius: 17, delay: .08, spread: 64}},
  {id: 'fist', name: 'Rocket Mitt', icon: 'fist', super: 'Rocket Relay', description: 'A flying padded mitt; short flight and a slow reload.', damage: 10, reach: 250, cooldown: 0.86, shot: {speed: 555, radius: 14, force: 1.45}, burst: {damage: 32, radius: 28, force: 1.7}},
];

export const DEFENSE = [
  {id: 'shield', name: 'Shield', tag: 'Front block', icon: 'shield', description: 'Hold defend to reduce hits from the front.'},
  {id: 'bubble', name: 'Energy Bubble', tag: 'Total cover', icon: 'bubble', description: 'Press defend for a short, all-around barrier.'},
  {id: 'thorn', name: 'Thorn Armor', tag: 'Damage reflect', icon: 'thorn', description: 'Hold defend to send some damage back.'},
];

export const PICKUPS = [
  {id: 'heal', name: 'Heal', icon: 'heal', color: '#a5ed85', description: 'Restores health.'},
  {id: 'power', name: 'Power', icon: 'power', color: '#ff9e73', description: 'Hits deal more damage for a short time.'},
  {id: 'speed', name: 'Speed', icon: 'speed', color: '#ffe282', description: 'Run faster for a short time.'},
  {id: 'jump', name: 'Extra Jump', icon: 'jump', color: '#61e3e6', description: 'Adds a third jump for a short time.'},
  {id: 'super', name: 'Super Charge', icon: 'power', color: '#ff9bd5', description: 'Fills the super meter.'},
  {id: 'star', name: 'Star Shield', icon: 'star', color: '#bcadff', description: 'Grants temporary invincibility.'},
  {id: 'trap', name: 'Prank Crate', icon: 'trap', color: '#ff765c', description: 'A booby-trapped crate that costs health.'},
];

export const CONTROLS = [
  {left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS', attack: 'KeyF', defend: 'KeyG', super: 'KeyH', dash: 'ShiftLeft'},
  {left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown', attack: 'Comma', defend: 'Period', super: 'Slash', dash: 'ShiftRight'},
];

export const KEY_GROUPS = [
  [['A', 'D'], ['W'], ['S'], ['F'], ['G'], ['H']],
  [['←', '→'], ['↑'], ['↓'], [','], ['.'], ['/']],
];

export const ICONS = {
  stars: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM12 11v2',
  dart: 'M5 19 19 5m-4 1 5-2-2 5M3 16l5-.5L7 21l-2-2z',
  cannon: 'M3 8h11l4-3h3v10h-3l-4-2H3zM7 13l-3 7h13l-4-7',
  ribbon: 'M3 19c8 3 6-11 12-12 7-1 7 8 2 8-4 0-2-4 1-3M2 21l4-4',
  saber: 'M3 21l6-6m-3-2 5 5m-2-3L19 3l3-1-1 3-10 12',
  bubbles: 'M2 8h10l4-2h3v8h-3l-4-2H9l-2 6H4l1-6H2zM21 4h1m0 12h1',
  disc: 'M2 12a10 5 0 1 0 20 0 10 5 0 1 0-20 0m5 0a5 2 0 1 0 10 0 5 2 0 1 0-10 0',
  fist: 'M5 9h5V6h8l4 4v5l-3 3H5zm-3 2h3m-4 4h4',
  knife: 'M4 20l5-5m-2-3 5 5m-2-3 5-8 6-2-2 6-7 5',
  sword: 'M3 21l6-6m-3-3 6 6m-4-3L19 3h3v3L11 17',
  bow: 'M8 3c10 0 10 18 0 18l3-9-3-9m-4 9h17m-3-3 3 3-3 3',
  pistol: 'M3 7h18v5h-9l-2 6H5l2-6H3zm10 5v3h3',
  spear: 'M3 21 15 9m-3-3 9-3-3 9z',
  boomerang: 'M3 18 8 5c.5-1 2-1 3 0l10 12-2 3-9-7-4 7z',
  ice: 'M4 21 15 10m-1-7 2 2m4-1-2 2m3 4h-3m-6-3 3 1-1 3',
  shield: 'm12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6zm0 4v10',
  bubble: 'M12 20a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm-4-8a4 4 0 0 1 4-4m5 9h.01',
  thorn: 'm12 2 3 5 6-1-2 6 2 6-6-1-3 5-3-5-6 1 2-6-2-6 6 1z',
  heal: 'M12 5v14M5 12h14',
  power: 'm13 3-8 10h6l-1 8 9-11h-6z',
  speed: 'm4 8 4 4-4 4m6-8 4 4-4 4m6-8 4 4-4 4',
  jump: 'm6 15 6-6 6 6M12 9v11m-6-9 6-6 6 6',
  star: 'm12 3 3 6 6 1-5 4 1 7-5-3-5 3 1-7-5-4 6-1z',
  trap: 'M10 7h5m-2 0 2-4 4 1M12 21a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm-3-7 2 2m0-2-2 2',
  sound: 'M3 9h4l5-4v14l-5-4H3zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
  mute: 'M3 9h4l5-4v14l-5-4H3zm13 1 4 4m0-4-4 4',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  left: 'M20 12H5m6-6-6 6 6 6',
  right: 'M4 12h15m-6-6 6 6-6 6',
  pause: 'M9 5v14m6-14v14',
  hammer: 'M9 3h12v8H9zM12 11 4 20l-2-2 7-7m4-8v8m4-8v8',
  gauntlet: 'M7 21v-6l-4-4V7l3-2 2 2V4h10l3 4-2 9h-5v4zm0-4h7',
  slingshot: 'M5 4l7 8 7-8m-14 0 7 3 7-3m-7 8v9m-3 0h6',
  spark: 'M3 21 14 10m1-6 1 3 3 1-3 1-1 3-1-3-3-1 3-1zm5 9 1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  paint: 'M3 8h15v7h-6l-2 5H5l2-5H3zm15 2h3m-3 3h3M9 8V5h5v3',
  fan: 'M12 13c-3 0-6-2-6-5 0-4 6-6 8-2 1 2-2 5-2 7m0 0c2-4 8-4 9-1 2 4-3 6-6 3zm0 0c0 3-2 8-6 7-4-1-3-6 1-7zm0 0h.01',
  roof: 'M3 20h18M4 17v-5h5V8h5v5h5v4M7 6h5m4-2h4',
  sky: 'M3 18h5m8 0h5M8 12h8m-5-6h4M3 9h3m12 0h3',
  lifts: 'M3 19h7m4 0h7M7 12h10m-5-9v6m-3-3 3-3 3 3m-3 12v3m-2-2 2 2 2-2',
  meteor: 'M4 20h16m-9-3a4 4 0 1 0-4-4 4 4 0 0 0 4 4m4-7 6-6m-10 5 4-5m2 9 4-4',
  random: 'M4 4h16v16H4zm4 4h.01m8 0h.01m-4 4h.01m-4 4h.01m8 0h.01',
};

export function icon(id, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[id]}"/></svg>`;
}
