// The live anime picture on Home: a girl on a hill by the sea, drawn on a canvas. All art is original.
// Sizes are for a phone 390 wide and 844 tall, and get scaled to the real one. Things that stand still are drawn once and kept.
const W = 390, H = 844, SEA = 388;
const DAY_GIRL = { skin: '#ffdccb', skin2: '#eeb09c', hair: '#43303f', shine: '#8a6276', dress: '#ffffff', fold: '#c5d3f0', hat: '#f6dfa8', hat2: '#d3a765', bow: '#e2557f' };

export const THEMES = {
  sakura: {
    label: 'Sakura Morning', dark: false, tint: '#b3275a', on: '#ffffff', bg: '#fdf1f5',
    sky: ['#2f86d6', '#6fbcf2', '#c4e8fd', '#fff0f4'], cloud: ['#ffffff', '#f3f7ff', '#b4cbee'], hills: ['#8fb4dc', '#b9d3ec'], snow: '#ffffff',
    sea: ['#5fb2e6', '#2f83c4'], glint: '#ffffff', grass: ['#8fd074', '#4f9e58', '#2f7a52'], tree: ['#ffe3ec', '#ffb9cf', '#ee82a8'], bark: '#6b4550',
    sun: { x: 120, y: 60, r: 0, glow: 'rgb(255 255 255 / .5)', size: 230 }, girl: DAY_GIRL, fall: 'petals',
  },
  sunset: {
    label: 'Golden Hour', dark: false, tint: '#a63a12', on: '#ffffff', bg: '#fff3ea',
    sky: ['#3b3f8f', '#a2538f', '#ff8f6b', '#ffdf9e'], cloud: ['#ffd9b0', '#f79a86', '#84508f'], hills: ['#7d4a80', '#b56a86'], snow: '#ffcfae',
    sea: ['#ffb67a', '#8b4a86'], glint: '#fff0b8', grass: ['#c98a4a', '#7d5548', '#4a3550'], tree: ['#ffc9a8', '#f28a86', '#b2527a'], bark: '#4a2c42',
    sun: { x: 92, y: 372, r: 34, color: '#fff3c4', glow: 'rgb(255 226 140 / .85)', size: 210 }, birds: '#4a2c52',
    girl: { skin: '#ffc9a6', skin2: '#d98a72', hair: '#3a2038', shine: '#c06a5e', dress: '#ffe6cf', fold: '#d58f8c', hat: '#f2b878', hat2: '#b06a4c', bow: '#d8405c' }, fall: 'petals',
  },
  night: {
    label: 'Starry Night', dark: true, tint: '#ffb0d2', on: '#3d0c26', bg: '#0f1230',
    sky: ['#0a0f35', '#1d2466', '#4a4a9e', '#a279bd'], cloud: ['#6f73b8', '#4c4f97', '#272b66'], hills: ['#1e2360', '#34397f'], snow: '#8f95d8',
    sea: ['#4c4d9c', '#171c50'], glint: '#dfe4ff', grass: ['#2f5a6b', '#1c3a55', '#10223f'], tree: ['#d7a6dc', '#9a6bb8', '#553f8c'], bark: '#221a40',
    sun: { x: 96, y: 236, r: 24, color: '#fffbe6', glow: 'rgb(240 236 255 / .5)', size: 130 }, stars: true, lights: true,
    girl: { skin: '#d9b6cf', skin2: '#a07fae', hair: '#1c1638', shine: '#6a62ad', dress: '#d5d8ff', fold: '#8084cc', hat: '#b9a3cf', hat2: '#7a68a6', bow: '#ff8fc0' }, fall: 'fireflies',
  },
  rain: {
    label: 'Rainy Day', dark: false, tint: '#1f6276', on: '#ffffff', bg: '#eaf3f5',
    sky: ['#4b6b86', '#7596aa', '#a9c2cb', '#d9e5e4'], cloud: ['#c3d2da', '#93a9b8', '#5f7a8f'], hills: ['#7f9dab', '#a3bcc4'], snow: '#d5e2e6',
    sea: ['#8fb0ba', '#4f7886'], glint: '#eaf6f6', grass: ['#6fae86', '#3d7d68', '#265a56'], tree: ['#d3c6ee', '#a18fd6', '#6b5fae'], bark: '#473f55',
    sun: { x: 110, y: 120, r: 0, glow: 'rgb(255 255 255 / .3)', size: 200 }, umbrella: ['#ff9db4', '#e0607f'],
    girl: { ...DAY_GIRL, dress: '#fff3c9', fold: '#dbb878', bow: '#2f7f94' }, fall: 'rain',
  },
  autumn: {
    label: 'Maple Autumn', dark: false, tint: '#9c3412', on: '#ffffff', bg: '#fdf3ea',
    sky: ['#3f78b5', '#86b4d6', '#f6dcc0', '#ffe9c9'], cloud: ['#fffaf2', '#fbe6d2', '#d9b3a8'], hills: ['#a8705c', '#d0a084'], snow: '#fff3e2',
    sea: ['#8fb9cc', '#4a7f9c'], glint: '#fff4d8', grass: ['#e3b04b', '#b5792f', '#7a4a2a'], tree: ['#ffb85c', '#ee6a34', '#b52f2c'], bark: '#51332f',
    sun: { x: 110, y: 90, r: 0, glow: 'rgb(255 236 200 / .55)', size: 240 },
    girl: { ...DAY_GIRL, hair: '#5a3226', shine: '#a8674a', dress: '#fbe9d0', fold: '#c99a72', hat: '#a8513a', hat2: '#74302a', bow: '#c8452e', legs: ['#6b4038', '#4a2a28'] }, fall: 'leaves',
  },
  snow: {
    label: 'First Snow', dark: false, tint: '#2f5597', on: '#ffffff', bg: '#eff4fb',
    sky: ['#5877a8', '#8ea9cf', '#c9d8ec', '#f4eef4'], cloud: ['#f4f7fd', '#cdd9ea', '#93a8c8'], hills: ['#93a9cb', '#bccbe0'], snow: '#ffffff',
    sea: ['#a5bfdb', '#5f80ab'], glint: '#ffffff', grass: ['#ffffff', '#dfe9f6', '#a9bedb'], blades: ['#c3d3e8', '#a4b9d6'], tree: ['#ffffff', '#dbe7f6', '#a3b9d9'], bark: '#5a5266',
    sun: { x: 110, y: 120, r: 0, glow: 'rgb(255 255 255 / .35)', size: 210 }, umbrella: ['#e8536b', '#a92c48'],
    girl: { ...DAY_GIRL, dress: '#d9405c', fold: '#8c2440', bow: '#fff1e2', hat2: '#5a3340', legs: ['#4d4358', '#352e42'] }, fall: 'snow',
  },
  festival: {
    label: 'Festival Night', dark: true, tint: '#ffc06b', on: '#3f2100', bg: '#170f2b',
    sky: ['#140c33', '#2e1a5a', '#6a2f74', '#c4607a'], cloud: ['#6a4a8c', '#4a3272', '#281a4e'], hills: ['#22153f', '#3c2560'], snow: '#7a5c9c',
    sea: ['#7a3f78', '#21153f'], glint: '#ffd9a0', grass: ['#41506e', '#28304f', '#181a35'], tree: ['#ffc2a8', '#d4708e', '#743a72'], bark: '#1f1433',
    sun: { x: 110, y: 330, r: 0, glow: 'rgb(255 160 120 / .3)', size: 220 }, stars: true, lights: true, above: 'festival',
    girl: { skin: '#f0c0ae', skin2: '#b57a86', hair: '#22152f', shine: '#7a4a7c', dress: '#4a63c4', fold: '#26327c', hat: '#e8c08a', hat2: '#9a6a5c', bow: '#ff6f91' },
  },
  aurora: {
    label: 'Northern Lights', dark: true, tint: '#7fe8c4', on: '#04291f', bg: '#0a1a2b',
    sky: ['#061226', '#0d2a47', '#1b5468', '#4c9490'], cloud: ['#4f8296', '#2f5a74', '#173850'], hills: ['#173450', '#2b5670'], snow: '#bfe6ea',
    sea: ['#3a7f8c', '#0e2c46'], glint: '#c9fff0', grass: ['#a9cfe0', '#5f8dae', '#2a4d70'], blades: ['#86b4cc', '#6a98b6'], tree: ['#d8f1f6', '#8fbdd2', '#46718f'], bark: '#1c2c42',
    sun: { x: 90, y: 60, r: 0, glow: 'rgb(127 232 196 / .12)', size: 260 }, stars: true, above: 'aurora',
    girl: { skin: '#e2c6cc', skin2: '#9c8ca8', hair: '#c9d3ea', shine: '#ffffff', dress: '#6f5bb8', fold: '#3c3278', hat: '#f1f4fb', hat2: '#a8b4d0', bow: '#ff9fc4', legs: ['#3a3560', '#262347'] }, cat: '#14243a', fall: 'snow',
  },
  lavender: {
    label: 'Lavender Dream', dark: false, tint: '#6a3d9e', on: '#ffffff', bg: '#f7f2fd',
    sky: ['#6c6fc9', '#a99be2', '#e6c9ef', '#ffe9dc'], cloud: ['#ffffff', '#f1e4fa', '#c3addf'], hills: ['#8c84c8', '#b9aee0'], snow: '#fbf2ff',
    sea: ['#a9a6e6', '#6865b4'], glint: '#ffffff', grass: ['#b391e0', '#7c5cb4', '#4c3f86'], tree: ['#f1e2ff', '#c6a2ee', '#8a63c4'], bark: '#54406a',
    sun: { x: 104, y: 330, r: 0, glow: 'rgb(255 232 214 / .8)', size: 200 },
    girl: { ...DAY_GIRL, hair: '#4b3560', shine: '#9479b4', dress: '#fffaf0', fold: '#cdbde6', bow: '#7b4fc0' }, fall: 'butterflies',
  },
  candy: {
    label: 'Candy Sky', dark: false, tint: '#b41d72', on: '#ffffff', bg: '#fff0f8',
    sky: ['#6f8fe6', '#a9a6f5', '#ffc0e6', '#fff0cf'], cloud: ['#ffffff', '#ffe3f4', '#c9b4f2'], hills: ['#a99be8', '#d3b9f2'], snow: '#ffffff',
    sea: ['#a6dcf5', '#7a9ce8'], glint: '#ffffff', grass: ['#aef0d0', '#6fcfb8', '#4a94a8'], tree: ['#fff3b8', '#ffb3dc', '#c98af0'], bark: '#8a5a86',
    sun: { x: 120, y: 60, r: 0, glow: 'rgb(255 255 255 / .4)', size: 220 }, rainbow: true,
    girl: { ...DAY_GIRL, hair: '#d9689f', shine: '#ffc4e0', dress: '#fffdf4', fold: '#b9c4f7', hat: '#fff0a8', hat2: '#eab35c', bow: '#5f7fe8' }, cat: '#5f4a86', fall: 'hearts',
  },
  beach: {
    label: 'Summer Beach', dark: false, tint: '#00629b', on: '#ffffff', bg: '#eaf6fc',
    sky: ['#0f74d1', '#3fa4ec', '#a3dcfa', '#e9fbff'], cloud: ['#ffffff', '#f2fbff', '#a9d2f0'], hills: ['#4fa79a', '#8accc0'], snow: '#6cbcab',
    sea: ['#4fd8d8', '#1290c4'], glint: '#ffffff', grass: ['#ffedc2', '#f3d192', '#d6a968'], blades: ['#7cc06a', '#4c9c60'], tree: ['#c4ee8a', '#5cbf6a', '#1f8258'], bark: '#7a5238',
    sun: { x: 92, y: 236, r: 25, color: '#fffbe0', glow: 'rgb(255 250 200 / .8)', size: 120 }, birds: '#ffffff',
    girl: { ...DAY_GIRL, skin: '#ffd2b4', skin2: '#dd9a7c', hair: '#5b3a2c', shine: '#b07a50', dress: '#ffe45e', fold: '#eda23c', bow: '#ff6a5a' }, fall: 'bubbles',
  },
  meadow: {
    label: 'Fresh Meadow', dark: false, tint: '#1c6b48', on: '#ffffff', bg: '#eefaf2',
    sky: ['#2f97b8', '#76cbd4', '#cdf1e2', '#fdfbdf'], cloud: ['#ffffff', '#effbf4', '#a9d6cf'], hills: ['#6fb3a4', '#a5d6c0'], snow: '#f4fff8',
    sea: ['#7fd6d2', '#3b9caf'], glint: '#ffffff', grass: ['#b5e36a', '#5db85c', '#2c8453'], tree: ['#e6f8a0', '#8fd46a', '#3f9c5a'], bark: '#6a4c3a',
    sun: { x: 110, y: 80, r: 0, glow: 'rgb(255 255 225 / .6)', size: 240 },
    girl: { ...DAY_GIRL, hair: '#6b4326', shine: '#c08a52', dress: '#d5f2ff', fold: '#8abfe0', bow: '#f2a03c' }, fall: 'seeds',
  },
  mine: { label: 'My own', dark: false, tint: '#a8274f', on: '#ffffff', bg: '#fdf1f5', tree: ['#ffe3ec', '#ffb9cf', '#ee82a8'], fall: 'petals' },
};

