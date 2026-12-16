// 不用地图，自己摆一个小村：最小的例子，从这里改起最容易（12 秒，首尔、京都、老家都能这么摆）
// A hand-made village, no map needed. The shortest starting point.
const R = PaperCity.rng(11), buildings = [], trees = [], pick = a => a[R() * a.length | 0];
const WALL = ['#F0EADD', '#E4D8C2', '#F3E3C8', '#DAD9D3', '#E9CFB4'], ROOF = ['#6F7F92', '#55616F', '#8A6F5C', '#7C8A80', '#B5705A'];
for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) {           // a grid of plots, 13 x 15 m, streets every 3 x 2 plots
  const x = i * 13 + Math.floor(i / 3) * 7 + 5, y = j * 15 + Math.floor(j / 2) * 8 + 6; if (j === 1) { trees.push([x + 3, y + 1.5, 1.6], [x + 9.5, y + 13.4, 1.6]); continue; } if (R() < .07) { trees.push([x + 4, y + 5], [x + 9, y + 9]); continue; } // row 1 is the river
  const a = 1.3 + R() * 1.5, b = 1.4 + R() * 2, c = 1.3 + R() * 1.5, d = 1.6 + R() * 2; const home = R() < .88; buildings.push({ p: [[x + a, y + b], [x + 13 - c, y + b], [x + 13 - c, y + 15 - d], [x + a, y + 15 - d]], type: home ? 'house' : 'block', h: home ? 5.6 + R() * 1.6 : 10, wall: pick(WALL), roof: pick(ROOF) }); if (R() < .4) trees.push([x + .8, y + 1.2, 1.4]);
}
const roads = []; for (let i = -2; i <= 2; i++) roads.push({ p: [[i * 46 + 1.5, -160], [i * 46 + 1.5, 160]], w: 5, walk: 1.2, cars: i ? 0 : 10, people: 7 }); for (let j = -3; j <= 3; j++) roads.push({ p: [[-170, j * 38 + 2], [170, j * 38 + 2]], w: j ? 5 : 7, walk: 1.2, cars: j ? 0 : 16, bus: !j, people: 8 });
const lamps = []; for (let x = -80; x < 80; x += 15.3) if (Math.abs(((x - 1.5) % 46 + 46) % 46 - 23) < 17) lamps.push([x, 6.1], [x + 7, -2.1]);
const city = { drive: 'left', roads, buildings, trees, lamps, bus: '#8FB7A6', waters: [[[-170, 24.5], [170, 24.5], [170, 31.5], [-170, 31.5]]], greens: [[[-170, 21], [170, 21], [170, 36], [-170, 36]]] };

PaperCity.film({
  city, duration: 13, bpm: 84,
  grow: { t: .25, d: 4.036, x: 1.5, y: 2, r: 190 },
  dusk: t => Math.max(0, Math.min(1, (t - 7.6) / 2.6)),
  subtitles: [[4.29, 7.5, '没有地图，也能摆出一座小村。']],
  labels: [{ t: 5, end: 7.3, text: '从一条路开始', at: [1.5, 2, 0], pos: [330, 190], color: 'yellow' }],
  shots: [{ t: 0, cam: [{ t: 0, x: 1.5, y: 2, zoom: 30, turn: 38, tilt: 32 }, { t: 4.29, x: 1.5, y: 4, zoom: 12, turn: 41, tilt: 34 }, { t: 8, x: 2, y: 11, zoom: 20, turn: 44, tilt: 32 }, { t: 13, x: 2, y: 13, zoom: 25, turn: 47, tilt: 31 }] }]
});
