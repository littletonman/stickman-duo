export const WIDTH = 1120;
export const HEIGHT = 560;
export const GROUND = 472;

const roof = {x: 0, y: GROUND, w: WIDTH, tall: true};

export const ARENAS = [
  {
    id: 'rooftop', name: 'The Rooftop', description: 'Easy · wide floor, no cliffs', icon: 'roof', walls: true,
    sky: ['#151a31', '#303255', '#5d4a65'], sun: '#ffb19d', ledge: '#ffc391', scene: 'city',
    spawn: [[295, GROUND], [825, GROUND]],
    platforms: [roof, {x: 170, y: 355, w: 192}, {x: 479, y: 266, w: 162}, {x: 758, y: 355, w: 192}],
  },
  {
    id: 'sky', name: 'Sky Bridges', description: 'Jump the gaps · open cliffs', icon: 'sky',
    sky: ['#112544', '#245277', '#579eae'], sun: '#fff0b2', ledge: '#89ebe4', scene: 'sky',
    spawn: [[205, GROUND], [915, GROUND]],
    platforms: [
      {x: 75, y: GROUND, w: 290, tall: true}, {x: 755, y: GROUND, w: 290, tall: true},
      {x: 411, y: 389, w: 298}, {x: 239, y: 302, w: 164}, {x: 718, y: 302, w: 164}, {x: 482, y: 216, w: 156},
    ],
  },
  {
    id: 'lifts', name: 'Liftworks', description: 'Ride the moving lifts · open cliffs', icon: 'lifts',
    sky: ['#171726', '#393154', '#725272'], sun: '#f5a3d2', ledge: '#ffd484', scene: 'city',
    spawn: [[225, GROUND], [895, GROUND]],
    platforms: [
      {x: 91, y: GROUND, w: 280, tall: true}, {x: 749, y: GROUND, w: 280, tall: true},
      {x: 448, y: 440, w: 224, tall: true},
      {x: 302, y: 358, w: 150, dx: 65, dy: 28, speed: 1.15},
      {x: 668, y: 358, w: 150, dx: 65, dy: 28, speed: 1.15, offset: Math.PI},
      {x: 474, y: 254, w: 172, dy: 60, speed: 1.35},
    ],
  },
  {
    id: 'meteor', name: 'Meteor Ridge', description: 'Dodge falling meteors · open cliffs', icon: 'meteor', hazards: true,
    sky: ['#281a32', '#533046', '#a1534a'], sun: '#ffbc75', ledge: '#ffab76', scene: 'ridge',
    spawn: [[410, GROUND], [710, GROUND]],
    platforms: [
      {x: 119, y: GROUND, w: 882, tall: true},
      {x: 186, y: 367, w: 190}, {x: 436, y: 294, w: 248}, {x: 744, y: 367, w: 190},
    ],
  },
  {
    id: 'forest', name: 'Glowwood', description: 'Walk the mossy ramps · balanced hill', icon: 'sky',
    sky: ['#102e3d', '#246a67', '#548672'], sun: '#c3eca7', ledge: '#94e7a3', scene: 'forest', terrain: true,
    spawn: [[222, GROUND], [898, GROUND]], walls: true,
    platforms: [
      {x: 0, y: GROUND, w: 254, tall: true, walk: true},
      {x: 254, y: GROUND, w: 218, rise: -96, tall: true, walk: true},
      {x: 472, y: 376, w: 176, tall: true, walk: true},
      {x: 648, y: 376, w: 218, rise: 96, tall: true, walk: true},
      {x: 866, y: GROUND, w: 254, tall: true, walk: true},
      {x: 122, y: 289, w: 181}, {x: 817, y: 289, w: 181}, {x: 465, y: 211, w: 190},
    ],
  },
  {
    id: 'snow', name: 'Snowcap Steps', description: 'Climb the snowy stairs · open cliffs', icon: 'lifts',
    sky: ['#203154', '#536089', '#8c92b4'], sun: '#ffe2db', ledge: '#caeaff', scene: 'snow', terrain: true,
    spawn: [[164, GROUND], [956, GROUND]],
    platforms: [
      ...[0, 1, 2, 3, 4, 3, 2, 1, 0].map((step, i) =>
        ({x: 92 + i * 104, y: GROUND - step * 18, w: 104, tall: true, walk: true})),
      {x: 236, y: 302, w: 154}, {x: 730, y: 302, w: 154}, {x: 492, y: 235, w: 136},
    ],
  },
  {
    id: 'beach', name: 'Sunset Splash', description: 'Jump with the bounce pads · open cliffs', icon: 'sky',
    sky: ['#342957', '#874d79', '#b87385'], sun: '#ffc98d', ledge: '#ffcf92', scene: 'beach', terrain: true,
    spawn: [[196, GROUND], [924, GROUND]],
    platforms: [
      {x: 70, y: GROUND, w: 176, tall: true, walk: true},
      {x: 246, y: GROUND, w: 112, tall: true, walk: true, bounce: true},
      {x: 762, y: GROUND, w: 112, tall: true, walk: true, bounce: true},
      {x: 874, y: GROUND, w: 176, tall: true, walk: true},
      {x: 418, y: 356, w: 284}, {x: 478, y: 222, w: 164},
    ],
  },
  {
    id: 'orbit', name: 'Orbit Station', description: 'Ride the tilting platform · open cliffs', icon: 'lifts',
    sky: ['#111933', '#292953', '#3e406c'], sun: '#c6b3f9', ledge: '#bcb5ff', scene: 'orbit', terrain: true,
    spawn: [[214, GROUND], [906, GROUND]],
    platforms: [
      {x: 94, y: GROUND, w: 290, tall: true}, {x: 736, y: GROUND, w: 290, tall: true},
      {x: 364, y: 393, w: 392, tilt: 110, speed: 1.22, offset: .35},
      {x: 224, y: 269, w: 158, dx: 45, speed: .91}, {x: 738, y: 269, w: 158, dx: 45, speed: .91, offset: Math.PI},
      {x: 480, y: 198, w: 160},
    ],
  },
];

export const DEFAULT_ARENA = ARENAS[0].id;
export const ARENA_CHOICES = [...ARENAS, {id: 'random', name: 'Random', description: 'Surprise me', icon: 'random'}];

export function chooseArena(id, random = Math.random) {
  return (id === 'random' ? ARENAS[Math.floor(random() * ARENAS.length)] : ARENAS.find(arena => arena.id === id)) ?? ARENAS[0];
}

export function platformsAt(arena, time) {
  return arena.platforms.map((p, id) => {
    const wave = Math.sin(time * (p.speed ?? 0) + (p.offset ?? 0));
    const position = {...p, id, x: p.x + (p.dx ?? 0) * wave, y: p.y + (p.dy ?? 0) * wave};
    if (p.tilt) {
      position.rise = p.tilt * wave;
      position.y -= position.rise / 2;
    }
    return position;
  });
}

export function surfaceY(platform, x) {
  return platform.y + (platform.rise ?? 0) * Math.max(0, Math.min(1, (x - platform.x) / platform.w));
}

export function walkSurface(platforms, surface, x) {
  const contains = p => x >= p.x && x <= p.x + p.w;
  if (contains(surface)) return surface;
  if (!surface.walk) return null;
  return platforms.find(p => p.walk && contains(p) && Math.abs(surfaceY(surface, x) - surfaceY(p, x)) <= 20);
}
