export const COLORS = [
  {name: 'Coral', value: '#ff765c'}, {name: 'Cyan', value: '#49e5dd'},
  {name: 'Gold', value: '#ffce63'}, {name: 'Lilac', value: '#b69cff'},
  {name: 'Mint', value: '#a5ed85'}, {name: 'Pink', value: '#ff93c6'},
];

export const OFFENSE = [
  {id: 'knife', name: 'Knife', tag: 'Quick melee', icon: 'knife', super: 'Flash Combo', description: 'Fast strikes up close.', damage: 8, range: 68, cooldown: .28},
  {id: 'sword', name: 'Great Sword', tag: 'Heavy melee', icon: 'sword', super: 'Sky Splitter', description: 'Slow swings with a big reach.', damage: 21, range: 120, cooldown: .96},
  {id: 'bow', name: 'Bow', tag: 'Charge shot', icon: 'bow', super: 'Triple Arrow', description: 'Hold attack to charge; release to shoot.', damage: 8, cooldown: .6},
  {id: 'pistol', name: 'Pop Pistol', tag: 'Rapid ranged', icon: 'pistol', super: 'Pop Barrage', description: 'Rapid, light foam shots.', damage: 5, cooldown: .36},
  {id: 'spear', name: 'Spear', tag: 'Long reach', icon: 'spear', super: 'Comet Dash', description: 'Keep your distance with long pokes.', damage: 12, range: 156, cooldown: .57},
  {id: 'boomerang', name: 'Boomerang', tag: 'Returning throw', icon: 'boomerang', super: 'Cyclone Returns', description: 'Hits on the way out and back.', damage: 7, cooldown: .86},
  {id: 'ice', name: 'Ice Staff', tag: 'Slowing magic', icon: 'ice', super: 'Deep Freeze', description: 'Frost bolts slow your opponent.', damage: 7, cooldown: .76},
  {id: 'hammer', name: 'Moon Hammer', tag: 'Heavy launch', icon: 'hammer', super: 'Moonquake', description: 'A hefty swing with strong upward knockback.', damage: 17, range: 96, cooldown: .88},
  {id: 'gauntlet', name: 'Spring Glove', tag: 'Rapid punch', icon: 'gauntlet', super: 'Rocket Uppercut', description: 'A quick, bouncy glove for close range.', damage: 9, range: 78, cooldown: .34},
  {id: 'slingshot', name: 'Slingshot', tag: 'Arcing shot', icon: 'slingshot', super: 'Marble Shower', description: 'Lobs colorful marbles in an arc.', damage: 10, cooldown: .57},
  {id: 'spark', name: 'Spark Wand', tag: 'Fast magic', icon: 'spark', super: 'Chain Sparks', description: 'Sends a fast electric spark across the arena.', damage: 8, cooldown: .45},
  {id: 'paint', name: 'Paint Blaster', tag: 'Spread shot', icon: 'paint', super: 'Rainbow Burst', description: 'Fires a fan of three paint bubbles.', damage: 4, cooldown: .68},
  {id: 'fan', name: 'Wind Fan', tag: 'Ranged push', icon: 'fan', super: 'Gale Force', description: 'Low damage, high push. Watch those ledges!', damage: 5, cooldown: .7},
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
