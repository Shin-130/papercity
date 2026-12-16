// 曼谷的 20 巷，对面为什么是 27 巷（18 秒）
// 规律直接画在真实的街上：巷名、巷口位置都从 city.js 里读，没有一个是手填的。
Object.assign(CITY, { view: 8, walls: ['#E9E4D8', '#DAD6CC', '#EFE6D2', '#D3D7D6', '#E6D8C0', '#CFC9BD'], roofs: ['#C4C0B6', '#B5B8B6', '#D2CCBE', '#BCA892', '#A9B0B2'], bus: '#E0604F', paint: ['#F4F2EC', '#EE8FB4', '#C9CED3', '#F2CF73', '#EE8FB4', '#8A93A0', '#7FB08C', '#F4F2EC'] });
const main = CITY.roads.filter(r => r.name === 'ถนนสุขุมวิท').sort((a, b) => b.p.length - a.p.length), len = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const near = (p, [x, y]) => { let o = null, d = 1e9; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), q = [a[0] + dx * u, a[1] + dy * u], l = Math.hypot(x - q[0], y - q[1]); if (l < d) { d = l; o = q; } } return [...o, d]; };
const east = main.find(r => r.p[0][0] < r.p[r.p.length - 1][0]), west = main.find(r => r.p[0][0] > r.p[r.p.length - 1][0]);
// the middle of the avenue, every 12 m: the elevated railway stands there
const mid = []; { let carry = 0; for (let i = 1; i < east.p.length; i++) { const a = east.p[i - 1], b = east.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = carry; d < l; d += 12) { const q = [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l], w = near(west.p, q); if (Math.hypot(...q) < 330) mid.push([(q[0] + w[0]) / 2, (q[1] + w[1]) / 2]); } carry = 12 - (l - carry) % 12; } }
// every side street whose name ends in a number, with its mouth on the avenue
const soi = CITY.roads.map(r => { const n = /^ซอยสุขุมวิท (\d+)$/.exec(r.name || ''); if (!n) return null; const e = [r.p[0], r.p[r.p.length - 1]].map(q => [q, Math.min(near(east.p, q)[2], near(west.p, q)[2])]).sort((a, b) => a[1] - b[1])[0]; return { n: +n[1], m: e[0], p: r.p[0] === e[0] ? r.p : r.p.slice().reverse(), w: r.w }; }).filter(s => s && Math.hypot(...s.m) < 190).sort((a, b) => a.m[0] - b.m[0]);
const strip = (A, s, k, col) => { let left = 75 * k; const a = [], b = []; for (let i = 1; i < s.p.length && left > 0; i++) { const p = s.p[i - 1], q = s.p[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = Math.min(1, left / l), nx = -(q[1] - p[1]) / l * s.w / 2, ny = (q[0] - p[0]) / l * s.w / 2, e = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; if (i === 1) { a.push([p[0] + nx, p[1] + ny]); b.push([p[0] - nx, p[1] - ny]); } a.push([e[0] + nx, e[1] + ny]); b.push([e[0] - nx, e[1] - ny]); left -= l; } if (a.length > 1) A.poly([...a, ...b.reverse()], col, 1, 1); };
// on the beat (84 bpm): 20, then 27, then the other numbers rolling along the avenue
const BEAT = 60 / 84, HIT = [5 * BEAT, 6 * BEAT], ROLL = 11 * BEAT, STEP = BEAT / 2;
const ODD = 'rgba(125,147,220,.82)', EVEN = 'rgba(240,125,112,.82)', first = s => s.n === 20 || s.n === 27;
const rail = mid.slice(1).map((b, i) => { const a = mid[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, P = (s, w, z) => [a[0] + ux * s - uy * w, a[1] + uy * s + ux * w, z];
  return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, r: 14, h: 18, draw(A, t, k) {
    const z = 11 * k, sd = -uy * A.cam.sa + ux * A.cam.ca > 0 ? 1 : -1, w = 4.2, seam = (pts, c, f) => A.poly(pts, c, f, 0), n = l + .25;
    if (i % 3 === 0) { seam([P(-.8, sd * .9, 0), P(.8, sd * .9, 0), P(.8, sd * .9, z), P(-.8, sd * .9, z)], '#CFCABF', 1); A.poly([P(.8, -.9, 0), P(.8, .9, 0), P(.8, .9, z), P(.8, -.9, z)], '#CFCABF', .84, .7); A.poly([P(-.8, sd * .9, 0), P(.8, sd * .9, 0), P(.8, sd * .9, z), P(-.8, sd * .9, z)], null, 1, .7); }
    seam([P(0, sd * w, z), P(n, sd * w, z), P(n, sd * w, z + 1.7), P(0, sd * w, z + 1.7)], '#D8D3C8', 1); seam([P(0, -w, z + 1.7), P(n, -w, z + 1.7), P(n, w, z + 1.7), P(0, w, z + 1.7)], '#C6C1B5', 1);
    for (const [v, y] of [[sd * w, z], [sd * w, z + 1.7], [-sd * w, z + 1.7]]) A.wire([P(0, v, y), P(n, v, y)]); for (const v of [-2.6, -1.4, 1.4, 2.6]) A.wire([P(0, v, z + 1.72), P(n, v, z + 1.72)], 'rgba(61,56,88,.35)', .6);
    const h = t * 21 - 40, s0 = Math.max(0, h - 84 - i * 12), s1 = Math.min(n, h - i * 12); if (s1 > s0 && k > .9) { const v = 2, c = v - sd * 1.4, d = v + sd * 1.4, f = z + 1.9, g = z + 5.2; // the part of the train that is on this piece of track
      seam([P(s0, d, f), P(s1, d, f), P(s1, d, g), P(s0, d, g)], '#EEF1F3', 1); seam([P(s0, d, f + .5), P(s1, d, f + .5), P(s1, d, f + 1), P(s0, d, f + 1)], '#4F9A6B', 1); seam([P(s0, d, f + 1.5), P(s1, d, f + 1.5), P(s1, d, g - .6), P(s0, d, g - .6)], '#5B7086', 1); seam([P(s0, c, g), P(s1, c, g), P(s1, d, g), P(s0, d, g)], '#F7F9FA', 1);
      for (const [q, y] of [[d, f], [d, g], [c, g]]) A.wire([P(s0, q, y), P(s1, q, y)]); for (let q = Math.ceil((i * 12 + s0 - h) / 21) * 21 + h - i * 12; q <= s1; q += 21) if (q >= s0) { A.wire([P(q, d, f), P(q, d, g)]); A.wire([P(q, c, g), P(q, d, g)]); }
      if (s1 < n) A.poly([P(s1, c, f), P(s1, d, f), P(s1, d, g), P(s1, c, g)], '#EEF1F3', .86, .8); }
  } }; });

PaperCity.film({
  city: CITY, duration: 19, bpm: 84,
  grow: { t: .25, d: 4.036, x: 0, y: 0, r: 420 },
  dusk: t => Math.max(0, Math.min(1, (t - 14.1) / 2.4)),
  subtitles: [[3.57, 6.6, '曼谷的 20 巷，正对面是 27 巷。'], [7.14, 10.3, '路北全是单号，路南全是双号，各数各的。'], [10.71, 13.9, '北边巷子开得多，号码就跑到前面去了。'], [14.29, 17.8, '所以找地址，先看单双，再选站哪一边。']],
  sounds: soi.map((s, i) => first(s) ? { t: HIT[s.n === 27 ? 1 : 0], kind: 'label', pan: s.n === 27 ? .3 : -.2 } : { t: ROLL + i * STEP, kind: 'pop', n: 7 + i, pan: i / soi.length * 1.6 - .8 }).concat([{ t: 8.6, end: 20.5, peak: 17.3, kind: 'train' }]),
  props: rail.concat(soi.map((s, i) => ({ x: s.m[0], y: s.m[1], r: 90, bias: -900, draw(A, t) { strip(A, s, A.ss((t - (first(s) ? HIT[s.n === 27 ? 1 : 0] - .25 : ROLL + i * STEP - .1)) / .7), s.n % 2 ? ODD : EVEN); } }))),
  shots: [{ t: 0, cam: [{ t: 0, x: 0, y: 0, zoom: 17, turn: 2, tilt: 37 }, { t: 3.57, x: 0, y: 0, zoom: 10, turn: 5, tilt: 40 }, { t: 6.4, x: 0, y: 0, zoom: 11, turn: 7, tilt: 41 }, { t: 9, x: 0, y: 0, zoom: 3.7, turn: 8, tilt: 42 }, { t: 13.6, x: 0, y: 0, zoom: 3.5, turn: 10, tilt: 42 }, { t: 19, x: 0, y: 0, zoom: 13, turn: 13, tilt: 38 }],
    over(A, _, t) { soi.forEach((s, i) => { const k = A.pop(t, first(s) ? HIT[s.n === 27 ? 1 : 0] : ROLL + i * STEP) * (first(s) ? 1 : A.clamp((14.6 - t) / .3)), q = A.P(...s.p[0], 0), big = first(s) ? A.ss((7.2 - t) / .8) : 0, up = s.n % 2 ? -1 : 1; if (k > 0) { const x = q[0] + up * -1 * (34 + 60 * big), y = q[1] + up * (46 + 70 * big); A.pill(Math.max(70, Math.min(1010, x)), Math.min(y, 1080 - 236), `${s.n}${big > .5 || first(s) ? ' 巷' : ''}`, s.n % 2 ? A.C.sky : A.C.coral, k, 32 + 22 * big); } }); } }]
});
