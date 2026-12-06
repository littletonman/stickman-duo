import { ARENAS, HEIGHT, WIDTH, platformsAt, surfaceY } from './arenas.js';

const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const orb = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const ink = '#182439';
const cream = '#fff0c7';
const gem = (x, y, top, bottom) => path(`M${x} ${y - 10}l7 10-7 10-7-10Z`, bottom) + path(`M${x} ${y - 10}v20l-7-10Z`, top);
const spark = (x, y, color) => path(`M${x} ${y - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z`, color);

const gear = {
  knife: ['#f08c5e', path('M48 47 76 13 93 9 87 29 60 49Z', '#e8f9ff') + path('M52 45 89 12 83 28 59 48Z', '#6bb6cf') + path('m42 37 23 17-6 7-7-5-15 12-11-8 16-14-6-5Z', '#f3a340') + path('m31 57 12-10 7 6-12 10Z', '#924451')],
  sword: ['#8f9dfa', path('M42 46 72 10 96 3 91 26 57 55Z', '#f1edff') + path('M47 49 95 5 87 25 57 53Z', '#8499ee') + path('m35 37 29 21-6 8-11-8-10 10-12-8 12-11-8-5Z', '#ffc264') + gem(46, 52, '#e2b7ff', '#a370ef')],
  bow: ['#ffbc63', path('M44 8Q104 12 85 53Q76 66 52 65L55 56Q93 49 75 27Q65 15 45 17Z', '#df7048') + path('M47 13Q86 15 89 43Q88 53 76 58L84 42Q84 22 47 13Z', '#ffd280') + path('M45 13 53 61 55 61 48 13Z', cream) + path('m25 38 55-9-4-7 22 6-19 12 1-8-55 11Z', '#96ebee') + path('m21 33 14 4-10 13-3-8-8 1Z', '#ff8565')],
  pistol: ['#50e1d0', path('M25 17h67l11 10v17H62L48 63H31l8-24H24l-6-9Z', '#3fcecb') + path('M25 17h67l11 10H21Z', '#a0fff2') + path('M37 39h24L48 63H31Z', '#5479c7') + path('M85 20h15l8 8v16H94V31H85Z', '#ffad55') + orb(67,34,5,'#fff3bc') + spark(113,20,'#ffda79')],
  spear: ['#78dcd1', path('m15 61 67-44 7 7-68 44Z', '#d39355') + path('m24 55 60-40 2 3-59 42Z', cream) + path('M71 24 82 12l29-8-13 24-17 4Z', '#aaffec') + path('M80 26 110 5 98 28l-17 4Z', '#49b3bb') + path('m66 23 12 14 7-6-12-14Z', '#ffc967')],
  boomerang: ['#f285a6', path('M18 20Q37 11 61 31Q76 8 100 8L107 21Q79 38 70 55Q64 66 54 55Q36 39 16 35Z', '#ff9c5b') + path('M18 20Q38 16 61 38Q81 12 101 12L105 18Q78 35 65 51Q42 30 18 28Z', '#ffe4a0') + path('m22 17 9 1 1 19-9-2Zm69-7 9-2 6 13-11 5Z', '#ea526c')],
  ice: ['#84d9ff', path('m34 62 39-41 7 7-40 40Z', '#775fbe') + path('m33 54 8 9 6-6-8-9Zm29-29 11 10 8-8-10-10Z', '#ffc976') + path('M66 20 77 3 96 7 105 25 91 41 74 35Z', '#72d9ff') + path('m77 3 2 25 26-3-9-18Z', '#d5ffff') + path('m79 28 12 13 14-16Z', '#4785eb') + spark(55,17,'#b8ffff') + spark(106,42,'#b8ffff')],
  hammer: ['#b8a2ff', path('m30 62 29-37 11 8-30 35Z', '#ad6a5a') + path('m41 50 9 7-5 6-9-7Zm9-11 8 7-4 6-9-7Z', '#ffe2ad') + path('m42 20 13-16 45 14 4 13-14 17-46-15Z', '#a18ae5') + path('M42 20 55 4l45 14-11 15Z', '#e1d1ff') + path('m89 33 11-15 4 13-14 17Z', '#675cb4') + path('m74 18 8 3-5 6-7-3Z', '#fff397') + spark(109,45,'#fff4b4')],
  gauntlet: ['#fe716d', path('M30 57 22 38 29 24l13 1 4-12 13-3 11 2 8-1 14 7 4 17-8 20-18 7Z', '#f17168') + path('M43 26l5-12 11-4 11 2 8-1 14 7 2 9Q72 37 43 26Z', '#ffb58e') + path('M45 42Q54 27 82 31l3 14-15 10-29-2Z', '#e24e62') + path('M28 51 76 54l1 10-43 3Z', '#eff4ff') + path('M45 54h11v11H45Z', '#768fea')],
  slingshot: ['#e9a65e', path('m52 65 2-30L31 17l3-10 10-1 19 16L82 5l11 5-2 10-22 16-2 31Z', '#e98d48') + path('m37 8 4-1 22 19L85 7l5 3-23 23-4 29-5-1 1-29Z', '#ffdc94') + path('m36 10 28 7 25-8-2 8-24 9-28-8Z', '#ef6177') + orb(64,17,7,'#8ce8db') + orb(62,15,2,'#fff7e0')],
  spark: ['#ffcf6b', path('m28 62 46-39 8 9-44 36Z', '#9670e4') + path('m31 63 47-42 3 3-44 41Z', '#e2c7ff') + path('m78 4 6 13 16 1-11 10 3 14-14-7-13 7 2-14-11-10 15-1Z', '#ffd56c') + path('m78 9 4 11 10 1-8 6 2 9-8-5-8 4 2-9-7-5 10-1Z', '#fff4af') + spark(106,11,'#ffd970') + spark(53,18,'#fff5c2')],
  paint: ['#fa87cf', path('M18 23h64l15 10-4 14H59L48 63H32l6-20H20Z', '#ba80f0') + path('M19 24h63l11 8H20Z', '#e8bcff') + path('M38 43h22L48 63H32Z', '#7956bd') + path('M37 14q16-11 33 0v13H37Z', '#5ce0ca') + path('M41 19h25v7H41Z', '#8df8d8') + path('M83 29h16v18H83Z', '#ffa46b') + orb(108,24,6,'#f185be') + orb(112,42,5,'#88f2d9') + orb(103,55,4,'#ffce6b')],
  fan: ['#8ee7bc', path('M34 16Q60-3 88 12l11 11-24 22-11 19-10-2 1-18-30-19Z', '#72cfa7') + path('M34 16Q61-1 88 12l11 11-38 28-36-26Z', '#beffd3') + path('m34 15 27 32-11-40 11-3 1 41L74 6l10 3-20 38 29-31 6 7-39 30-35-28Z', '#53ac9a') + orb(61,48,5,'#ffce76') + spark(102,48,'#bffff3')],
  stars: ['#ffbb6e', path('M52 3l13 20 24-8-10 23 19 15-25 1-12 15-6-23-25-2 18-15Z', '#ffc667') + path('M52 3l9 34 28-22-10 23 19 15-37-16v32l-6-23-25-2 31-7Z', '#ffeeaa') + orb(61,37,6,'#db7466') + spark(26,18,'#fff4d3') + spark(105,36,'#f8aa80')],
  dart: ['#a1ed6a', path('M24 50 87 12l18 3-8 16-68 31Z', '#76dd86') + path('m25 49 25-15 8 13-31 15-10-4Z', '#ef8e62') + path('m77 17 11-8 12 1 7 6-8 16-13-1Z', '#f1e3ff') + path('m47 36 17-10 6 11-18 9Z', '#467aa8') + spark(100,42,'#d9fb89')],
  cannon: ['#fb8774', path('M23 26 71 15l23-9 13 29-28 9-47 9Z', '#f28864') + path('M25 27 71 17l11 10-50 13Z', '#ffd584') + path('m84 13 11-9 12 3 10 20-8 12-19 2Z', '#b679e9') + orb(39,51,15,'#4c6294') + orb(39,51,7,'#ffe397') + spark(102,55,'#84efd0')],
  ribbon: ['#ee83ca', path('M11 56l27-18 8 10-29 18Z', '#83d2e8') + path('M39 43Q59 41 53 20 49 1 79 4q34 1 30 26-5 24-27 21-14-3-12-16 2-10 14-8-4 6-1 10 10 6 13-10 4-11-18-12-16 0-13 10 11 23-23 25Z', '#f185bb') + path('M57 16Q62 5 81 5 99 5 104 16 82 6 61 22Z', '#ffd4e9') + spark(75,59,'#f9e49d')],
  saber: ['#70ffe9', path('M36 42 79 5l20-2-4 19-46 33Z', '#57d5c9') + path('m43 44 40-35 13-3-9 13-40 31Z', '#dcfff7') + path('m28 36 26 19-7 8-7-5-12 11-12-9 12-12-8-6Z', '#718bd6') + gem(30,55,'#b7fff4','#7e67b9') + spark(102,42,'#a8f6ec')],
  bubbles: ['#7be5ef', path('M16 23h55l17 11-5 15H59L48 65H31l5-23H17Z', '#618cd1') + path('m20 24 43-2 11 9-10 6H17Z', '#b697fb') + path('m20 23 11-14h34l9 14Z', '#8ce2cc') + orb(90,25,14,'#aef7f5') + orb(103,45,9,'#f4a4e9') + orb(106,12,6,'#c2aeff') + orb(86,20,3,'#ecffff')],
  disc: ['#bf94fa', path('M19 42Q20 23 52 13 93 1 107 21q14 19-25 35-43 17-63-14Zm20-4q14 10 34 1 18-8 15-14-7-7-27 0-21 8-22 13Z', '#af84e9') + path('M19 42Q37 61 77 44q29-12 30-23 14 19-25 35-43 17-63-14Z', '#755bbb') + path('M23 34Q51 11 88 12l8 5Q53 16 29 41Z', '#efcaff') + spark(18,15,'#fff0b0') + spark(101,56,'#a5ece5')],
  fist: ['#ff8c9d', path('m22 37 16-15 24-1 7-13 20 3 16 10 3 17-18 15-49 4Z', '#f17f88') + path('M38 22l25-1 6-13 20 3 16 10 3 8Q83 39 62 30l-24 6Z', '#ffba94') + path('m23 37 19-5 8 25-20 7Z', '#8078cf') + path('m6 47 18-5 4 13-24 6Z', '#ffc759') + spark(110,53,'#ffdb8a')],
  shield: ['#f5b666', path('M28 11 60 4l32 7v23Q90 55 60 66 31 55 28 34Z', '#efab54') + path('M37 18 60 12l23 6v16Q80 50 60 57 39 50 37 34Z', '#578bd2') + path('M60 13v43Q39 49 37 34V18Z', '#92d5f2') + gem(60,34,'#fff3a4','#ffc25f') + orb(35,16,2,cream) + orb(85,16,2,cream)],
  bubble: ['#79eaf4', orb(60,35,29,'#54b6eb') + orb(60,33,25,'#8bece6') + path('M39 21Q57 3 77 19Q54 13 39 32Z', '#e1ffff') + path('M37 39Q60 60 83 33Q81 58 60 59 42 58 37 39Z', '#7492ea') + gem(60,34,'#eeffff','#b4a6ff') + spark(93,12,'#c2fffb') + spark(28,52,'#aef5ff')],
  thorn: ['#bc9aff', path('m23 22 2-15 15 8L51 9l9 10 9-10 11 6 15-8 2 15-12 20-2 19H37l-2-19Z', '#8b68c7') + path('m29 24 14-9 9 10 8 3 8-3 9-10 14 9-12 14-4 18H45l-4-18Z', '#cbb3f6') + path('m45 38 15 8 15-8-4 16H49Z', '#a682ea') + gem(60,35,'#c1ffe6','#5dd3aa') + path('m23 22 2-15 15 8-8 12Zm74 0-2-15-15 8 8 12Z', '#ffe7c0')],
};

