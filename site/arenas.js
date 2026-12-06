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
];

export const DEFAULT_ARENA = ARENAS[0].id;
export const ARENA_CHOICES = [...ARENAS, {id: 'random', name: 'Random', description: 'Surprise me', icon: 'random'}];

export function chooseArena(id, random = Math.random) {
  return (id === 'random' ? ARENAS[Math.floor(random() * ARENAS.length)] : ARENAS.find(arena => arena.id === id)) ?? ARENAS[0];
}

export function platformsAt(arena, time) {
  return arena.platforms.map((p, id) => {
    const wave = Math.sin(time * (p.speed ?? 0) + (p.offset ?? 0));
    return {...p, id, x: p.x + (p.dx ?? 0) * wave, y: p.y + (p.dy ?? 0) * wave};
  });
}