function randomFrom(seed) { // the same numbers every time, so the picture never changes shape
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const { sin, cos, PI } = Math, mod = (n, m) => ((n % m) + m) % m;
const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); };
function gradient(c, y0, y1, colors) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function layer(w, h, scale, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  draw(c);
  return { canvas, w, h };
}
// Many balls make one cloud or tree top: first the whole shape, darker to the bottom, then soft light on the top left of each ball.
function puffs(c, balls, y0, y1, [light, mid, shade]) {
  c.fillStyle = gradient(c, y0, y1, [light, mid, shade]);
  balls.forEach(b => circle(c, b.x, b.y, b.r));
  for (const b of balls) {
    const low = Math.max(0, Math.min(1, (b.y - y0) / (y1 - y0))), x = b.x - b.r * .22, y = b.y - b.r * .28, r = b.r * .78;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, light + (low < .55 ? 'ff' : 'b0'));
    g.addColorStop(.45, light + (low < .55 ? 'c0' : '60'));
    g.addColorStop(1, light + '00');
    c.fillStyle = g;
    circle(c, x, y, r);
  }
}
function curve(c, points) { // a smooth line through the middle of every pair of points
  for (let i = 0; i < points.length - 1; i++) {
    const [x, y] = points[i], [nx, ny] = points[i + 1];
    c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  c.lineTo(...points.at(-1));
}

function cloud(seed, w, h, colors, scale) {
  return layer(w, h, scale, c => {
    const random = randomFrom(seed);
    puffs(c, Array.from({ length: Math.round(w / 3.4) }, () => {
      const u = random(), tall = sin(PI * u) ** .8, r = h * (.07 + .13 * random()) * (.45 + tall * .75);
      return { x: r + u * (w - 2 * r), y: h * .84 - random() * tall * h * .58, r };
    }), h * .12, h * .85, colors);
    c.globalCompositeOperation = 'destination-out'; // the flat, misty underside
    c.fillStyle = gradient(c, h * .62, h * .98, ['rgb(0 0 0 / 0)', 'rgb(0 0 0 / 1)']);
    c.fillRect(0, 0, w, h);
  });
}

function blossoms(seed, size, colors, scale) {
  return layer(size, size, scale, c => {
    const random = randomFrom(seed), mid = size / 2, spot = max => { const a = random() * 2 * PI, d = Math.sqrt(random()) * max; return [mid + cos(a) * d, mid + sin(a) * d * .8]; };
    puffs(c, Array.from({ length: 30 }, () => { const [x, y] = spot(mid * .7); return { x, y, r: size * (.07 + random() * .1) }; }), size * .05, size * .9, colors);
    for (let i = 0; i < size * 4; i++) {
      const [x, y] = spot(mid * .88);
      c.fillStyle = colors[random() < .8 - y / size * .6 ? 0 : random() < .6 ? 1 : 2]; // lighter near the top
      c.globalAlpha = .55 + random() * .45;
      circle(c, x, y, .8 + random() * 1.9);
    }
  });
}

const crest = x => 446 - 20 * sin((x + 30) / W * PI) + 5 * sin(x / 40); // the top of the hill

function build(t, scale) {
  const random = randomFrom(7), s = { t };
  if (!t.sky) return s;
  s.wear = dressed(t);
  s.back = layer(W, H, scale, c => {
    c.fillStyle = gradient(c, 0, SEA + 20, t.sky);
    c.fillRect(0, 0, W, H);
    const glow = c.createRadialGradient(t.sun.x, t.sun.y, 0, t.sun.x, t.sun.y, t.sun.size);
    glow.addColorStop(0, t.sun.glow);
    glow.addColorStop(1, 'rgb(255 255 255 / 0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);
    if (t.sun.r) { c.fillStyle = t.sun.color; circle(c, t.sun.x, t.sun.y, t.sun.r); }
    if (t.rainbow) {
      const bow = c.createRadialGradient(130, SEA + 30, 168, 130, SEA + 30, 214), colors = ['#b48cf0', '#7fb4ff', '#8fe8c0', '#fff0a0', '#ffb98a', '#ff8fb4'];
      colors.forEach((color, i) => bow.addColorStop(.1 + i * .16, color + 'a8'));
      for (const [at, i] of [[0, 0], [1, 5]]) bow.addColorStop(at, colors[i] + '00');
      c.fillStyle = bow;
      c.fillRect(0, 0, W, SEA + 20);
    }
  });
  s.front = layer(W, H, scale, c => {
    // Far hills with one big snow-topped mountain, fading into the haze above the water.
    c.fillStyle = t.hills[1];
    c.beginPath(); c.moveTo(150, SEA); curve(c, [[150, SEA], [205, 362], [250, 372], [300, 350], [350, 366], [W, 356], [W, SEA]]); c.fill();
    c.fillStyle = gradient(c, 290, SEA, [t.hills[0], t.hills[1]]);
    c.beginPath(); c.moveTo(-30, SEA); curve(c, [[-30, SEA], [30, 360], [78, 294], [104, 294], [150, 362], [222, SEA]]); c.lineTo(-30, SEA); c.fill();
    c.fillStyle = t.snow;
    c.beginPath(); c.moveTo(66, 317); c.quadraticCurveTo(76, 297, 91, 294.5); c.quadraticCurveTo(107, 297, 117, 317);
    [[110, 313], [105, 325], [98, 314], [92, 328], [85, 314], [78, 323], [73, 313], [66, 317]].forEach(p => c.lineTo(...p)); c.fill();
    c.fillStyle = gradient(c, SEA, 455, t.sea);
    c.fillRect(0, SEA, W, 80);
    if (t.lights) for (let i = 0; i < 60; i++) {
      c.fillStyle = ['#ffe9a8', '#ffc37d', '#ffffff'][i % 3];
      c.globalAlpha = .5 + random() * .5;
      circle(c, 150 + random() * 240, SEA - 1 - random() ** 3 * 14, .5 + random() * .8);
    }
    c.globalAlpha = 1;
    c.fillStyle = gradient(c, 425, 640, t.grass);
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) c.lineTo(x, crest(x));
    c.lineTo(W, H); c.fill();
    // The trunk and its branches.
    c.strokeStyle = c.fillStyle = t.bark;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(326, 462); c.bezierCurveTo(346, 410, 330, 350, 338, 270); c.lineTo(360, 270); c.bezierCurveTo(356, 350, 366, 420, 392, 466); c.fill();
    for (const [width, ...p] of [[9, 345, 300, 322, 250, 268, 226], [7, 350, 300, 368, 250, 396, 232], [5, 300, 244, 280, 210, 262, 200], [8, 348, 280, 344, 220, 330, 170]]) {
      c.lineWidth = width;
      c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke();
    }
  });
  s.clouds = [[1, 300, 150, 40, 250, 3.2], [2, 210, 90, 230, 170, 5], [3, 240, 110, 330, 268, 2.4], [4, 150, 50, 90, 128, 7]]
    .map(([seed, w, h, x, y, speed]) => ({ ...cloud(seed, w, h, t.cloud, scale), x, y, speed }));
  s.tree = [[11, 150, 262, 60], [12, 170, 300, 105], [13, 130, 236, 142], [14, 160, 318, 168], [15, 110, 212, 118]]
    .map(([seed, size, x, y]) => ({ ...blossoms(seed, size, t.tree, scale), x, y }));
  s.stars = Array.from({ length: t.stars ? 130 : 0 }, () => ({ x: random() * W, y: random() ** 1.3 * 350, r: .4 + random() ** 4 * 1.7, p: random() * 9 }));
  s.glints = Array.from({ length: 34 }, () => ({ x: random() * W, y: SEA + 3 + random() * 44, w: 5 + random() * 20, p: random() * 9 }));
  s.blades = Array.from({ length: 150 }, (_, i) => ({ x: i * 2.7 - 4 + random() * 3, h: 9 + random() * 15, p: random() * 1.2, c: (t.blades ?? t.grass)[random() < .6 ? 0 : 1] }));
  s.curtains = t.above === 'aurora' ? [['#3dffb0', 190], ['#4fd8ff', 150], ['#b06bff', 130]].map(([color, h]) => layer(4, h, 1, c => { c.fillStyle = gradient(c, 0, h, [color + '00', color + 'b0', color + '50', color + '00']); c.fillRect(0, 0, 4, h); })) : [];
  s.flowers = Array.from({ length: 34 }, () => { const x = random() * W; return { x, y: crest(x) + random() ** 1.5 * 120, r: 1.2 + random() * 1.5 }; });
  return s;
}

// Something light that hangs from (x, y) and streams to the left in the wind: hair, ribbons, a tail.
function strand(c, x, y, length, width, lean, phase, t) {
  const left = [], right = [];
  for (let i = 0; i <= 9; i++) {
    const u = i / 9, wave = sin(t * 2.5 - u * 4 + phase) * u, half = width * (1 - u ** 3) / 2 + .3;
    const px = x - lean * length * u ** 1.4 + wave * 3, py = y + length * u * (1 - lean * .45 * u) + wave * 6 * lean;
    left.push([px - half, py + half * .3]);
    right.unshift([px + half, py - half * .3]);
  }
  c.beginPath();
  c.moveTo(...left[0]);
  curve(c, left);
  c.lineTo(...right[0]);
  curve(c, right);
  c.fill();
}

// Seen from behind, looking at the sea. (0, 0) is between the feet and she is about 178 tall.
const breeze = t => .82 + .16 * sin(t * .6) + .07 * sin(t * 1.7);
function legs(c, p) { // and shoes
  const [leg, leg2] = p.legs ?? [p.skin, p.skin2];
  for (const [x, foot] of [[-7, -8], [6, 7]]) {
    c.fillStyle = leg2;
    c.beginPath(); c.moveTo(x - 5, -62); c.quadraticCurveTo(x - 5.5, -28, foot - 3, -4); c.lineTo(foot + 3, -4); c.quadraticCurveTo(x + 5.5, -28, x + 5, -62); c.fill();
    c.fillStyle = leg;
    c.beginPath(); c.moveTo(x - 4.5, -62); c.quadraticCurveTo(x - 5, -28, foot - 2.6, -4); c.lineTo(foot + 1, -4); c.quadraticCurveTo(x + 2, -28, x + 2, -62); c.fill();
    c.fillStyle = p.hat2;
    c.beginPath(); c.ellipse(foot, -2, 5, 3.4, 0, 0, 2 * PI); c.fill();
  }
}
function body(c, p, t, gust, hand, elbow) { // the dress and both arms; the right one reaches for `hand`
  const breathe = sin(t * 1.5) * .5;
  // the arm that hangs down, behind the dress
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = p.skin2; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-14, -139); c.quadraticCurveTo(-21, -118, -17, -92); c.stroke();
  c.strokeStyle = p.skin; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-14.5, -139); c.quadraticCurveTo(-21.5, -118, -17.5, -92); c.stroke();
  // the skirt: its edge runs in waves and the wind pulls it left
  const hem = u => [-34 - 17 * gust + u * (62 + 10 * gust) + sin(t * 2.2 + u * 5) * 2, -47 - 9 * gust * (1 - u) + sin(u * 10 - t * 3) * 3.2 * (1.2 - u)];
  c.fillStyle = gradient(c, -118, -42, [p.dress, p.dress, p.fold]);
  c.beginPath(); c.moveTo(-10.5, -113);
  c.quadraticCurveTo(-20 - 5 * gust, -88, ...hem(0));
  curve(c, Array.from({ length: 15 }, (_, i) => hem(i / 14)));
  c.quadraticCurveTo(19, -86, 10.5, -113); c.fill();
  c.strokeStyle = p.fold; c.lineWidth = 1.6;
  for (const u of [.14, .3, .47, .64, .82]) {
    const [x, y] = hem(u);
    c.beginPath(); c.moveTo(-7 + u * 15, -106); c.quadraticCurveTo(-13 + u * 26 - 4 * gust, -84, x + 1, y - 3); c.stroke();
  }
  // back of the dress, neck and waist ribbon
  c.fillStyle = p.skin;
  c.beginPath(); c.moveTo(-4, -158); c.lineTo(4, -158); c.lineTo(5, -146); c.quadraticCurveTo(15, -145, 16, -137); c.lineTo(-16, -137); c.quadraticCurveTo(-15, -145, -5, -146); c.fill();
  c.fillStyle = gradient(c, -146, -110, [p.dress, p.fold]);
  c.beginPath(); c.moveTo(-15, -141 + breathe); c.quadraticCurveTo(0, -132, 15, -141 + breathe); c.quadraticCurveTo(13, -124, 10.5, -112); c.lineTo(-10.5, -112); c.quadraticCurveTo(-13, -124, -15, -141 + breathe); c.fill();
  c.fillStyle = p.bow;
  c.fillRect(-11, -116, 22, 4.5);
  strand(c, 2, -114, 44, 5, .75 * gust, 1, t);
  strand(c, 4, -114, 36, 4.5, .55 * gust, 2.4, t);
  for (const [color, width, dx] of [[p.skin2, 6.4, 0], [p.skin, 4.4, -.6]]) {
    c.strokeStyle = color; c.lineWidth = width;
    c.beginPath(); c.moveTo(13.5 + dx, -139); c.lineTo(elbow[0] + dx, elbow[1]); c.lineTo(hand[0] + dx, hand[1]); c.stroke();
  }
}
function longHair(c, p, t, gust) { // the head, then locks from the longest at the back to the shine on top
  c.fillStyle = p.hair;
  c.beginPath(); c.ellipse(0, -164, 14.5, 15.5, 0, 0, 2 * PI); c.fill();
  for (let i = 0; i < 9; i++) strand(c, -10 + i * 2.5, -160, 78 - Math.abs(i - 4) * 5, 10, (.42 + i * .035) * gust, i * .55, t);
  c.fillStyle = p.shine;
  c.globalAlpha = .6;
  for (const [x, length, phase] of [[-7, 60, .4], [-1, 68, 1.5], [5, 56, 2.7]]) strand(c, x, -154, length, 2.4, (.46 + x * .008) * gust, phase, t);
  c.globalAlpha = 1;
}
function strawHat(c, p, t, gust) {
  c.save();
  c.translate(0, -174); c.rotate(-.07 + sin(t * 1.3) * .02);
  c.fillStyle = p.hat2;
  c.beginPath(); c.ellipse(0, 2, 30, 9, 0, 0, 2 * PI); c.fill();
  c.fillStyle = p.hat;
  c.beginPath(); c.ellipse(-1, 0, 29.5, 8, 0, 0, 2 * PI); c.fill();
  c.beginPath(); c.moveTo(-15, -1); c.bezierCurveTo(-15, -23, 15, -23, 15, -1); c.quadraticCurveTo(0, 5, -15, -1); c.fill();
  c.fillStyle = p.bow;
  c.beginPath(); c.moveTo(-15.2, -6); c.quadraticCurveTo(0, 0, 15.2, -6); c.lineTo(15, -.5); c.quadraticCurveTo(0, 5.5, -15, -.5); c.fill();
  strand(c, -11, -1, 40, 4.5, .95 * gust, .3, t);
  strand(c, -10, 0, 31, 4, .75 * gust, 1.9, t);
  c.restore();
}
const HOLD = [[23, -146], [25, -124]]; // hand and elbow when she holds the umbrella
function girl(c, p, t, umbrella) {
  const gust = breeze(t), [hand, elbow] = umbrella ? HOLD : [[19, -171], [31, -150]];
  legs(c, p);
  body(c, p, t, gust, hand, elbow);
  longHair(c, p, t, gust);
  if (umbrella) parasol(c, umbrella, t, hand); else strawHat(c, p, t, gust);
}
function parasol(c, [light, shade], t, [hx, hy]) {
  c.save();
  c.translate(hx, hy); c.rotate(-.2 + sin(t * .9) * .025);
  c.strokeStyle = '#6b4a4a'; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -74); c.stroke();
  c.fillStyle = gradient(c, -76, -28, [light, light, shade]);
  c.beginPath(); c.moveTo(-60, -30); c.bezierCurveTo(-50, -88, 50, -88, 60, -30);
  for (let i = 5; i >= 0; i--) c.quadraticCurveTo(-60 + i * 20 + 10, -40, -60 + i * 20, -30);
  c.fill();
  c.strokeStyle = shade; c.lineWidth = 1.2;
  for (const x of [-40, -20, 0, 20, 40]) { c.beginPath(); c.moveTo(0, -74); c.quadraticCurveTo(x * .9, -66, x, -31); c.stroke(); }
  c.restore();
}
function cat(c, t, color) {
  c.fillStyle = color;
  c.save();
  c.scale(-1, 1);
  strand(c, -7, -5, 26, 5, 1.15 + sin(t * .9) * .3, 0, t * .7);
  c.restore();
  c.beginPath(); c.moveTo(-9, 0); c.bezierCurveTo(-11, -14, -6, -21, 0, -21); c.bezierCurveTo(6, -21, 11, -14, 9, 0); c.fill();
  circle(c, 0, -24, 7.2);
  const twitch = sin(t * .8) > .96 ? 1.5 : 0;
  c.beginPath(); c.moveTo(-7, -25); c.lineTo(-6.5 - twitch, -35); c.lineTo(-1, -30); c.lineTo(1, -30); c.lineTo(6.5, -35); c.lineTo(7, -25); c.fill();
}

