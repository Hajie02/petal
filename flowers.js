// The calendar blooms with a different flower each month. A flower is `n` petals of one shape, `w` wide, drawn in a 100 x 100 box around 0,0.
export const FLOWERS = [
  { name: 'Camellia', n: 7, shape: 'round', w: 21, color: '#e8627c', deep: '#b52a50', heart: '#ffd35c' },
  { name: 'Plum blossom', n: 5, shape: 'round', w: 28, color: '#f58fb4', deep: '#d4497f', heart: '#ffe08a' },
  { name: 'Daffodil', n: 6, shape: 'point', w: 23, color: '#ffd84d', deep: '#f0a92e', heart: '#ff8a3c' },
  { name: 'Cherry blossom', n: 5, shape: 'notch', w: 24, color: '#ffb7cd', deep: '#f07fa6', heart: '#d9486f' },
  { name: 'Peony', n: 8, shape: 'notch', w: 19, color: '#f283b6', deep: '#c13f86', heart: '#ffd76a' },
  { name: 'Hydrangea', n: 4, shape: 'round', w: 31, color: '#8fb0f5', deep: '#5c78d6', heart: '#f3f0ff' },
  { name: 'Lotus', n: 8, shape: 'point', w: 17, color: '#f7a3cf', deep: '#b865c2', heart: '#ffe27a' },
  { name: 'Sunflower', n: 13, shape: 'point', w: 11, color: '#ffc93c', deep: '#f0962a', heart: '#7a4a2b' },
  { name: 'Cosmos', n: 8, shape: 'notch', w: 18, color: '#c9a2f2', deep: '#8f5fd0', heart: '#ffd35c' },
  { name: 'Marigold', n: 11, shape: 'notch', w: 14, color: '#ffa23e', deep: '#e8652a', heart: '#ffd76a' },
  { name: 'Chrysanthemum', n: 16, shape: 'round', w: 9, color: '#ffd9a0', deep: '#e39a54', heart: '#f2b134' },
  { name: 'Poinsettia', n: 7, shape: 'point', w: 20, color: '#e5484f', deep: '#a81e3b', heart: '#ffd94f' },
];
// Half a petal as curve points going up from 0,0. The other half is its mirror.
const SHAPES = {
  round: w => [[-w * .9, -10], [-w * 1.45, -50], [0, -50]],
  point: w => [[-w * 1.15, -14], [-w * 1.3, -36], [0, -50]],
  notch: w => [[-w * .9, -10], [-w * 1.35, -36], [-w * .62, -48], [-w * .4, -51], [-w * .15, -49], [0, -44]],
};
export function petals({ n, shape, w }, turn = 0, size = 1) {
  const left = SHAPES[shape](w), right = [...left.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [0, 0]];
  return Array.from({ length: n }, (_, i) => {
    const a = (i + turn) / n * 2 * Math.PI, sin = Math.sin(a) * size, cos = Math.cos(a) * size;
    return `M0 0C${[...left, ...right].map(([x, y]) => `${(x * cos - y * sin).toFixed(1)} ${(x * sin + y * cos).toFixed(1)}`).join(' ')}Z`;
  }).join('');
}
// #bloom-4 is the plain shape behind a day in May, #art-4 the full flower. The number keeps two months on one screen apart.
export const flowerDefs = (f, m) => `<svg hidden><symbol id="bloom-${m}" viewBox="-50 -50 100 100"><path d="${petals(f)}"/><circle r="30"/></symbol>
  <symbol id="art-${m}" viewBox="-50 -50 100 100"><path d="${petals(f, .5, .98)}" fill="${f.deep}"/><path d="${petals(f, 0, .86)}" fill="${f.color}"/><path d="${petals(f, 0, .5)}" fill="${f.deep}" opacity=".3"/>
    <circle r="10" fill="${f.heart}"/>${Array.from({ length: 7 }, (_, i) => `<circle cx="${(13.5 * Math.cos(i * .898)).toFixed(1)}" cy="${(13.5 * Math.sin(i * .898)).toFixed(1)}" r="1.9" fill="${f.heart}"/>`).join('')}</symbol></svg>`;
