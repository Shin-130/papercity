// 示范片：巴塞罗那的路口，为什么少了四个角（20 秒）
// The streets and buildings come from city.js (OpenStreetMap). This file is only camera, words and one paper board.
const X = [0, -43]; // the junction of Passeig de Gràcia and Carrer d'Aragó

// the four cut corners, read off the real map: two ends of the cut, and the corner that would be there
const cuts = [[[24.5, -84.5], [.4, -84.5], [12.5, -71]], [[43.2, -38.9], [43.2, -62.5], [30, -50.8]], [[-22.5, 2.4], [1.5, 2.4], [-10.5, -11]], [[-41.2, -43], [-41.2, -20], [-28, -31.5]]];

const HALF = 60 / 84 / 2, CUT = 14 * HALF; // the four corners light up on four half beats
function board(A, t) { // two junctions seen from above: square corner, then cut corner
  const { C, g } = A, p = A.pop(t, .25), q = A.pop(t, 1.5); A.paper(1);
  [[290, p, '直角', C.coral, 0], [790, q, '切掉角', C.mint, 1]].forEach(([x, k, name, col, cut]) => {
    if (k <= 0) return; g.save(); g.translate(x, 500); g.scale(k, k); g.beginPath(); g.roundRect(-210, -210, 420, 420, 26); g.fillStyle = '#8E9198'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); g.clip();
    g.setLineDash([22, 18]); g.lineWidth = 5; g.strokeStyle = '#F7F5EE'; g.beginPath(); g.moveTo(-210, 0); g.lineTo(210, 0); g.moveTo(0, -210); g.lineTo(0, 210); g.stroke(); g.setLineDash([]);
    const u = A.ss((t - (cut ? 2.0 : .8)) / .8), r = 150 + 150 * cut; if (u > 0) { g.beginPath(); g.moveTo(-34, 150); g.arc(-34, 150, (cut ? 330 : 205) * u, cut ? -Math.PI * .86 : -Math.PI * .62, cut ? -Math.PI * .14 : -Math.PI * .38); g.closePath(); g.fillStyle = 'rgba(245,206,102,.75)'; g.fill(); }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const a = 62, b = 215, e = cut * 62; g.beginPath(); g.moveTo(sx * (a + e), sy * a); g.lineTo(sx * b, sy * a); g.lineTo(sx * b, sy * b); g.lineTo(sx * a, sy * b); g.lineTo(sx * a, sy * (a + e)); g.closePath(); g.fillStyle = '#E9C9A8'; g.fill(); g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke(); }
    g.beginPath(); g.roundRect(-52, 128, 36, 64, 10); g.fillStyle = C.coral; g.fill(); g.lineWidth = 2; g.stroke(); g.restore(); A.pill(x, 250, name, col, k, 46, cut ? .015 : -.015);
  });
}
const BOARD = 25 * HALF - .7; // the card lands on a beat
PaperCity.film({
  city: CITY, duration: 20, bpm: 84,
  grow: { t: .25, d: 4.036, x: X[0], y: X[1], r: 330 },
  dusk: t => Math.max(0, Math.min(1, (t - 14.6) / 2.6)),
  subtitles: [[4.29, 8.1, '巴塞罗那这一片，路口都少了四个角。'], [9.3, 13.4, '楼角切掉以后，还没开到路口，就看得见两边的来车。'], [14.6, 18.9, '一百六十多年前画在图纸上的，今天还在用。']],
  labels: [{ t: 6.43, end: 8.2, text: '这里切掉一块', at: [12.5, -79, 0], pos: [330, 170], color: 'coral', size: 44 }],
  sounds: cuts.map((c, i) => ({ t: CUT + i * HALF, kind: 'pop', n: 8 + i, pan: [.2, .6, -.2, -.6][i] })).concat([{ t: BOARD + .25, kind: 'pop', n: 5, pan: -.4 }, { t: BOARD + .8, end: BOARD + 1.5, kind: 'sweep', n: 10, pan: -.4 }, { t: BOARD + 1.5, kind: 'pop', n: 7, pan: .4 }, { t: BOARD + 2, end: BOARD + 2.75, kind: 'sweep', n: 13, pan: .4 }]),
  props: [{ x: X[0], y: X[1], r: 60, bias: -900, draw(A, t) { cuts.forEach(([a, b, c], i) => { const k = A.back((t - CUT - i * HALF) / .4) * A.clamp((14 - t) / .4); if (k > .01) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = [A.lerp(m[0], c[0], k), A.lerp(m[1], c[1], k)]; A.poly([a, b, q], 'rgba(240,125,112,.72)', 1, 1.6); } }); } }],
  shots: [
    { t: 0, cam: [{ t: 0, x: X[0], y: X[1], zoom: 15, turn: 2, tilt: 35 }, { t: 4.6, x: X[0], y: X[1] + 6, zoom: 6.2, turn: 5, tilt: 40 }, { t: 6.2, x: X[0], y: X[1] + 2, zoom: 10.5, turn: 7, tilt: 40 }, { t: 9.6, x: X[0], y: X[1] + 2, zoom: 12, turn: 9, tilt: 40 }] },
    { t: BOARD, cut: 'card', d: .7, board },
    { t: 13.8, cut: 'iris', d: .7, quiet: true, cam: [{ t: 13.8, x: X[0], y: X[1] + 4, zoom: 15, turn: 12, tilt: 37 }, { t: 17, x: X[0], y: X[1] + 4, zoom: 12.5, turn: 14, tilt: 38 }, { t: 20, x: X[0], y: X[1] + 4, zoom: 9, turn: 16, tilt: 39 }] }
  ]
});