// Small shapes that sail down to the left. Each `shape` draws one, `size` big, around (0, 0).
const drift = (shape, big = 1) => (c, t, colors) => {
  const random = randomFrom(21);
  for (let i = 0; i < 34; i++) {
    const size = 3 + random() * 4.5, speed = 16 + size * 5, a = random() * 9;
    const x = mod(random() * 450 - t * speed * .8 + sin(t * .9 + a) * 16, 450) - 30, y = mod(random() * 900 + t * speed, 900) - 30;
    c.save();
    c.translate(x, y); c.rotate(a + t * (.5 + random())); c.scale(1, .35 + .65 * Math.abs(sin(t * 1.3 + a)));
    c.fillStyle = colors[i % 3];
    c.globalAlpha = .92;
    c.beginPath(); shape(c, size * big); c.fill();
    c.restore();
  }
};
const LEAF = [[0, -1.1], [.22, -.62], [.5, -.75], [.46, -.42], [1, -.35], [.72, -.02], [.82, .2], [.3, .3], [.07, .42], [.06, .95]]; // the right half of a maple leaf

// --- the other characters, also seen from behind ---
function star(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y - r);
  for (const [a, b] of [[r, 0], [0, r], [-r, 0], [0, -r]]) c.quadraticCurveTo(x, y, x + a, y + b);
  c.fill();
}
function sparkles(c, t, x, y, colors, count, far) { // they leave (x, y) and fade away to the left
  for (let i = 0; i < count; i++) {
    const k = mod(t * .3 + i / count, 1);
    c.globalAlpha = sin(k * PI) * .95;
    c.fillStyle = colors[i % colors.length];
    star(c, x - k * far * (.7 + .3 * sin(i * 5)), y + sin(i * 2.4 + t * .8) * (4 + 14 * k), 2 + 4.5 * (1 - k) + (i % 3));
  }
  c.globalAlpha = 1;
}
function makeupBrush(c, p, size) { // stands on (0, 0)
  c.lineCap = 'round'; c.strokeStyle = p.handle; c.lineWidth = size * .11;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -size * .55); c.stroke();
  c.fillStyle = p.gold; c.fillRect(-size * .09, -size * .7, size * .18, size * .18);
  c.fillStyle = p.powder;
  c.beginPath(); c.moveTo(-size * .09, -size * .68); c.quadraticCurveTo(-size * .3, -size, 0, -size * 1.08); c.quadraticCurveTo(size * .3, -size, size * .09, -size * .68); c.fill();
}
function makeupCase(c, p) {
  c.fillStyle = p.case2;
  c.beginPath(); c.moveTo(-20, -21); c.lineTo(-24, -45); c.quadraticCurveTo(-24, -48, -21, -48); c.lineTo(13, -48); c.quadraticCurveTo(16, -48, 17, -45); c.lineTo(20, -21); c.fill();
  c.fillStyle = gradient(c, -44, -24, ['#ffffff', p.mirror]); // the mirror in the lid
  c.beginPath(); c.moveTo(-15.5, -24); c.lineTo(-19, -44); c.lineTo(12, -44); c.lineTo(15, -24); c.fill();
  [p.powder, '#e2445c', '#ffb36b', '#b06bd0', p.gold].forEach((color, i) => { // lipsticks and small bottles
    c.fillStyle = color; c.fillRect(-14 + i * 6.4, -27 - (i % 2) * 3, 3.8, 8 + (i % 2) * 3);
  });
  c.fillStyle = p.case;
  c.beginPath(); c.roundRect(-21, -22, 42, 22, 3.5); c.fill();
  c.fillStyle = p.case2; c.fillRect(-21, -13, 42, 1.6);
  c.fillStyle = p.gold;
  c.beginPath(); c.roundRect(-4, -15.5, 8, 6.5, 1.5); c.fill();
}
function artist(c, p, t, umbrella) {
  const gust = breeze(t), [hand, elbow] = umbrella ? HOLD : [[31, -163], [30, -136]];
  c.save(); c.translate(-62, 8); makeupCase(c, p); c.restore();
  legs(c, p);
  body(c, p, t, gust, hand, elbow);
  // her apron from behind: straps that cross and a big bow
  c.strokeStyle = p.bow; c.lineWidth = 3.6;
  c.beginPath(); c.moveTo(-11.5, -143); c.lineTo(9, -115); c.moveTo(11.5, -143); c.lineTo(-9, -115); c.stroke();
  c.fillStyle = p.bow;
  for (const side of [-1, 1]) { c.beginPath(); c.moveTo(0, -113); c.bezierCurveTo(side * 6, -124, side * 19, -122, side * 16, -111); c.bezierCurveTo(side * 15, -105, side * 6, -106, 0, -113); c.fill(); }
  c.fillStyle = p.gold; circle(c, 0, -113, 3);
  // brushes in a pouch on her belt
  for (const [x, tilt, size] of [[10, -.1, 21], [14, .08, 25], [18, .26, 20]]) { c.save(); c.translate(x, -101); c.rotate(tilt); makeupBrush(c, p, size); c.restore(); }
  c.fillStyle = p.pouch;
  c.beginPath(); c.roundRect(6.5, -106, 15, 15, 3); c.fill();
  // hair up in a bun, with a brush through it
  c.fillStyle = p.hair;
  for (const [x, length, phase] of [[-6, 17, 0], [4, 13, 1.7]]) strand(c, x, -152, length, 3.4, .45 * gust, phase, t);
  c.beginPath(); c.ellipse(0, -164, 14.3, 15.5, 0, 0, 2 * PI); c.fill();
  c.save(); c.translate(19, -173); c.rotate(-1.08); makeupBrush(c, p, 39); c.restore();
  c.fillStyle = p.hair; circle(c, -1, -184, 11);
  c.strokeStyle = p.shine; c.lineWidth = 1.9; c.globalAlpha = .7;
  for (const [x, y, size, from, to] of [[-1, -184, 7, 3.4, 5.4], [-1, -184, 3.4, .4, 3], [-1, -160, 11, 3.5, 4.4]]) { c.beginPath(); c.arc(x, y, size, from, to); c.stroke(); }
  c.globalAlpha = 1;
  c.fillStyle = p.bow;
  c.beginPath(); c.ellipse(-.5, -174.5, 9, 2.7, 0, 0, 2 * PI); c.fill();
  if (umbrella) return parasol(c, umbrella, t, hand);
  const turn = .2 + sin(t * 2.2) * .3; // she twirls a big brush
  c.save(); c.translate(...hand); c.rotate(turn); c.translate(0, 7); makeupBrush(c, p, 38); c.restore();
  c.fillStyle = p.skin; circle(c, ...hand, 3);
  sparkles(c, t, hand[0] + sin(turn) * 32, hand[1] - cos(turn) * 32, [p.powder, '#ffffff', p.gold], 9, 74);
}
function boy(c, p, t, gust, hand, elbow) {
  c.fillStyle = p.pants;
  c.beginPath(); c.moveTo(-12, -92);
  for (const point of [[-10.5, -40], [-9.5, -3], [-2.5, -3], [-.6, -62], [.6, -62], [2.8, -3], [9.8, -3], [10.5, -40], [12, -92]]) c.lineTo(...point);
  c.fill();
  c.fillStyle = p.shoes;
  for (const x of [-6.2, 6.4]) { c.beginPath(); c.ellipse(x, -1.8, 5.6, 3.4, 0, 0, 2 * PI); c.fill(); }
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = p.coat2; c.lineWidth = 8.5; // one hand is in his pocket
  c.beginPath(); c.moveTo(15, -137); c.lineTo(21.5, -112); c.lineTo(12.5, -94); c.stroke();
  c.fillStyle = p.skin2; c.fillRect(-4.8, -157, 9.6, 14);
  c.fillStyle = gradient(c, -148, -84, [p.coat, p.coat, p.coat2]);
  c.beginPath(); c.moveTo(-9, -148); c.quadraticCurveTo(-18.5, -146, -19, -135); c.lineTo(-14, -85); c.quadraticCurveTo(0, -81, 14, -85); c.lineTo(19, -135); c.quadraticCurveTo(18.5, -146, 9, -148); c.fill();
  c.fillStyle = p.coat2; c.fillRect(-13.8, -89, 27.6, 3.4);
  c.beginPath(); c.ellipse(0, -139, 11.5, 8.5, 0, 0, 2 * PI); c.fill(); // his hood
  c.fillStyle = p.coat;
  c.beginPath(); c.ellipse(0, -141.5, 9.5, 6.5, 0, 0, 2 * PI); c.fill();
  for (const [color, width] of [[p.coat2, 9], [p.coat, 7]]) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(-15, -138); c.lineTo(...elbow); c.lineTo(...hand); c.stroke(); }
  c.fillStyle = p.skin; circle(c, ...hand, 3.6);
  c.fillStyle = p.bow; // scarf
  for (const [x, length, phase] of [[1, 40, .5], [6, 32, 2]]) strand(c, x, -148, length, 7, .5 * gust, phase, t);
  c.beginPath(); c.ellipse(0, -150, 12, 5, 0, 0, 2 * PI); c.fill();
  c.fillStyle = p.skin2; for (const x of [-13.4, 13.4]) circle(c, x, -163, 2.7);
  c.fillStyle = p.his;
  c.beginPath(); c.ellipse(0, -167, 13.8, 14.5, 0, 0, 2 * PI); c.fill();
  for (const [a, size] of [[-2.35, 2], [-1.75, 1], [-1.15, 2], [-.6, 3], [-.05, 5], [.5, 3], [1.1, 2], [1.7, 1], [2.3, 2], [2.8, 3], [3.35, 3]]) { // messy ends
    c.save(); c.translate(0, -167); c.rotate(a + sin(t * 2 + a) * .03);
    c.beginPath(); c.moveTo(-5, -11); c.quadraticCurveTo(-3, -14 - size * .4, -4 - size * .3, -13.2 - size * .7); c.quadraticCurveTo(3, -15 - size * .3, 5.5, -10); c.fill();
    c.restore();
  }
  c.strokeStyle = p.shine; c.lineWidth = 1.8; c.globalAlpha = .55;
  c.beginPath(); c.arc(0, -165, 9.5, 3.7, 4.9); c.stroke();
  c.globalAlpha = 1;
}
function couple(c, p, t, umbrella) {
  const gust = breeze(t), meet = umbrella ? [0, -150] : [0, -91], lean = .13 + .05 * sin(t * .5); // where their hands are, and her head on his shoulder
  const from = (x, size, [a, b]) => [(a - x) / size, b / size];
  c.save(); c.translate(20, 0); c.scale(1.08, 1.08); boy(c, p, t, gust, from(20, 1.08, meet), umbrella ? [-20, -122] : [-19, -112]); c.restore();
  c.save(); c.translate(-20, 2); c.scale(.96, .96);
  legs(c, p);
  body(c, p, t, gust, from(-20, .96, meet), umbrella ? [21, -124] : [19, -115]);
  c.translate(3, -150); c.rotate(lean); c.translate(0, 150);
  longHair(c, p, t, gust);
  c.fillStyle = p.bow; // a ribbon in her hair
  for (const side of [-1, 1]) { c.beginPath(); c.moveTo(0, -168); c.quadraticCurveTo(side * 6, -177, side * 12, -173); c.quadraticCurveTo(side * 12, -164, 0, -168); c.fill(); }
  circle(c, 0, -168, 2.4);
  c.restore();
  if (umbrella) { c.save(); c.translate(...meet); c.rotate(.17); c.scale(1.35, 1.25); parasol(c, umbrella, t, [0, 0]); c.restore(); }
}
function witch(c, p, t) {
  const gust = breeze(t), up = sin(t * 1.1) * 6;
  c.globalAlpha = .18; c.fillStyle = '#000000';
  c.beginPath(); c.ellipse(-6, 1, 46 - up, 4, 0, 0, 2 * PI); c.fill();
  c.globalAlpha = 1;
  c.save(); c.translate(-6, -25 - up); c.scale(.88, .88); c.rotate(-.06 + sin(t * .9) * .03);
  sparkles(c, t, -78, -58, [p.gold, '#ffffff', p.powder], 13, 120);
  // the broom flies to the right
  const w = sin(t * 3) * 2;
  c.lineCap = 'round'; c.strokeStyle = p.handle; c.lineWidth = 4.6;
  c.beginPath(); c.moveTo(-46, -61); c.lineTo(84, -73); c.stroke();
  c.fillStyle = gradient(c, -76, -44, [p.straw, p.straw2]);
  c.beginPath(); c.moveTo(-38, -66); c.quadraticCurveTo(-62, -78, -92, -72 + w); c.lineTo(-86, -65 + w); c.lineTo(-97, -61 + w); c.lineTo(-86, -56 + w); c.lineTo(-93, -47 + w); c.quadraticCurveTo(-60, -46, -38, -57); c.fill();
  c.strokeStyle = p.straw2; c.lineWidth = 1.2;
  for (const y of [-8, 0, 8]) { c.beginPath(); c.moveTo(-42, -61 + y * .4); c.quadraticCurveTo(-64, -61 + y * 1.1, -84, -60 + y + w); c.stroke(); }
  c.fillStyle = p.bow; c.fillRect(-44, -67, 5, 11);
  c.save(); c.translate(58, -72); c.rotate(-.05); cat(c, t, p.cat); c.restore();
  // she sits on it, so only half of her legs shows
  c.save(); c.translate(1, -62); c.rotate(sin(t * 1.3) * .07); c.scale(1, .62); c.translate(0, 62); legs(c, p); c.restore();
  body(c, p, t, gust, [28, -70], [25, -106]);
  // cape
  const hem = u => [-62 - 16 * gust + u * (68 + 10 * gust) + sin(t * 2.4 + u * 5) * 2.5, -92 + u * 17 + sin(u * 9 - t * 3.2) * 4 * (1.2 - u)], edge = Array.from({ length: 13 }, (_, i) => hem(i / 12));
  c.fillStyle = gradient(c, -146, -74, [p.cape, p.cape2]);
  c.beginPath(); c.moveTo(-14.5, -143); c.quadraticCurveTo(-32, -122, ...edge[0]); curve(c, edge); c.quadraticCurveTo(16, -112, 15, -142); c.quadraticCurveTo(0, -150, -14.5, -143); c.fill();
  c.strokeStyle = p.gold; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(...edge[0]); curve(c, edge); c.stroke();
  longHair(c, p, t, gust);
  // the pointed hat, its tip bends in the wind
  c.translate(0, -173); c.rotate(-.06 + sin(t * 1.3) * .02);
  const tip = [-30 + sin(t * 1.8) * 3, -42 + cos(t * 1.8) * 2];
  c.fillStyle = p.cape2;
  c.beginPath(); c.ellipse(0, 2.5, 37, 10, 0, 0, 2 * PI); c.fill();
  c.fillStyle = p.cape;
  c.beginPath(); c.ellipse(-1, 0, 36, 8.5, 0, 0, 2 * PI); c.fill();
  c.beginPath(); c.moveTo(-17, -1); c.bezierCurveTo(-14, -20, -15, -36, ...tip); c.bezierCurveTo(-6, -52, 11, -34, 17, -1); c.quadraticCurveTo(0, 6, -17, -1); c.fill();
  c.fillStyle = p.bow;
  c.beginPath(); c.moveTo(-16.6, -8); c.quadraticCurveTo(0, -1, 15.8, -8); c.lineTo(17, -1); c.quadraticCurveTo(0, 6, -17, -1); c.fill();
  c.fillStyle = p.gold; star(c, tip[0], tip[1] + 5, 6.5); circle(c, 0, -.5, 3);
  c.restore();
}

