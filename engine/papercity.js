/* PaperCity 纸上小城 — isometric street films drawn with plain Canvas 2D. No dependencies. MIT License.
 * World: metres. x = east, y = south, z = up. Read ENGINE.md for the data format. */
(function (root) {
'use strict';
// ------------------------------------------------------------------ look
const C = { ink: '#3D3858', paper: '#FDF9F3', yellow: '#F5CE66', coral: '#F0A39C', mint: '#BDE3CA', sky: '#BED3F6', lilac: '#D8CEF2', pink: '#F6C4D2', cobalt: '#7D93DC', white: '#FFFFFF' };
const FONT = '"Noto Sans CJK SC","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
const LW = 2;
const GROUND = { land: '#E3DACA', block: '#D9D0BF', walk: '#E9E3D6', road: '#8E9198', mark: '#F7F5EE', green: '#B4CB98', water: '#A5CBD3', leaf: '#86A772', glass: '#A9BCCB', lamp: '#FFD98A', trunk: '#7A6452' };
const PALETTES = {
  mediterranean: { walls: ['#EFE3CC', '#E6D3B3', '#E9C9A8', '#F1E9DA', '#DDCDB6', '#E8D9C5'], roofs: ['#C9876B', '#B97A62', '#D5CDBF', '#C8BFB0', '#D09A78'] },
  japan: { walls: ['#F0EADD', '#E4D8C2', '#DAD9D3', '#E9E6DF', '#CDBFA6', '#E6E1D6'], roofs: ['#6F7F92', '#55616F', '#8A7565', '#7C8A80', '#C9C7C0', '#B4B8B8'] },
  jiangnan: { walls: ['#F4F0E6', '#ECE7DB', '#E6DCCB', '#F1EDE4', '#DCD3C4', '#EAD9C3'], roofs: ['#5F6B74', '#75807F', '#A8725C', '#8F9A9C', '#C6C2B8'] },
  nordic: { walls: ['#E8C07A', '#D98F77', '#E9DFCB', '#A9BFC4', '#C97F6B', '#DDBFA0'], roofs: ['#7A5A52', '#4F5A66', '#8E4F45', '#66707A'] },
  brick: { walls: ['#C88B72', '#B97A66', '#D9A98C', '#E6D6C2', '#A96E5E'], roofs: ['#8D8F93', '#B9B4AA', '#6E747B', '#9C7B6C'] }
};
// ------------------------------------------------------------------ maths
const D = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const ss = u => { u = clamp(u); return u * u * (3 - 2 * u); }, eOut = u => 1 - Math.pow(1 - clamp(u), 3), eIn = u => Math.pow(clamp(u), 3);
const back = u => { u = clamp(u); const c = 1.70158; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const pop = (t, t0, d = 0.4) => t < t0 ? 0 : back((t - t0) / d);
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (a, b = 0, c = 0) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 2147483647); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// monotone cubic interpolation: the camera never overshoots a keyframe
function kf(list, t, k) {
  const n = list.length; if (t <= list[0].t) return list[0][k]; if (t >= list[n - 1].t) return list[n - 1][k];
  let i = 0; while (list[i + 1].t < t) i++;
  const p0 = list[i], p1 = list[i + 1], h = p1.t - p0.t, u = (t - p0.t) / h, d = (a, b) => (b[k] - a[k]) / (b.t - a.t), dk = d(p0, p1);
  let m0 = i > 0 ? (d(list[i - 1], p0) + dk) / 2 : 0, m1 = i < n - 2 ? (dk + d(p1, list[i + 2])) / 2 : 0;
  if (i > 0 && d(list[i - 1], p0) * dk <= 0) m0 = 0; if (i < n - 2 && dk * d(p1, list[i + 2]) <= 0) m1 = 0;
  if (dk === 0) m0 = m1 = 0; else { const a = m0 / dk, b = m1 / dk, s = a * a + b * b; if (s > 9) { const q = 3 / Math.sqrt(s); m0 = q * a * dk; m1 = q * b * dk; } }
  const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0[k] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * p1[k] + (u3 - u2) * h * m1;
}
// ------------------------------------------------------------------ polylines
function measure(p) { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return L; }
function along(p, L, s) {
  s = clamp(s, 0, L[L.length - 1]); let i = 1; while (i < p.length - 1 && L[i] < s) i++;
  const a = p[i - 1], b = p[i], l = L[i] - L[i - 1] || 1, u = (s - L[i - 1]) / l; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), (b[0] - a[0]) / l, (b[1] - a[1]) / l];
}
function crossings(A, B) {
  const o = []; for (let i = 1; i < A.p.length; i++) for (let j = 1; j < B.p.length; j++) {
    const a = A.p[i - 1], b = A.p[i], c = B.p[j - 1], d = B.p[j], rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], k = rx * sy - ry * sx; if (Math.abs(k) < 1e-6) continue;
    const u = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k, v = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) o.push({ x: a[0] + rx * u, y: a[1] + ry * u, sa: A.L[i - 1] + Math.hypot(rx, ry) * u, sb: B.L[j - 1] + Math.hypot(sx, sy) * v, sin: Math.abs(k) / (Math.hypot(rx, ry) * Math.hypot(sx, sy)) });
  } return o;
}
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };

function film(F) {
// with bpm, labels, subtitles and cuts move to the nearest half beat, so that the picture and the music land together
if (F.bpm && !F.snapped) { const h = 30 / F.bpm, on = t => Math.round(t / h) * h; F.snapped = true; (F.labels || []).forEach(l => { l.t = on(l.t); }); (F.subtitles || []).forEach(q => { q[0] = on(q[0]); }); F.shots.forEach(q => { if (q.t) q.t = on(q.t + (q.d || .7)) - (q.d || .7); }); }
const W = F.width || 1080, H = F.height || 1080, FPS = F.fps || 30, CITY = F.city || {}, G = { ...GROUND, ...(CITY.colors || {}) };
const canvas = document.getElementById('c') || document.body.appendChild(document.createElement('canvas')); canvas.width = W; canvas.height = H;
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const out = canvas.getContext('2d'), cA = mk(), cB = mk(); let g = cA.getContext('2d');
// ------------------------------------------------------------------ light: dusk 0 = day, 1 = evening. Everything goes through tone()
let dusk = 0, TF = [1, 1, 1]; const TC = new Map(), PC = new Map();
function setDusk(k) {
  k = Math.round(clamp(k) * 80) / 80; if (k === dusk && TC.size < 6000) return; dusk = k; TC.clear();
  const w = Math.sin(Math.PI * clamp(k * 1.25)) * 0.9; TF = [lerp(1, 0.60, k) + 0.08 * w, lerp(1, 0.55, k) - 0.02 * w, lerp(1, 0.75, k) - 0.13 * w];
}
const parse = h => { let v = PC.get(h); if (!v) { const n = parseInt(h.slice(1), 16); v = [n >> 16 & 255, n >> 8 & 255, n & 255]; PC.set(h, v); } return v; };
function tone(h, f = 1) { if (h[0] !== '#') return h; const k = h + f; let v = TC.get(k); if (!v) { const c = parse(h); v = 'rgb(' + c.map((x, i) => clamp(x * f * TF[i], 0, 255) | 0) + ')'; TC.set(k, v); } return v; }
const glow = (a, b, u) => { const p = parse(a), q = parse(b); u = clamp(u); return 'rgb(' + p.map((x, i) => lerp(x * TF[i], q[i], u) | 0) + ')'; }; // a (lit by the scene) turning into b (its own light)
const mix = (a, b, u) => { const p = parse(a), q = parse(b); return '#' + p.map((x, i) => (Math.round(lerp(x, q[i], clamp(u))) | 256).toString(16).slice(1)).join(''); };
// ------------------------------------------------------------------ camera (orthographic, so ground shapes are an affine transform)
let cam = { x: 0, y: 0, z: 0, s: 10, ca: 1, sa: 0, se: .5, ce: .8 }, now = 0;
function setCam(keys, t) {
  if (keys[0].ls === undefined) keys.forEach(k => { k.ls = Math.log(k.zoom); k.z = k.z || 0; });
  const a = (kf(keys, t, 'turn') + Math.sin(t * 0.5) * 0.5) * D, e = kf(keys, t, 'tilt') * D;
  cam = { x: kf(keys, t, 'x'), y: kf(keys, t, 'y'), z: kf(keys, t, 'z'), s: Math.exp(kf(keys, t, 'ls')) * (1 + Math.sin(t * 0.7) * 0.005) * W / 1080, ca: Math.cos(a), sa: Math.sin(a), se: Math.sin(e), ce: Math.cos(e) };
}
const P = (x, y, z = 0) => { const dx = x - cam.x, dy = y - cam.y; return [W / 2 + (dx * cam.ca - dy * cam.sa) * cam.s, H / 2 + ((dx * cam.sa + dy * cam.ca) * cam.se - (z - cam.z) * cam.ce) * cam.s]; };
const depth = (x, y) => (x - cam.x) * cam.sa + (y - cam.y) * cam.ca;
const onGround = fn => { g.save(); const s = cam.s, { ca, sa, se } = cam; g.transform(ca * s, sa * se * s, -sa * s, ca * se * s, W / 2 - (cam.x * ca - cam.y * sa) * s, H / 2 - (cam.x * sa + cam.y * ca) * se * s + cam.z * cam.ce * s); fn(); g.restore(); };
const seen = (x, y, r, z = 0) => { const p = P(x, y, 0), m = r * cam.s + 20; return p[0] > -m && p[0] < W + m && p[1] > -m && p[1] < H + m + z * cam.s; };
// ------------------------------------------------------------------ pen
const lw = k => (cam.s > 12 ? LW : cam.s > 6 ? 1.4 : 1) * (k || 1);
function path(pts) { g.beginPath(); pts.forEach((q, i) => { const p = P(q[0], q[1], q[2] || 0); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); }
function poly(pts, fill, f = 1, w = 1, col = C.ink) { path(pts); if (fill) { g.fillStyle = tone(fill, f); g.fill(); } if (w) { g.strokeStyle = col; g.lineWidth = lw(w); g.lineJoin = 'round'; g.stroke(); } }
function wire(pts, col = C.ink, w = 1) { g.beginPath(); pts.forEach((q, i) => { const p = P(q[0], q[1], q[2] || 0); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.strokeStyle = col[0] === '#' && col !== C.ink ? tone(col) : col; g.lineWidth = lw(w); g.lineCap = g.lineJoin = 'round'; g.stroke(); }
function dot(x, y, r, fill, f = 1, w = 1) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); if (fill) { g.fillStyle = tone(fill, f); g.fill(); } if (w) { g.strokeStyle = C.ink; g.lineWidth = lw(w); g.stroke(); } }
function stick(a, b, col, w) { g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = C.ink; g.lineWidth = w + lw(1.3); g.stroke(); g.strokeStyle = tone(col); g.lineWidth = w; g.stroke(); }
// a box aligned to the world axes: the three faces you can see, for any camera turn between 0 and 90 degrees
function box(x0, y0, x1, y1, z0, z1, col, w = 1) { poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col, 1, w); poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], col, 0.86, w); poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], col, 1.06, w); }
// ------------------------------------------------------------------ city data
const roads = (CITY.roads || []).map((r, i) => { const o = { w: 7, walk: 2, cars: 0, ...r, i }; o.L = measure(o.p); o.len = o.L[o.L.length - 1]; return o; });
const DRIVE = CITY.drive === 'left' ? -1 : 1;
const view = (CITY.view === undefined ? 42 : CITY.view) * D, SUN = [Math.cos(view) + 0.25 * Math.sin(view), -Math.sin(view) + 0.25 * Math.cos(view)];
const rnd = rng(CITY.seed || 7), pick = a => a[rnd() * a.length | 0];
const PAL = PALETTES[CITY.palette] || PALETTES.mediterranean, WALLS = CITY.walls || PAL.walls, ROOFS = CITY.roofs || PAL.roofs;
const buildings = (CITY.buildings || []).map((b, i) => {
  let p = b.p; if (area(p) < 0) p = p.slice().reverse(); let x = 0, y = 0; p.forEach(q => { x += q[0] / p.length; y += q[1] / p.length; });
  const o = { type: 'block', h: 10, wall: pick(WALLS), roof: pick(ROOFS), seed: i, ...b, p, x, y }; o.r = Math.max(...p.map(q => Math.hypot(q[0] - x, q[1] - y)));
  o.street = p.map((a, k) => { const c = p[(k + 1) % p.length], mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2; return roads.some(r => r.p.some((q, j) => { if (!j) return false; const s = r.p[j - 1], dx = q[0] - s[0], dy = q[1] - s[1], u = clamp(((mx - s[0]) * dx + (my - s[1]) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(mx - s[0] - dx * u, my - s[1] - dy * u) < r.w / 2 + r.walk + 9; })); });
  return o;
});
const trees = (CITY.trees || []).map((q, i) => ({ x: q[0], y: q[1], r: q[2] || 1.7 + hash(i) * 0.7, i }));
// junctions between roads that carry cars
const JX = []; const busy = roads.filter(r => r.cars); busy.forEach((a, i) => busy.forEach((b, j) => { if (j > i) crossings(a, b).forEach(c => { if (c.sin > 0.3) JX.push({ ...c, a, b }); }); }));
const ref = busy[0] && along(busy[0].p, busy[0].L, busy[0].len / 2);
busy.forEach(r => { const d = along(r.p, r.L, r.len / 2); r.phase = Math.abs(d[2] * ref[2] + d[3] * ref[3]) > 0.7 ? 0 : 1; });
JX.forEach(j => { if (j.a.phase === j.b.phase) j.b.phase = 1 - j.a.phase; });
// ------------------------------------------------------------------ traffic: a small simulation, so cars queue at lights and never overlap
const PAINT = CITY.paint || ['#F4F2EC', '#C9CED3', '#E6E0D2', '#9FB3C8', '#E8A08F', '#F2CF73', '#8FB7A6', '#6F7F92', '#F4F2EC'];
const CAR = { sedan: [[-2.2, .34], [-2.22, .78], [-2.05, 1], [-1.4, 1.06], [-.85, 1.5], [.2, 1.53], [.98, 1], [1.95, .86], [2.2, .7], [2.22, .34]], hatch: [[-1.75, .34], [-1.8, .95], [-1.5, 1.6], [.35, 1.62], [1.0, 1.02], [1.7, .88], [1.82, .34]], van: [[-2.4, .36], [-2.42, 1.1], [-2.3, 2.0], [.95, 2.05], [1.75, 1.2], [2.3, 1.05], [2.4, .36]], bus: [[-5.2, .42], [-5.22, 1.2], [-5.15, 3.05], [4.95, 3.08], [5.15, 1.3], [5.2, .42]] };
const CABIN = { sedan: [3, 6], hatch: [1, 4], van: [2, 4], bus: [1, 4] }, HALF = { sedan: .86, hatch: .82, van: .95, bus: 1.25 }, SIZE = { sedan: 4.6, hatch: 3.8, van: 5, bus: 10.8 };
const lanes = [];
busy.forEach(r => { const n = Math.max(1, Math.round((r.w / (r.oneway ? 1 : 2)) / 3.4)), dirs = r.oneway ? [1] : [1, -1];
  dirs.forEach(dir => { for (let k = 0; k < n; k++) { const lw_ = r.w / (r.oneway ? n : 2 * n), off = r.oneway ? (k - (n - 1) / 2) * lw_ : (k + .5) * lw_ * DRIVE, ln = { r, dir, off, cars: [], stops: [] };
    JX.forEach(j => { const me = j.a === r ? ['sa', j.b] : j.b === r ? ['sb', j.a] : null; if (me) { const s = dir > 0 ? j[me[0]] : r.len - j[me[0]]; ln.stops.push(s - me[1].w / 2 / j.sin - me[1].walk - 1.5); } });
    const gap = 1000 / r.cars; let s = rnd() * gap; while (s < r.len - 12) { const q = rnd(), kind = r.bus && q > .93 ? 'bus' : q > .8 ? 'van' : q > .45 ? 'sedan' : 'hatch'; ln.cars.push({ s, v: 7, kind, col: kind === 'bus' ? (CITY.bus || '#E58B7B') : pick(PAINT), v0: 7 + rnd() * 3, id: ln.cars.length }); s += gap * (.5 + rnd()) + SIZE[kind]; }
    if (ln.cars.length) lanes.push(ln); } }); });
const DT = 1 / 15, LOG = [], CYCLE = 9; let steps = 0;
const green = (ph, t) => { const k = Math.floor(t / CYCLE), u = t - k * CYCLE; return k % 2 === ph && u < CYCLE - 2.6; };
function step() {
  const t = steps++ * DT; lanes.forEach(l => { const n = l.cars.length; l.cars.forEach((c, i) => {
    let gap = 1e3, dv = 0; if (n > 1) { const a = l.cars[(i + 1) % n]; gap = (a.s - c.s + l.r.len) % l.r.len - (SIZE[a.kind] + SIZE[c.kind]) / 2; dv = c.v - a.v; }
    if (!green(l.r.phase, t)) l.stops.forEach(s => { const d = s - c.s - SIZE[c.kind] / 2; if (d > -0.5 && d < gap && (d > c.v * c.v / 12 || c.v < 1)) { gap = Math.max(d, .05); dv = c.v; } });
    const want = 2 + Math.max(0, c.v * 1.1 + c.v * dv / 5); c.a = 2.2 * (1 - Math.pow(c.v / c.v0, 4) - Math.pow(want / Math.max(gap, .3), 2)); });
    l.cars.forEach(c => { c.v = Math.max(0, c.v + clamp(c.a, -7, 2.2) * DT); c.s = (c.s + c.v * DT) % l.r.len; }); });
  LOG.push(lanes.map(l => l.cars.map(c => c.s)));
}
for (let i = 0; i < 90; i++) step(); LOG.length = 0; step(); // let the traffic settle before the film starts
function carPos(li, ci, t) { const f = t / DT, i = Math.floor(f); while (LOG.length < i + 2) step(); const a = LOG[i][li][ci], len = lanes[li].r.len; let b = LOG[i + 1][li][ci]; if (b < a - 50) b += len; return (a + (b - a) * (f - i)) % len; }
// people walk up and down their own stretch of pavement, between two junctions
const CLOTH = [C.coral, C.cobalt, C.yellow, C.mint, C.pink, C.lilac, '#F4F2EC', '#8FB7A6'], people = [];
roads.forEach(r => { const n = Math.round((r.people === undefined ? (r.foot ? 8 : 5) : r.people) * r.len / 100), cuts = [2]; roads.forEach(q => { if (q !== r) crossings(r, q).forEach(c => cuts.push(c.sa)); }); cuts.push(r.len - 2); cuts.sort((a, b) => a - b);
  for (let i = 0; i < n; i++) { const k = rnd() * (cuts.length - 1) | 0, m = 9, a = cuts[k] + m, b = cuts[k + 1] - m; if (b - a < 8) continue; const c = a + rnd() * (b - a), span = 6 + rnd() * 16; people.push({ r, a: Math.max(a, c - span), b: Math.min(b, c + span), off: r.foot ? (rnd() - .5) * r.w * .6 : (rnd() < .5 ? 1 : -1) * (r.w / 2 + .5 + rnd() * Math.max(.2, r.walk - 1)), v: .9 + rnd() * .6, ph: rnd() * 100, col: pick(CLOTH), hair: pick(['#4B4860', '#6B4F43', '#3D3858', '#A9805F']), id: i }); } });
// ------------------------------------------------------------------ growing out of the paper
const GROW = F.grow === false ? null : { t: 0.3, d: 4.2, x: 0, y: 0, r: 260, ...(F.grow || {}) };
const front = t => GROW ? 4 + (GROW.r - 4) * Math.pow(clamp((t - GROW.t) / GROW.d), 1.7) : 1e9;
const up = (x, y, t, d = 22) => { if (!GROW) return 1; const u = (front(t) - Math.hypot(x - GROW.x, y - GROW.y)) / d; return u >= 1 ? 1 : u <= 0 ? 0 : back(u); };
// ------------------------------------------------------------------ parts
function ground(t) {
  const gp = (p, close) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (close) g.closePath(); };
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  const f = front(t), drawn = f > 900;
  if (!drawn) onGround(() => { g.strokeStyle = 'rgba(61,56,88,0.28)'; g.lineWidth = 1.4 / cam.s; g.lineJoin = 'round'; g.setLineDash([.9, .9]); buildings.forEach(b => { if (seen(b.x, b.y, b.r)) { gp(b.p, 1); g.stroke(); } }); g.setLineDash([]); g.strokeStyle = 'rgba(61,56,88,0.18)'; roads.forEach(r => { gp(r.p); g.stroke(); }); });
  g.save(); if (!drawn) { onGround(() => { g.beginPath(); g.arc(GROW.x, GROW.y, f, 0, 7); g.lineWidth = 5 / cam.s; g.strokeStyle = tone(C.yellow); g.stroke(); });
    g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, p = P(GROW.x + Math.cos(a) * f, GROW.y + Math.sin(a) * f); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.closePath(); g.clip(); }
  g.fillStyle = tone(G.land); g.fillRect(0, 0, W, H);
  onGround(() => {
    g.lineJoin = 'round'; g.lineCap = 'butt';
    (CITY.greens || []).forEach(p => { gp(p, 1); g.fillStyle = tone(G.green); g.fill(); });
    (CITY.waters || []).forEach(p => { gp(p, 1); g.fillStyle = tone(G.water); g.fill(); g.strokeStyle = C.ink; g.lineWidth = lw() / cam.s; g.stroke(); });
    const all = roads.slice().sort((a, b) => a.w - b.w), line = (r, w, col) => { gp(r.p); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    all.forEach(r => { if (!r.foot) line(r, r.w + 2 * r.walk + 2 * lw(.6) / cam.s, 'rgba(61,56,88,0.35)'); }); all.forEach(r => { if (!r.foot) line(r, r.w + 2 * r.walk, tone(G.walk)); });
    all.forEach(r => { if (r.foot) line(r, r.w, tone(G.walk, .97)); });
    all.forEach(r => { if (!r.foot) line(r, r.w + 2 * lw() / cam.s, C.ink); }); all.forEach(r => { if (!r.foot) line(r, r.w, tone(G.road)); });
    if (cam.s > 4) { // lane marks, cleared at the junctions, then zebra crossings
      all.forEach(r => { if (r.foot || r.w < 6) return; const n = Math.max(1, Math.round(r.w / (r.oneway ? 3.4 : 3.4))); g.save(); g.setLineDash([3, 3.6]); for (let k = 1; k < n; k++) { const o = (k - n / 2) * r.w / n; offset(r, o); g.lineWidth = .14; g.strokeStyle = tone(G.mark, .98); g.stroke(); } g.restore(); });
      JX.forEach(j => { [[j.a, j.sa, j.b], [j.b, j.sb, j.a]].forEach(([r, s, q]) => { const half = q.w / 2 / j.sin; stretch(r, s - half - q.walk - 1.2, s + half + q.walk + 1.2, r.w - .1, tone(G.road)); }); });
      JX.forEach(j => [[j.a, j.sa, j.b], [j.b, j.sb, j.a]].forEach(([r, s, q]) => { const half = q.w / 2 / j.sin + .6; for (const e of [-1, 1]) { const c = along(r.p, r.L, s + e * (half + 1.3)); if (s + e * half < 2 || s + e * half > r.len - 2) continue; for (let w = -r.w / 2 + .5; w < r.w / 2 - .3; w += 1.1) { const a = [c[0] - c[3] * w - c[2] * 1.2, c[1] + c[2] * w - c[3] * 1.2], b = [c[0] - c[3] * w + c[2] * 1.2, c[1] + c[2] * w + c[3] * 1.2]; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineWidth = .55; g.strokeStyle = tone(G.mark); g.stroke(); } } }));
    }
    // all shadows are one fill, so they never add up into dark patches
    g.beginPath(); buildings.forEach(b => { const k = up(b.x, b.y, t); if (k <= 0 || !seen(b.x, b.y, b.r + b.h)) return; const l = b.h * k * lerp(.42, .95, dusk), dx = SUN[0] * l, dy = SUN[1] * l; for (let i = 0; i < b.p.length; i++) { const a = b.p[i], c = b.p[(i + 1) % b.p.length], q = [a, c, [c[0] + dx, c[1] + dy], [a[0] + dx, a[1] + dy]]; if (area(q) < 0) q.reverse(); q.forEach((v, j) => j ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); } b.p.forEach((v, j) => j ? g.lineTo(v[0] + dx, v[1] + dy) : g.moveTo(v[0] + dx, v[1] + dy)); g.closePath(); });
    trees.forEach(q => { const k = up(q.x, q.y, t); if (k <= 0 || !seen(q.x, q.y, 4)) return; const l = 2.2 * k; g.moveTo(q.x + SUN[0] * l + q.r * k, q.y + SUN[1] * l); g.arc(q.x + SUN[0] * l, q.y + SUN[1] * l, q.r * k, 0, 7); });
    g.fillStyle = `rgba(61,56,88,${lerp(.24, .30, dusk)})`; g.fill('nonzero');
  });
  g.restore();
}
function offset(r, o) { g.beginPath(); r.p.forEach((q, i) => { const a = r.p[Math.max(0, i - 1)], b = r.p[Math.min(r.p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = q[0] - (b[1] - a[1]) / l * o, y = q[1] + (b[0] - a[0]) / l * o; i ? g.lineTo(x, y) : g.moveTo(x, y); }); }
function stretch(r, s0, s1, w, col) { g.beginPath(); const n = 6; for (let i = 0; i <= n; i++) { const q = along(r.p, r.L, lerp(s0, s1, i / n)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.lineWidth = w; g.strokeStyle = col; g.stroke(); }

function drawBuilding(b, k) {
  const n = b.p.length, h = b.h * k, E = []; if (h < .1) return;
  for (let i = 0; i < n; i++) { const a = b.p[i], c = b.p[(i + 1) % n], nx = c[1] - a[1], ny = -(c[0] - a[0]); if (nx * cam.sa + ny * cam.ca <= 0) continue; E.push({ a, c, nx, ny, st: b.street[i], d: depth((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), i }); }
  E.sort((u, v) => u.d - v.d);
  const fl = Math.max(1, Math.round(b.h / 3.4)), fh = h / fl, near = cam.s > 11;
  for (const { a, c, nx, ny, st, i } of E) {
    const L = Math.hypot(nx, ny), right = (nx * cam.ca - ny * cam.sa) / L, f = lerp(1.02, .84, ss((right + 1) / 2)), N = [nx / L, ny / L], at = (u, o, z) => [lerp(a[0], c[0], u) + N[0] * o, lerp(a[1], c[1], u) + N[1] * o, z];
    poly([[...a, 0], [...c, 0], [...c, h], [...a, h]], b.wall, f);
    if (cam.s < 2.6 || L < 1.8 || k < .6) continue;
    const m = Math.max(1, Math.round(L / (b.type === 'glass' ? 2.4 : 2.9))), pa = P(...a), pc = P(...c); if (Math.abs(pa[0] - pc[0]) / m < 3.2) continue; // seen almost edge-on: windows would turn into a black smear
    for (let z = 0; z < fl; z++) {
      const shop = z === 0 && st && b.type !== 'house' && b.h > 7, z0 = z * fh, r0 = hash(b.seed, z, i);
      if (b.type === 'glass' && z) { const lit = r0 < .7 ? ss((dusk - .35 - r0 * .5) / .12) : 0; poly([at(.02, .03, z0 + fh * .18), at(.98, .03, z0 + fh * .18), at(.98, .03, z0 + fh * .88), at(.02, .03, z0 + fh * .88)], glow(G.glass, G.lamp, lit * .9), 1, .6); continue; }
      for (let j = 0; j < m; j++) {
        const door = !z && !shop && j === (m >> 1), w = shop ? .40 : .27, u0 = (j + .5 - w) / m, u1 = (j + .5 + w) / m, za = z0 + fh * (shop ? .04 : door ? .02 : .26), zb = z0 + fh * (shop ? .72 : .80), q = hash(b.seed * 31 + i, z, j), lit = q < .58 ? ss((dusk - .3 - q * .75) / .08) : 0;
        poly([at(u0, .03, za), at(u1, .03, za), at(u1, .03, zb), at(u0, .03, zb)], glow(door ? '#8A6F5C' : right > 0 ? '#9DB0BF' : G.glass, G.lamp, door ? 0 : lit), 1, .65);
        if (near && z && b.type === 'block' && hash(b.seed, j, z + 40) < .45) { const bz = z0 + fh * .22; poly([at(u0 - .05 / m, .03, bz), at(u1 + .05 / m, .03, bz), at(u1 + .05 / m, .55, bz), at(u0 - .05 / m, .55, bz)], b.wall, .8, .6); poly([at(u0 - .05 / m, .55, bz), at(u1 + .05 / m, .55, bz), at(u1 + .05 / m, .55, bz + fh * .26), at(u0 - .05 / m, .55, bz + fh * .26)], '#6F7F92', f, .6); }
      }
      if (shop && near && L > 4) { const col = [C.coral, C.yellow, '#8FB7A6', C.cobalt, '#E9A77E'][hash(b.seed, i) * 5 | 0], S = Math.max(4, Math.round(L / 1.1)); for (let j = 0; j < S; j++) poly([at(j / S, .02, fh * .96), at((j + 1) / S, .02, fh * .96), at((j + 1) / S, 1.15, fh * .74), at(j / S, 1.15, fh * .74)], j % 2 ? '#FBF7EE' : col, f, 0); poly([at(0, .02, fh * .96), at(1, .02, fh * .96), at(1, 1.15, fh * .74), at(0, 1.15, fh * .74)], null, 1, .8); }
    }
  }
  if (b.type === 'house' && n === 4) return roof(b, h, k);
  const rim = cam.s > 5 && b.r > 3; poly(b.p.map(q => [q[0], q[1], h + .5 * k]), rim ? b.wall : b.roof, rim ? 1.05 : 1);
  E.forEach(({ a, c, nx, ny }) => { const right = (nx * cam.ca - ny * cam.sa) / Math.hypot(nx, ny); poly([[...a, h], [...c, h], [...c, h + .5 * k], [...a, h + .5 * k]], b.wall, lerp(1.06, .9, (right + 1) / 2), .8); });
  if (rim) { const q = b.p.map(v => [b.x + (v[0] - b.x) * (1 - .7 / b.r), b.y + (v[1] - b.y) * (1 - .7 / b.r), h + .5 * k]); poly(q, b.roof, 1, .7);
    if (cam.s > 6 && k > .95) { const red = parse(b.roof)[0] - parse(b.roof)[2] > 40, z = h + .5; g.save(); path(q); g.clip(); let L = 0, u = [1, 0]; for (let i = 0; i < n; i++) { const a = b.p[i], c = b.p[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > L) { L = l; u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; } }
      if (red) { g.beginPath(); for (let o = -b.r; o < b.r; o += 1.15) { const a = P(b.x - u[1] * o - u[0] * b.r, b.y + u[0] * o - u[1] * b.r, z), c = P(b.x - u[1] * o + u[0] * b.r, b.y + u[0] * o + u[1] * b.r, z); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); } g.strokeStyle = tone(b.roof, .88); g.lineWidth = lw(.8); g.stroke(); }
      else { g.beginPath(); for (const w of [u, [-u[1], u[0]]]) for (let o = -b.r; o < b.r; o += 3.2) { const a = P(b.x - w[1] * o - w[0] * b.r, b.y + w[0] * o - w[1] * b.r, z), c = P(b.x - w[1] * o + w[0] * b.r, b.y + w[0] * o + w[1] * b.r, z); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); } g.strokeStyle = tone(b.roof, .93); g.lineWidth = lw(.6); g.stroke(); }
      g.restore(); } }
}
function roof(b, h, k) { // gabled roof on a four-cornered house, ridge along the longer side
  const p = b.p, l01 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l12 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), q = l01 >= l12 ? [0, 1, 2, 3].map(i => p[i]) : [1, 2, 3, 0].map(i => p[i]), o = 1 + .55 / b.r, e = q.map(v => [b.x + (v[0] - b.x) * o, b.y + (v[1] - b.y) * o]), rz = h + (b.rise || 2.4) * k, md = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], r0 = md(e[3], e[0]), r1 = md(e[1], e[2]), w0 = md(q[3], q[0]), w1 = md(q[1], q[2]);
  const parts = [{ d: depth(...md(e[0], e[1])), f: s => poly([[...e[0], h], [...e[1], h], [...r1, rz], [...r0, rz]], b.roof, s) }, { d: depth(...md(e[2], e[3])), f: s => poly([[...e[2], h], [...e[3], h], [...r0, rz], [...r1, rz]], b.roof, s) }].sort((a, c) => a.d - c.d);
  parts[0].f(.88); [[q[3], q[0], w0], [q[1], q[2], w1]].forEach(([a, c, m]) => { const nx = c[1] - a[1], ny = -(c[0] - a[0]); if (nx * cam.sa + ny * cam.ca > 0) poly([[...a, h], [...c, h], [...m, rz - .25]], b.wall, .92); }); parts[1].f(1.1);
}
function drawTree(q, t, k) {
  const s = q.r * k, sw = Math.sin(t * 1.3 + q.i * 1.7) * .12 * k, b = P(q.x, q.y, 0), c = P(q.x + sw, q.y, 2.6 * k + s * .5), R = s * cam.s, col = hash(q.i, 3) < .75 ? G.leaf : '#9DB27A';
  stick(b, P(q.x, q.y, 2.4 * k), G.trunk, clamp(cam.s * .2, 1.2, 5)); const lob = [[-.5, .22, .66], [.52, .2, .62], [0, -.34, .78]];
  lob.forEach(l => dot(c[0] + l[0] * R, c[1] + l[1] * R, l[2] * R, col, 1, 2)); lob.forEach(l => dot(c[0] + l[0] * R, c[1] + l[1] * R, l[2] * R - .5, col, 1, 0)); dot(c[0] - .22 * R, c[1] - .42 * R, .34 * R, col, 1.13, 0);
}
function drawCar(x, y, dx, dy, kind, col, t, k = 1) {
  const pr = CAR[kind], hw = HALF[kind], [ci, cj] = CABIN[kind], M = (s, w, z) => [x + (dx * s - dy * w) * k, y + (dy * s + dx * w) * k, z * k], sd = (-dy * cam.sa + dx * cam.ca) > 0 ? 1 : -1, G1 = '#4B4860';
  poly([M(-SIZE[kind] / 2, -hw), M(SIZE[kind] / 2, -hw), M(SIZE[kind] / 2, hw + .25 * sd), M(-SIZE[kind] / 2, hw + .25 * sd)], 'rgba(61,56,88,0.28)', 1, 0);
  const S = []; for (let i = 0; i < pr.length - 1; i++) { const [a, za] = pr[i], [c, zc] = pr[i + 1], nx = zc - za, nz = -(c - a), fx = -nx * dx, fy = -nx * dy; if ((fx * cam.sa + fy * cam.ca) * cam.ce + (c - a) * cam.se <= .001) continue; const glass = (i === ci || i === cj - 1) && kind !== 'bus' || kind === 'bus' && i === 3; S.push({ d: depth(x + dx * (a + c) / 2, y + dy * (a + c) / 2) + (za + zc) * .02, q: [M(a, -hw, za), M(a, hw, za), M(c, hw, zc), M(c, -hw, zc)], col: glass ? G.glass : col, f: Math.abs(nx) > Math.abs(c - a) ? .9 : 1.05 }); }
  S.sort((a, c) => a.d - c.d).forEach(q => poly(q.q, q.col, q.f, .8));
  poly(pr.map(([s, z]) => M(s, hw * sd, z)), col, 1, .8);
  if (cam.s > 8) { const w = hw * sd + .01 * sd; if (kind === 'bus') { poly([M(-4.8, w, 1.5), M(4.6, w, 1.5), M(4.6, w, 2.65), M(-4.8, w, 2.65)], glow(G.glass, G.lamp, ss((dusk - .4) / .2)), 1, .7); for (let i = -3.2; i < 4.5; i += 1.6) wire([M(i, w, 1.5), M(i, w, 2.65)], C.ink, .7); poly([M(-5.15, w, .75), M(5.1, w, .75), M(5.1, w, 1.1), M(-5.15, w, 1.1)], '#FBF7EE', 1, 0); }
    else { const a = pr[ci], c = pr[cj - 1], e = pr[ci + 1], zb = Math.min(a[1], 1.08) + .06, zt = e[1] - .1, mid = (e[0] + c[0]) / 2; poly([M(kind === 'hatch' ? -1.45 : a[0] + .25, w, zb), M(mid - .06, w, zb), M(mid - .06, w, zt), M(e[0] + .06, w, zt)], G.glass, .97, .6); poly([M(mid + .06, w, zb), M(pr[cj][0] - .22, w, zb), M(c[0] - .04, w, zt), M(mid + .06, w, zt)], G.glass, .97, .6); } }
  const wh = kind === 'bus' ? [-3.3, 3.1] : kind === 'van' ? [-1.5, 1.45] : kind === 'hatch' ? [-1.05, 1.08] : [-1.34, 1.38], R = kind === 'bus' ? .5 : .34; wh.forEach(s => { const q = P(...M(s, hw * sd, R)); dot(q[0], q[1], R * cam.s * k, G1, 1, .7); if (cam.s > 8) dot(q[0], q[1], R * .5 * cam.s * k, '#D6DADF', 1, 0); });
  const toward = dx * cam.sa + dy * cam.ca, e = toward > 0 ? pr[pr.length - 1][0] + .02 : pr[0][0] - .04, zl = kind === 'bus' ? .9 : .66; if (cam.s > 6 && Math.abs(toward) > .15) for (const w of [-1, 1]) poly([M(e, w * hw * .9, zl - .1), M(e, w * hw * .55, zl - .1), M(e, w * hw * .55, zl + .12), M(e, w * hw * .9, zl + .12)], glow(toward > 0 ? '#FFF6D8' : '#D9675A', toward > 0 ? '#FFF1C4' : '#F2553F', dusk), 1, .5);
}
const beams = []; function beam(x, y, dx, dy, kind) { if (dusk < .35) return; const a = SIZE[kind] / 2; beams.push([[x + dx * a - dy * .6, y + dy * a + dx * .6], [x + dx * (a + 7) - dy * 2.1, y + dy * (a + 7) + dx * 2.1], [x + dx * (a + 7) + dy * 2.1, y + dy * (a + 7) - dx * 2.1], [x + dx * a + dy * .6, y + dy * a - dx * .6]]); }
function drawPerson(x, y, col, hair, ph, k = 1) {
  const s = cam.s * k, p = P(x, y, 0), st = Math.sin(ph) * .2 * s, bob = Math.abs(Math.cos(ph)) * .05 * s, w = clamp(s * .13, 1, 5); if (s < 4) return dot(p[0], p[1] - s, Math.max(1.4, s * .4), col, 1, .6);
  stick([p[0] - .05 * s, p[1] - .72 * s - bob], [p[0] - .05 * s + st, p[1]], '#5B6C8C', w); stick([p[0] + .05 * s, p[1] - .72 * s - bob], [p[0] + .05 * s - st, p[1]], '#5B6C8C', w);
  stick([p[0], p[1] - .78 * s - bob], [p[0], p[1] - 1.12 * s - bob], col, clamp(s * .34, 2, 14)); stick([p[0] + .12 * s, p[1] - 1.1 * s - bob], [p[0] + .16 * s - st * .8, p[1] - .72 * s - bob], col, w * .8);
  dot(p[0], p[1] - 1.5 * s - bob, .2 * s, '#F1D3B8', 1, .7); g.beginPath(); g.arc(p[0], p[1] - 1.53 * s - bob, .21 * s, Math.PI * 1.02, Math.PI * 2.02); g.closePath(); g.fillStyle = tone(hair); g.fill();
}
function drawLamp(x, y, k) { stick(P(x, y, 0), P(x, y, 4.6 * k), '#6F7F92', clamp(cam.s * .1, 1, 3)); const q = P(x, y, 4.8 * k); dot(q[0], q[1], .26 * cam.s * k, glow('#FBF7EE', '#FFE2A0', dusk * 1.5), 1, .7); }
const PART = { tree: drawTree, car: drawCar, person: drawPerson, lamp: drawLamp, building: drawBuilding };
// ------------------------------------------------------------------ what hides what
// Sorting by centre depth fails for long buildings, so buildings are ordered pair by pair (once per degree of turn),
// and every small thing is then slotted in between the buildings it stands behind and the ones it stands in front of.
const edgesOf = b => b.p.map((a, i) => { const c = b.p[(i + 1) % b.p.length], nx = c[1] - a[1], ny = a[0] - c[0], l = Math.hypot(nx, ny) || 1; return [a[0], a[1], nx / l, ny / l]; });
buildings.forEach(b => { b.e = edgesOf(b); }); let ORD = null;
function order() {
  const key = Math.round(Math.atan2(cam.sa, cam.ca) / D); if (ORD && ORD.key === key) return ORD;
  const sa = Math.sin(key * D), ca = Math.cos(key * D), N = buildings.length, dep = buildings.map(b => b.x * sa + b.y * ca), span = buildings.map(b => { const w = b.p.map(q => q[0] * ca - q[1] * sa); return [Math.min(...w), Math.max(...w)]; }), after = buildings.map(() => []);
  const split = (A, B) => { for (const [x, y, nx, ny] of A.e) if (B.p.every(q => (q[0] - x) * nx + (q[1] - y) * ny > -.35)) return nx * sa + ny * ca > 0 ? 1 : -1; return 0; }; // 1: B is in front of A
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const A = buildings[i], B = buildings[j], R = A.r + B.r; if (span[i][0] > span[j][1] - .2 || span[j][0] > span[i][1] - .2 || Math.abs(dep[i] - dep[j]) > R + Math.max(A.h, B.h) * 1.8) continue; const k = split(A, B) || -split(B, A) || (dep[j] > dep[i] ? 1 : -1); if (k > 0) after[j].push(i); else after[i].push(j); }
  const rank = new Array(N), st = new Uint8Array(N); let n = 0; const go = i => { if (st[i]) return; st[i] = 1; after[i].sort((a, b) => dep[a] - dep[b]).forEach(go); rank[i] = n++; };
  [...dep.keys()].sort((a, b) => dep[a] - dep[b]).forEach(go); return ORD = { key, sa, ca, rank, dep, span, sorted: [...dep].sort((a, b) => a - b) };
}
function slot(x, y) { // place of a small thing among the buildings: only those that share its patch of screen matter
  const O = order(), d = x * O.sa + y * O.ca, w = x * O.ca - y * O.sa, lean = cam.ce / cam.se; let lo = -1, hi = buildings.length, a = 0, b = O.sorted.length; while (a < b) { const m = a + b >> 1; if (O.sorted[m] < d) a = m + 1; else b = m; }
  for (let i = 0; i < buildings.length; i++) { const q = buildings[i], sp = O.span[i]; if (w < sp[0] - 2 || w > sp[1] + 2 || Math.abs(O.dep[i] - d) > q.r + q.h * lean + 8) continue;
    let d0 = 1e9, d1 = -1e9, best = 1e9, front = false; // the footprint's depth range right at this spot
    for (let k = 0; k < q.p.length; k++) { const u = q.p[k], v = q.p[(k + 1) % q.p.length], wu = u[0] * O.ca - u[1] * O.sa, wv = v[0] * O.ca - v[1] * O.sa, du = u[0] * O.sa + u[1] * O.ca, dv = v[0] * O.sa + v[1] * O.ca;
      for (const o of [-1.6, 0, 1.6]) { const c = clamp(w + o, sp[0], sp[1]); if ((wu - c) * (wv - c) <= 0 && wu !== wv) { const z = lerp(du, dv, (c - wu) / (wv - wu)); d0 = Math.min(d0, z); d1 = Math.max(d1, z); } }
      const ex = v[0] - u[0], ey = v[1] - u[1], t = clamp(((x - u[0]) * ex + (y - u[1]) * ey) / (ex * ex + ey * ey || 1)), dx = x - u[0] - ex * t, dy = y - u[1] - ey * t, l = dx * dx + dy * dy; if (l < best - .01) { best = l; front = dx * O.sa + dy * O.ca > 0; } }
    if (d > d0 && d < d1 ? front : d >= d1) { if (d - d1 < 6 * lean) lo = Math.max(lo, O.rank[i]); } else if (d0 - d < q.h * lean + 1) hi = Math.min(hi, O.rank[i]); }
  return lo < hi ? clamp(a - .5, lo + .5, hi - .5) : hi - .5;
}
// ------------------------------------------------------------------ the street, back to front
const lamps = CITY.lamps || [];
function drawCity(t, keys, extra) {
  setCam(keys, t); setDusk(typeof F.dusk === 'function' ? F.dusk(t) : F.dusk || 0); beams.length = 0; ground(t); const V = [], add = (x, y, f, bias = 0) => V.push([bias < -100 ? -1e6 : slot(x, y) + bias, depth(x, y), f]), rank = order().rank;
  buildings.forEach((b, i) => { if (!seen(b.x, b.y, b.r + 2, b.h)) return; const k = up(b.x, b.y, t); if (k > 0) V.push([rank[i], 0, () => drawBuilding(b, k)]); });
  trees.forEach(q => { if (!seen(q.x, q.y, 3, 5)) return; const k = up(q.x, q.y, t, 14); if (k > 0) add(q.x, q.y, () => drawTree(q, t, k)); });
  lamps.forEach(q => { if (!seen(q[0], q[1], 2, 5)) return; const k = up(q[0], q[1], t, 14); if (k > 0) add(q[0], q[1], () => drawLamp(q[0], q[1], k)); });
  if (cam.s > 2.5) { lanes.forEach((l, li) => l.cars.forEach((c, ci) => { let s = carPos(li, ci, t); const e = clamp(Math.min(s, l.r.len - s) / 6); if (l.dir < 0) s = l.r.len - s; const q = along(l.r.p, l.r.L, s), x = q[0] - q[3] * l.off, y = q[1] + q[2] * l.off; if (!seen(x, y, 6, 3)) return; const k = Math.min(e, up(x, y, t, 10)); if (k > .05) { beam(x, y, q[2] * l.dir, q[3] * l.dir, c.kind); add(x, y, () => drawCar(x, y, q[2] * l.dir, q[3] * l.dir, c.kind, c.col, t, k)); } }));
    people.forEach(p => { const n = p.b - p.a, u = ((p.ph + t * p.v) % (2 * n)), s = p.a + (u < n ? u : 2 * n - u), q = along(p.r.p, p.r.L, s), x = q[0] - q[3] * p.off, y = q[1] + q[2] * p.off; if (!seen(x, y, 1, 2)) return; const k = up(x, y, t, 10); if (k > 0) add(x, y, () => drawPerson(x, y, p.col, p.hair, t * 7 * p.v + p.ph, k)); }); }
  if (beams.length) { g.save(); g.globalCompositeOperation = 'screen'; beams.forEach(b => { path(b); g.fillStyle = `rgba(255,196,104,${.42 * ss((dusk - .35) / .4)})`; g.fill(); }); g.restore(); }
  if (dusk > .2) { g.save(); g.globalCompositeOperation = 'screen'; lamps.forEach(q => { if (!seen(q[0], q[1], 6)) return; const p = P(q[0], q[1], 0), r = 5.5 * cam.s; g.save(); g.translate(p[0], p[1]); g.scale(1, cam.se); const a = g.createRadialGradient(0, 0, 0, 0, 0, r); a.addColorStop(0, `rgba(255,200,110,${.42 * ss((dusk - .2) / .5)})`); a.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = a; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }); g.restore(); }
  (F.props || []).concat(extra || []).forEach(q => { if (q.at) [q.x, q.y] = q.at(t); const k = up(q.x, q.y, t, 12); if (k > 0 && seen(q.x, q.y, q.r || 8, q.h || 10)) add(q.x, q.y, () => q.draw(API, t, k), q.bias); });
  V.sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(v => v[2]());
}
// ------------------------------------------------------------------ paper boards and labels (screen space)
const U = W / 1080;
function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function text(s, x, y, size, col = C.ink, weight = 500, align = 'center') { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y); }
function card(x, y, w, h, fill, r = 18, sh = 7) { g.fillStyle = C.ink; rr(x + sh, y + sh, w, h, r); g.fill(); g.fillStyle = fill; rr(x, y, w, h, r); g.fill(); g.lineWidth = LW; g.strokeStyle = C.ink; g.stroke(); }
const warned = new Set(), WARN = []; function warn(m) { if (!warned.has(m)) { warned.add(m); WARN.push(now.toFixed(1) + 's ' + m); console.warn('[PaperCity]', now.toFixed(1) + 's', m); } }
function pill(x, y, s, fill, k = 1, size = 40, rot = 0) { if (k <= .001) return; g.font = `700 ${size}px ${FONT}`; const w = g.measureText(s).width + size * 1.3, h = size * 1.9; if (k > .95 && (x - w / 2 < 0 || x + w / 2 > 1080 || y - h / 2 < 0 || y + h / 2 > 1080 * H / W)) warn(`label "${s}" leaves the frame`); if (k > .95 && y + h / 2 > 1080 * H / W - 200 && F.subtitles && F.subtitles.some(q => now > q[0] && now < q[1])) warn(`label "${s}" touches the subtitle`); g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); card(-w / 2, -h / 2, w, h, fill, Math.min(22, h / 2.4)); text(s, 0, size * .36, size, C.ink, 700); g.restore(); }
function paper(seed = 0) { g.fillStyle = C.paper; g.fillRect(0, 0, 1080, 1080 * H / W); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(44 + i * 22, (seed % 2 ? 46 : 900) + j * 22, 4, 0, 7); g.fillStyle = C.pink; g.fill(); } g.strokeStyle = C.cobalt; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(880 + i * 20, (seed % 2 ? 985 : 60) + (i % 2 ? 14 : 0)); g.stroke(); g.beginPath(); g.arc(1010, seed % 2 ? 90 : 930, 26, 0, 7); g.strokeStyle = C.yellow; g.lineWidth = 6; g.stroke(); }
function labels(t) { (F.labels || []).forEach(l => { const k = pop(t, l.t) * clamp((l.end - t) / .22); if (k <= .001) return; const p = P(...l.at), q = l.pos; if (k > .3) { g.strokeStyle = C.ink; g.lineWidth = LW; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(p[0] / U, p[1] / U); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(p[0] / U, p[1] / U, 7 * k, 0, 7); g.fillStyle = C[l.color] || l.color || C.coral; g.fill(); g.stroke(); } pill(q[0], q[1], l.text, C[l.color] || l.color || C.yellow, k, l.size || 42, l.rot === undefined ? -.015 : l.rot); }); }
function subtitle(t) { const L = (F.subtitles || []).find(q => t >= q[0] && t <= q[1]); if (!L) return; const h1 = 1080 * H / W; g.font = `500 40px ${FONT}`; let a = [L[2]]; if (g.measureText(L[2]).width > 880) { const m = L[2].length / 2; let b = -1, bd = 1e9; [...L[2]].forEach((c, i) => { if ('，。：？、, '.includes(c) && i < L[2].length - 1 && Math.abs(i + 1 - m) < bd) { bd = Math.abs(i + 1 - m); b = i + 1; } }); if (b < 0) b = Math.ceil(m); a = [L[2].slice(0, b), L[2].slice(b)]; } const w = Math.max(...a.map(s => g.measureText(s).width)) + 72, h = a.length * 56 + 30, y = h1 - 56 - h; card(540 - w / 2, y, w, h, C.white, 22, 5); a.forEach((s, i) => text(s, 540, y + 57 + i * 56, 40)); }
// ------------------------------------------------------------------ cuts between shots
function cut(s, u) { const A = cA, B = cB, e = ss(u), o = out, rrect = (x, y, w, h, r) => { o.beginPath(); o.roundRect(x, y, w, h, r); };
  if (s.cut === 'iris') { const r = e * Math.hypot(W, H) * .56; o.drawImage(A, 0, 0); o.save(); o.beginPath(); o.arc(W / 2, H / 2, r, 0, 7); o.clip(); o.drawImage(B, 0, 0); o.restore(); o.beginPath(); o.arc(W / 2, H / 2, r, 0, 7); o.lineWidth = 16; o.strokeStyle = C.paper; o.stroke(); for (const d of [-8, 8]) { o.beginPath(); o.arc(W / 2, H / 2, Math.max(0, r + d), 0, 7); o.lineWidth = LW; o.strokeStyle = C.ink; o.stroke(); } }
  else if (s.cut === 'card') { const c = s.from || [W / 2 - 150, H * .3, 300, 190], v = eIn(u) * .35 + e * .65, x = lerp(c[0], 0, v), y = lerp(c[1], 0, v), w = lerp(c[2], W, v), h = lerp(c[3], H, v), r = 24 * (1 - v); o.drawImage(A, 0, 0); o.fillStyle = C.ink; rrect(x + 8, y + 8, w, h, r); o.fill(); o.save(); rrect(x, y, w, h, r); o.clip(); o.fillStyle = C.paper; o.fillRect(x, y, w, h); o.globalAlpha = clamp(u * 2.5); o.drawImage(B, x, y, w, h); o.restore(); rrect(x, y, w, h, r); o.lineWidth = LW; o.strokeStyle = C.ink; o.stroke(); }
  else if (s.cut === 'flip') { const w = W * (1 - e); o.drawImage(B, 0, 0); if (w > 2) { o.drawImage(A, 0, 0, W, H, 0, 0, w, H); o.fillStyle = `rgba(61,56,88,${.25 * Math.sin(Math.PI * u)})`; o.fillRect(Math.max(0, w - 70), 0, 70, H); o.fillRect(w, 0, 40, H); o.beginPath(); o.moveTo(w, 0); o.lineTo(w, H); o.lineWidth = LW; o.strokeStyle = C.ink; o.stroke(); } }
  else if (s.cut === 'whip') { const x = e * W, b = Math.sin(Math.PI * u) * 70; for (let k = 0; k < 5; k++) { o.globalAlpha = k ? .22 : 1; const d = x + (k - 2) * b * .5 * (k ? 1 : 0); o.drawImage(A, -d, 0); o.drawImage(B, W - d, 0); } o.globalAlpha = 1; }
  else { o.drawImage(A, 0, 0); o.globalAlpha = e; o.drawImage(B, 0, 0); o.globalAlpha = 1; } }