const svg = (viewBox, art) => `<svg class="card-art" viewBox="${viewBox}" aria-hidden="true" focusable="false">${art}</svg>`;

export function gearArt(id) {
  const [color, art] = gear[id];
  return svg('0 0 120 70', `<g fill="${color}" opacity=".18"><ellipse cx="60" cy="35" rx="45" ry="25"/><path d="M5 50 39 12l-7 19 18-6-40 31Zm71-3 35-27-8 14 14-5-24 23Z"/></g>
    <g stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke">${art}</g>`);
}

function terrain(arena) {
  const sky = `<rect width="${WIDTH}" height="${HEIGHT}" fill="${arena.sky[1]}"/><rect y="220" width="${WIDTH}" height="340" fill="${arena.sky[2]}"/>`;
  const sun = orb(565, 251, 141, arena.sun);
  let skyline;
  if (arena.scene === 'city') skyline = path('M0 435v-71h97v48h62V299h78v93h55v-47h82v66h51v-99h100v77h63v-55h92v92h68v-88h96v42h51V287h92v117h63v-64h70v220H0Z', arena.id === 'lifts' ? '#3c2c54' : '#373852');
  else if (arena.scene === 'ridge') skyline = path('M0 409l138-78 90 32 127-111 195 155 129-90 99 32 134-91 208 116v186H0Z', '#603944');
  else if (arena.scene === 'forest') skyline = Array.from({length: 11}, (_, i) => {
    const x = 108 * i, y = 130 + i * 73 % 130;
    return path(`M${x} ${y}l119 280h-101v150h-34V${y + 280}h-103Z`, i % 2 ? '#255353' : '#316363');
  }).join('');
  else if (arena.scene === 'snow') skyline = path('M0 475 163 129 342 429 541 92 744 388 922 136 1120 480v80H0Z', '#465a80')
    + path('m103 269 60-140 81 139-51-28-27 26-21-38Zm363-33 75-144 81 150-47-29-32 32-24-26Zm390 34 66-134 83 138-58-30-30 30-24-29Z', '#c5d8ec');
  else if (arena.scene === 'beach') skyline = path('M0 345h1120v215H0Z', '#604b80')
    + path('M0 452q110-45 235 0t250 0 260 0 375 0v14q-170-55-375 0t-260 0-250 0-235 0Z', '#bc82a0')
    + path('M66 530 109 241 15 220l65-13 33 22 17-76 25 70 84-27-78 52-32 13-19 271Z', '#38344f');
  else if (arena.scene === 'orbit') skyline = orb(828, 144, 119, '#6c5c91')
    + '<ellipse cx="828" cy="144" rx="179" ry="39" transform="rotate(-18 828 144)" fill="none" stroke="#b8a2d5" stroke-width="8"/>'
    + path('M63 363h207v46H63Zm798-19h185v46H861Z', '#59628a');
  else skyline = `<g fill="#b9eff1" opacity=".55"><ellipse cx="105" cy="205" rx="120" ry="27"/><ellipse cx="931" cy="257" rx="142" ry="31"/><ellipse cx="415" cy="454" rx="151" ry="24"/></g>`;
  const platforms = platformsAt(arena, 0).map(p => {
    const {x, y, w, tall, dx, dy, tilt, bounce} = p;
    const end = surfaceY(p, x + w);
    if (end !== y) return path(`M${x} ${y}L${x + w} ${end}V${tall ? HEIGHT : end + 25}L${x} ${tall ? HEIGHT : y + 25}Z`, '#212c43')
      + `<path d="M${x} ${y}L${x + w} ${end}" stroke="${arena.ledge}" stroke-width="9"/>`
      + (tilt ? orb(x + w / 2, y + (end - y) / 2 + 28, 12, arena.ledge) : '');
    return `<rect x="${x}" y="${y}" width="${w}" height="${tall ? HEIGHT - y : 25}" fill="#212c43"/><rect x="${x}" y="${y}" width="${w}" height="9" fill="${bounce ? '#ff8bc9' : arena.ledge}"/>${dx || dy ? `<path d="M${x + w / 2 - 17} ${y + 46}l17 20 17-20Z" fill="${arena.ledge}"/>` : ''}`;
  }).join('');
  const hazard = arena.hazards ? path('M950 130 813 277l39 31 132-158-73 43Z', '#ffad6a') + orb(820, 294, 32, '#ffcd83') : '';
  return sky + sun + skyline + platforms + hazard;
}

export function arenaArt(id) {
  const viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  const arena = ARENAS.find(map => map.id === id);
  if (arena) return svg(viewBox, terrain(arena));
  return svg(viewBox, ARENAS.map((map, i) =>
    `<g transform="translate(${(i % 4) * WIDTH / 4},${Math.floor(i / 4) * HEIGHT / 2}) scale(.25 .5)">${terrain(map)}</g>`).join('')
    + `<rect x="466" y="186" width="188" height="188" rx="40" fill="#283550" stroke="#ffedb6" stroke-width="10" transform="rotate(-11 560 280)"/>`
    + orb(525, 237, 14, cream) + orb(560, 280, 14, cream) + orb(595, 323, 14, cream));
}