// Who is on Home. `colors` are what they always wear; skin, hair and the rest come from the theme.
export const PEOPLE = {
  girl: { label: 'Sea Girl', draw: girl, colors: {} },
  artist: { label: 'Makeup Artist', draw: artist, colors: { dress: '#ffd0dc', fold: '#dd809e', bow: '#5b2f55', pouch: '#8a5a3c', case: '#f2799c', case2: '#a83f66', mirror: '#bfe0f5', handle: '#6a3b52', powder: '#ff8fb4', gold: '#ffd27a' } },
  couple: { label: 'The Couple', draw: couple, colors: { coat: '#5f86c4', coat2: '#38568c', pants: '#3b3f5c', shoes: '#f4efe8', his: '#2f2430' } },
  witch: { label: 'Little Witch', draw: witch, colors: { dress: '#9a7be0', fold: '#5c3fa6', cape: '#5a3fa8', cape2: '#34236e', bow: '#ff9d5c', handle: '#8a5a3a', straw: '#f2c66b', straw2: '#b5813a', powder: '#ff9fd0', gold: '#ffdc73' }, flies: true },
};
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => { const [x, y] = [a, b].map(color => parseInt(color.slice(i, i + 2), 16)); return Math.round(x + (y - x) * k).toString(16).padStart(2, '0'); }).join('');
// Their own colors take on a little of the light in the theme.
const dressed = t => Object.fromEntries(Object.entries(PEOPLE).map(([who, { colors }]) => [who, { cat: t.cat ?? t.girl.hair, ...t.girl, ...Object.fromEntries(Object.entries(colors).map(([part, color]) => [part, mix(color, t.hills[0], t.dark ? .22 : .1)])) }]));

