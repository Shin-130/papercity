// 纽约熨斗大厦：两条路夹出来的一个尖角（12 秒）
Object.assign(CITY, { view: 138 });
const flat = CITY.buildings.filter(b => b.h > 80).sort((a, b) => Math.hypot(...a.p[0]) - Math.hypot(...b.p[0]))[0]; flat.type = 'block'; flat.wall = '#EBDDBF'; flat.roof = '#B9AE97'; // the limestone one

PaperCity.film({
  city: CITY, duration: 13, bpm: 84,
  grow: { t: .25, d: 4.036, x: 10, y: -30, r: 330 },
  dusk: t => Math.max(0, Math.min(1, (t - 7.9) / 2.6)),
  subtitles: [[4.29, 7.7, '两条路斜着碰到一起，中间就剩这么一个尖角。']],
  labels: [{ t: 5, end: 7.7, text: '熨斗大厦', at: [14, -24, 62], pos: [215, 170], color: 'yellow', size: 46 }],
  shots: [{ t: 0, cam: [{ t: 0, x: 22, y: -52, zoom: 14, turn: 126, tilt: 35 }, { t: 4.29, x: 10, y: -22, z: 24, zoom: 5.8, turn: 134, tilt: 35 }, { t: 8.57, x: 12, y: -22, z: 28, zoom: 7.6, turn: 142, tilt: 33 }, { t: 13, x: 12, y: -22, z: 28, zoom: 6.4, turn: 150, tilt: 34 }] }]
});