// ------------------------------------------------------------------ one frame
const grain = mk(); { const q = grain.getContext('2d'), im = q.createImageData(W, H), r = rng(5); for (let i = 0; i < W * H; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = r() < .5 ? 0 : 255; im.data[i * 4 + 3] = r() * 20; } q.putImageData(im, 0, 0); }
const SHOTS = F.shots, DUR = F.duration;
const API = { C, G, P, poly, wire, dot, stick, box, tone, glow, mix, pop, clamp, lerp, ss, eOut, eIn, back, hash, text, card, pill, paper, rr, part: PART, W, H, get g() { return g; }, get cam() { return cam; }, get dusk() { return dusk; } };
function shot(i, t, c) { const s = SHOTS[i]; g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); if (s.board) { g.save(); g.scale(U, U); s.board(API, t - s.t, t); g.restore(); } else { drawCity(t, s.cam, s.props); g.save(); g.scale(U, U); if (!s.quiet) labels(t); if (s.over) s.over(API, t - s.t, t); g.restore(); } }
function render(t) {
  now = t; let i = SHOTS.length - 1; while (i > 0 && SHOTS[i].t > t) i--; const s = SHOTS[i], d = s.d || .7; out.setTransform(1, 0, 0, 1, 0, 0);
  if (i && t < s.t + d) { shot(i - 1, t, cA); shot(i, t, cB); cut(s, (t - s.t) / d); } else { shot(i, t, cA); out.drawImage(cA, 0, 0); }
  out.save(); out.globalCompositeOperation = 'multiply'; out.globalAlpha = .5; out.drawImage(grain, 0, 0); out.restore();
  g = out; g.save(); g.scale(U, U); subtitle(t); if (CITY.credit) { g.globalAlpha = .75; text(CITY.credit, 1064, 1080 * H / W - 14, 17, dusk > .5 && !s.board ? '#FFFFFF' : C.ink, 500, 'right'); } g.restore();
}
root.frame = i => { render(i / FPS); return canvas.toDataURL('image/jpeg', .93).slice(23); };
// what happens when, for tools/sound.py: every sound starts at the moment you see its cause
root.soundEvents = () => {
  const E = [], pan = p => clamp(p[0] / W * 2 - 1, -1, 1), dk = t => typeof F.dusk === 'function' ? F.dusk(t) : F.dusk || 0, camAt = t => { let i = SHOTS.length - 1; while (i > 0 && SHOTS[i].t > t) i--; if (SHOTS[i].cam) setCam(SHOTS[i].cam, t); return !!SHOTS[i].cam; };
  if (GROW) { E.push({ t: GROW.t, end: GROW.t + GROW.d, kind: 'spread' }); for (const [list, d, kind] of [[buildings, 22, 'rise'], [trees, 14, 'tree']]) list.forEach(b => { const R = Math.hypot(b.x - GROW.x, b.y - GROW.y) + d * .42, t = GROW.t + GROW.d * Math.pow(Math.max(0, (R - 4) / (GROW.r - 4)), 1 / 1.7); if (t > GROW.t + GROW.d || !camAt(t)) return; const p = P(b.x, b.y, (b.h || 3) / 2), m = b.h ? Math.min(b.r * .7 * cam.s, W * .3) : 0; if (p[0] < -m || p[0] > W + m || p[1] < -m || p[1] > H + m) return; E.push({ t, kind, pan: pan(p), size: kind === 'rise' ? b.r * Math.sqrt(b.h) * cam.s / W : .1 }); }); }
  (F.labels || []).forEach(l => E.push({ t: l.t, kind: 'label', pan: l.pos[0] / 540 - 1 })); SHOTS.forEach((s, i) => { if (i) E.push({ t: s.t, end: s.t + (s.d || .7), kind: 'cut' }); });
  let a = null; for (let t = 0; t <= DUR; t += 1 / 30) { const k = dk(t); if (k > .3 && a === null) a = t; if (a !== null && (k > .95 || t + 1 / 30 > DUR)) { E.push({ t: a, end: t, kind: 'lights' }); break; } }
  (F.sounds || []).forEach(q => E.push({ pan: 0, ...q })); return { events: E.sort((x, y) => x.t - y.t), duration: DUR, bpm: F.bpm || 84, dusk: Array.from({ length: Math.ceil(DUR * 4) + 1 }, (_, i) => dk(i / 4)), board: SHOTS.map((s, i) => [s.t, i + 1 < SHOTS.length ? SHOTS[i + 1].t : DUR, !!s.board]).filter(q => q[2]).map(q => q.slice(0, 2)), last: F.lastChord || 0, water: !!(CITY.waters || []).length };
};
root.META = { frames: Math.round(DUR * FPS), fps: FPS, width: W, height: H, warnings: WARN };
// live preview: plays in a loop; click to pause, left/right arrow to step one second
if (!/[?&]still/.test(location.search)) { let t = 0, last = 0, run = true; const tick = n => { if (run) t = (t + Math.min(.1, (n - last) / 1000)) % DUR; last = n; render(t); requestAnimationFrame(tick); }; requestAnimationFrame(n => { last = n; tick(n); }); canvas.onclick = () => run = !run; addEventListener('keydown', e => { if (e.key === 'ArrowRight') t = (t + 1) % DUR; if (e.key === 'ArrowLeft') t = Math.max(0, t - 1); if (e.key === ' ') run = !run; }); }
return { render, API };
}
root.PaperCity = { film, colors: C, ground: GROUND, palettes: PALETTES, rng, hash };
})(window);