const falling = {
  petals: drift((c, n) => { c.moveTo(0, n); c.bezierCurveTo(-n * 1.1, 0, -n * .7, -n, 0, -n * .6); c.bezierCurveTo(n * .7, -n, n * 1.1, 0, 0, n); }),
  leaves: drift((c, n) => { for (const [x, y] of LEAF) c.lineTo(x * n, y * n); for (const [x, y] of LEAF.toReversed()) c.lineTo(-x * n, y * n); }, 1.4),
  hearts: drift((c, n) => { c.moveTo(0, n); c.bezierCurveTo(-n * 1.9, -n * .3, -n * .8, -n * 1.4, 0, -n * .45); c.bezierCurveTo(n * .8, -n * 1.4, n * 1.9, -n * .3, 0, n); }, 1.1),
  snow(c, t) {
    const random = randomFrom(52);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 80; i++) {
      const r = .8 + random() ** 2 * 3, a = random() * 9;
      c.globalAlpha = .5 + random() * .45;
      circle(c, mod(random() * 450 - t * (5 + r * 4) + sin(t * .7 + a) * 12, 450) - 30, mod(random() * 900 + t * (14 + r * 13), 900) - 30, r);
    }
    c.globalAlpha = 1;
  },
  butterflies(c, t, colors) {
    const random = randomFrom(64);
    for (let i = 0; i < 9; i++) {
      const a = random() * 9, size = 4.5 + random() * 3.5, flap = .25 + .75 * Math.abs(cos(t * 5 + a));
      c.save();
      c.translate(mod(random() * 440 - t * (7 + random() * 8) + sin(t * .8 + a) * 20, 440) - 25, 225 + random() * 250 + sin(t * 1.1 + a * 2) * 16);
      c.rotate(-.5 + sin(t * .8 + a) * .3); c.scale(flap, 1);
      for (const side of [-1, 1]) {
        c.fillStyle = [colors[0], '#ffd98a', '#ff9fc8'][i % 3];
        c.beginPath(); c.ellipse(side * size * .75, -size * .4, size * .85, size * .65, side * -.6, 0, 2 * PI); c.fill();
        c.beginPath(); c.ellipse(side * size * .55, size * .5, size * .55, size * .5, side * .5, 0, 2 * PI); c.fill();
      }
      c.fillStyle = '#4b3560';
      c.beginPath(); c.ellipse(0, 0, .9 / flap, size * .75, 0, 0, 2 * PI); c.fill();
      c.restore();
    }
  },
  bubbles(c, t) {
    const random = randomFrom(71);
    c.strokeStyle = c.fillStyle = '#ffffff';
    for (let i = 0; i < 24; i++) {
      const r = 2.5 + random() ** 2 * 9, a = random() * 9, x = random() * W + sin(t * .8 + a) * 12, y = mod(random() * 900 - t * (12 + r * 2), 900) - 30;
      c.globalAlpha = .16; circle(c, x, y, r);
      c.globalAlpha = .8; c.lineWidth = 1;
      c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.stroke();
      circle(c, x - r * .35, y - r * .4, r * .17);
    }
    c.globalAlpha = 1;
  },
  seeds(c, t) { // dandelion fluff
    const random = randomFrom(83);
    c.strokeStyle = c.fillStyle = '#ffffff'; c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const size = 4 + random() * 5, a = random() * 9;
      c.save();
      c.translate(mod(random() * 450 - t * (14 + size * 3), 450) - 30, mod(random() * 700 - t * (3 + size * .6), 700) - 20 + sin(t * .9 + a) * 10);
      c.rotate(.35 + sin(t * .7 + a) * .3);
      c.globalAlpha = .95; c.lineWidth = .8;
      c.beginPath();
      for (let k = -3; k <= 3; k++) { c.moveTo(0, 0); c.lineTo(sin(k * .42) * size, -cos(k * .42) * size); }
      c.moveTo(0, 0); c.lineTo(0, size * 1.1); c.stroke();
      c.fillStyle = '#7a5a34'; circle(c, 0, size * 1.2, 1);
      c.restore();
    }
  },
  fireflies(c, t) {
    const random = randomFrom(33);
    for (let i = 0; i < 26; i++) {
      const a = random() * 9, x = random() * W + sin(t * .5 + a) * 22, y = 330 + random() * 330 + cos(t * .4 + a * 2) * 18;
      c.globalAlpha = Math.max(0, sin(t * 1.4 + a * 3)) * .9;
      c.fillStyle = 'rgb(255 238 140 / .25)'; circle(c, x, y, 6);
      c.fillStyle = '#fff6b8'; circle(c, x, y, 1.7);
    }
    const k = mod(t, 6) / .8; // a shooting star every six seconds
    if (k < 1) {
      const n = Math.floor(t / 6), x = 330 - mod(n * 97, 180) - k * 150, y = 40 + mod(n * 53, 110) + k * 62;
      const g = c.createLinearGradient(x, y, x + 74, y - 31);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgb(255 255 255 / 0)');
      c.globalAlpha = sin(k * PI); c.strokeStyle = g; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 74, y - 31); c.stroke();
    }
    c.globalAlpha = 1;
  },
  rain(c, t) {
    const random = randomFrom(45);
    c.strokeStyle = '#f2fbff'; c.lineCap = 'round';
    for (let i = 0; i < 95; i++) {
      const near = random(), length = 9 + near * 15;
      const y = mod(random() * 900 + t * (420 + near * 380), 900) - 30, x = mod(random() * 480 - y * .16, 480) - 40;
      c.globalAlpha = .22 + near * .4; c.lineWidth = .7 + near * .8;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - length * .16, y + length); c.stroke();
    }
    c.globalAlpha = 1;
  },
};

