// 阿姆斯特丹运河：一片水边的窄房子，船慢慢开过去（12 秒）
Object.assign(CITY, { view: 50 });
const boat = (from, to, t0, d, col) => ({ at: t => { const u = (t - t0) / d; return [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u]; }, r: 8, h: 3, draw(A, t, k) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / l, uy = (to[1] - from[1]) / l, b = Math.sin(t * 1.6 + t0) * .06, P = (s, w, z) => [this.x + (ux * s - uy * w) * k, this.y + (uy * s + ux * w) * k, (z + b) * k], sd = -uy * A.cam.sa + ux * A.cam.ca > 0 ? 1 : -1;
  for (const w of [-1, 1]) A.wire([P(-6, w * 1.6, -b), P(-11, w * 3, -b)], 'rgba(255,255,255,.8)', .9); // wake
  A.poly([P(-5.5, sd * 1.6, 0), P(4, sd * 1.6, 0), P(6.2, 0, 0), P(6.4, 0, 1.1), P(4, sd * 1.8, 1.1), P(-5.6, sd * 1.8, 1.1)], col); A.poly([P(-5.6, -1.8, 1.1), P(4, -1.8, 1.1), P(6.4, 0, 1.1), P(4, 1.8, 1.1), P(-5.6, 1.8, 1.1)], '#E9DFCB');
  A.poly([P(-4.2, sd * 1.3, 1.1), P(2.2, sd * 1.3, 1.1), P(2.2, sd * 1.3, 2.3), P(-4.2, sd * 1.3, 2.3)], A.dusk > .5 ? '#FFE2A0' : '#A9BCCB', A.dusk > .5 ? 1.5 : 1); A.poly([P(2.2, -1.3, 1.1), P(2.2, 1.3, 1.1), P(2.2, 1.3, 2.3), P(2.2, -1.3, 2.3)], '#A9BCCB', .9); A.poly([P(-4.4, -1.5, 2.3), P(2.4, -1.5, 2.3), P(2.4, 1.5, 2.3), P(-4.4, 1.5, 2.3)], '#F7F5EE');
} });

PaperCity.film({
  city: CITY, duration: 13, bpm: 84,
  grow: { t: .25, d: 4.036, x: 6, y: 40, r: 300 },
  dusk: t => Math.max(0, Math.min(1, (t - 7.9) / 2.6)),
  subtitles: [[4.29, 7.6, '阿姆斯特丹的老城，一圈圈绕着运河。']],
  sounds: [{ t: .6, end: 12.6, kind: 'water' }],
  props: [boat([3, 138], [5.5, 12], 1.5, 17, '#E0604F'), boat([1, 18], [-3, 140], 3, 22, '#5B7FA8')],
  shots: [{ t: 0, cam: [{ t: 0, x: 4, y: 46, zoom: 15, turn: 40, tilt: 34 }, { t: 4.29, x: 2, y: 50, zoom: 5.4, turn: 46, tilt: 38 }, { t: 8.57, x: 2, y: 66, zoom: 13, turn: 52, tilt: 35 }, { t: 13, x: 2, y: 78, zoom: 16, turn: 56, tilt: 34 }] }]
});