// What happens in the sky, behind the mountains, the tree and the girl.
const above = {
  festival(c, t) {
    const random = randomFrom(95);
    for (let i = 0; i < 15; i++) { // paper lanterns rise from the town
      const n = 4 + random() ** 2 * 7, x = random() * W + sin(t * .4 + random() * 9) * 9, y = mod(random() * 400 - t * (4 + n * .7), 400);
      c.globalAlpha = Math.min(1, y / 90);
      c.fillStyle = 'rgb(255 180 90 / .2)'; circle(c, x, y, n * 2.1);
      c.fillStyle = gradient(c, y - n, y + n, ['#e8793f', '#ffb45e', '#fff0b4']);
      c.beginPath(); c.moveTo(x - n * .55, y + n); c.quadraticCurveTo(x - n, y - n * .9, x, y - n); c.quadraticCurveTo(x + n, y - n * .9, x + n * .55, y + n); c.fill();
    }
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { // fireworks take turns, a new one about every second
      const turn = t / 3.6 + i / 3, n = Math.floor(turn), k = turn - n, luck = randomFrom(n * 13 + i * 101);
      const x = 45 + luck() * 210, y = 175 + luck() * 100, big = 48 + luck() * 34, color = ['#ffd36b', '#ff8fb8', '#8fe0ff', '#c9a6ff', '#9ff0b8'][Math.floor(luck() * 5)];
      if (k < .2) {
        const up = SEA - (SEA - y) * (k / .2);
        c.globalAlpha = .8; c.strokeStyle = '#ffe9c0'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(x, up); c.lineTo(x, up + 16); c.stroke();
        continue;
      }
      const b = (k - .2) / .8, fade = 1 - b ** 2;
      for (const [part, rays] of [[1, 26], [.62, 16], [.3, 9]]) {
        const far = big * part * (1 - (1 - b) ** 3);
        c.strokeStyle = part === .62 ? '#ffffff' : color; c.lineWidth = 2.1;
        c.globalAlpha = fade * .9;
        c.beginPath();
        for (let j = 0; j < rays; j++) {
          const a = j / rays * 2 * PI + part, near = far * (.72 + b * .2);
          c.moveTo(x + cos(a) * near, y + sin(a) * near + b * b * 15); c.lineTo(x + cos(a) * far, y + sin(a) * far + b * b * 20);
        }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  },
  aurora(c, t, s) {
    c.globalCompositeOperation = 'lighter';
    s.curtains.forEach((k, i) => {
      for (let x = -4; x < W; x += 4) {
        const y = 40 + i * 48 + sin(x * .012 + t * .22 + i * 2) * 34 + sin(x * .031 - t * .3 + i) * 13, tall = k.h * (.75 + .25 * sin(x * .05 + t * .5 + i));
        c.globalAlpha = .38 + .16 * sin(x * .045 - t * .6 + i * 3) + .1 * sin(x * .19 + t * .8);
        c.drawImage(k.canvas, x, y, 4.2, tall);
      }
    });
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  },
};

function draw(c, s, t, who) {
  const { t: theme } = s;
  if (s.back) {
    const put = (l, x = 0, y = 0) => c.drawImage(l.canvas, x, y, l.w, l.h);
    put(s.back);
    c.fillStyle = '#ffffff';
    for (const star of s.stars) { c.globalAlpha = .35 + .65 * Math.abs(sin(t * .8 + star.p)); circle(c, star.x, star.y, star.r); }
    c.globalAlpha = 1;
    for (const k of s.clouds) put(k, mod(k.x - t * k.speed + k.w, W + k.w) - k.w, k.y);
    above[theme.above]?.(c, t, s);
    if (theme.birds) {
      c.strokeStyle = theme.birds; c.lineWidth = 1.7; c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const x = mod(60 + i * 17 + t * 9, W + 60) - 30, y = 262 + (i % 3) * 13 + sin(t + i) * 3, flap = sin(t * 6 + i * 1.7) * 3.4;
        c.beginPath(); c.moveTo(x - 7, y - flap); c.quadraticCurveTo(x - 3, y - 2, x, y); c.quadraticCurveTo(x + 3, y - 2, x + 7, y - flap); c.stroke();
      }
    }
    put(s.front);
    c.fillStyle = theme.glint;
    for (const g of s.glints) {
      c.globalAlpha = Math.max(0, sin(t * 1.6 + g.p)) * .75;
      if (g.y < crest(g.x) - 2) c.fillRect(g.x - g.w / 2 + sin(t * .5 + g.p) * 5, g.y, g.w, 1.3);
    }
    c.globalAlpha = 1;
    s.tree.forEach((k, i) => put(k, k.x + sin(t * .7 + i) * 2.4, k.y + cos(t * .55 + i * 2) * 1.6));
    c.save(); c.translate(168, crest(168) + 5); PEOPLE[who].draw(c, s.wear[who], t, theme.umbrella); c.restore();
    if (!PEOPLE[who].flies) { c.save(); c.translate(232, crest(232) + 1); c.scale(1.15, 1.15); cat(c, t, s.wear[who].cat); c.restore(); } // the witch takes the cat with her
    c.lineCap = 'round'; c.lineWidth = 1.7;
    for (const b of s.blades) {
      const y = crest(b.x) + 3, bend = -b.h * (.28 + .3 * sin(t * 1.7 + b.x * .025 + b.p));
      c.strokeStyle = b.c;
      c.beginPath(); c.moveTo(b.x, y); c.quadraticCurveTo(b.x, y - b.h * .6, b.x + bend, y - b.h); c.stroke();
    }
    c.fillStyle = theme.tree[0];
    for (const f of s.flowers) circle(c, f.x, f.y, f.r);
  }
  falling[theme.fall]?.(c, t, theme.tree);
}

let frame, run = 0, kept;
export function stopScene() { cancelAnimationFrame(frame); run++; }
export function startScene(canvas, id, moving, who) {
  stopScene();
  const me = run, box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
  const scale = Math.max(box.width / W, box.height / H) * dpr;
  if (kept?.id !== id || kept.scale !== scale) kept = { id, scale, scene: build(THEMES[id], scale) };
  canvas.width = box.width * dpr;
  canvas.height = box.height * dpr;
  const c = canvas.getContext('2d'), side = (canvas.width / scale - W) / 2;
  let last = -99;
  const paint = now => {
    if (me !== run) return;
    if (now - last > 30) { // 30 pictures a second is smooth enough and easy on the battery
      last = now;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(scale, 0, 0, scale, side * scale, 0);
      draw(c, kept.scene, 40 + now / 1000, who);
    }
    if (moving) frame = requestAnimationFrame(paint);
  };
  paint(performance.now());
}
// One picture that does not move, for each theme and character button. They are drawn once and kept, and the first time one by one, so the page opens at once.
const stills = {};
export async function stillScenes(canvases) {
  const width = 220, height = width * 1.2, name = ({ still, who, near }) => [still, near, who].join();
  const show = (canvas, still) => { Object.assign(canvas, { width, height }); canvas.getContext('2d').drawImage(still, 0, 0); };
  const todo = [];
  for (const canvas of canvases) {
    const old = name({ ...canvas.dataset, who: '' }), still = stills[name(canvas.dataset)] ?? Object.entries(stills).findLast(([key]) => key.startsWith(old))?.[1]; // someone else is better than an empty button
    if (still) show(canvas, still);
    if (still !== stills[name(canvas.dataset)] || !still) todo.push(canvas);
  }
  for (const canvas of todo) {
    await new Promise(done => setTimeout(done));
    if (!canvas.isConnected) return; // she went on to another page
    const { still, who, near } = canvas.dataset, scale = width / W * (near ? 1.6 : 1.08), [x, y] = near ? [44, 192] : [8 / scale, 105];
    show(canvas, stills[name(canvas.dataset)] ??= layer(width, height, 1, c => { c.setTransform(scale, 0, 0, scale, -x * scale, -y * scale); draw(c, build(THEMES[still], scale), 41, who); }).canvas);
  }
}
