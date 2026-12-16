#!/usr/bin/env python3
"""Turn a real place into city.js, from OpenStreetMap.

  python3 tools/osm.py --lat 41.3922 --lon 2.1630 --radius 190 --out examples/mystreet/city.js

Uses only the standard library. The data is (c) OpenStreetMap contributors, ODbL: keep the credit line in your film.
"""
import os, argparse, json, math, random, sys, time, urllib.request
import xml.etree.ElementTree as ET

WIDTH = dict(motorway=14, trunk=14, primary=14, secondary=12, tertiary=9.5, residential=7, unclassified=7, living_street=6, service=4.5, pedestrian=8, footway=2.4, path=2, cycleway=2.2)
CARS = dict(motorway=26, trunk=24, primary=24, secondary=20, tertiary=16, residential=9, unclassified=9, living_street=0)
SKIP = {'steps', 'corridor', 'footway', 'cycleway', 'path', 'service', 'elevator', 'proposed', 'construction', 'platform'}

def fetch(w, s, e, n):
    url = f'https://api.openstreetmap.org/api/0.6/map?bbox={w:.6f},{s:.6f},{e:.6f},{n:.6f}'
    for k in range(4):
        try:
            return ET.fromstring(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'papercity/1.0'}), timeout=90).read())
        except Exception as err:
            print('retry', err, file=sys.stderr); time.sleep(3 * (k + 1))
    sys.exit('OpenStreetMap did not answer. Try again later or use a smaller --radius.')

def simplify(p, eps):
    if len(p) < 3: return p
    (x0, y0), (x1, y1) = p[0], p[-1]; L = math.hypot(x1 - x0, y1 - y0) or 1e-9; best, k = 0, 0
    for i in range(1, len(p) - 1):
        d = abs((x1 - x0) * (y0 - p[i][1]) - (x0 - p[i][0]) * (y1 - y0)) / L if L > 1e-6 else math.hypot(p[i][0] - x0, p[i][1] - y0)
        if d > best: best, k = d, i
    return simplify(p[:k + 1], eps)[:-1] + simplify(p[k:], eps) if best > eps else [p[0], p[-1]]

def ring(p, eps=.5):
    if p[0] == p[-1]: p = p[:-1]
    if len(p) < 3: return None
    far = max(range(len(p)), key=lambda i: math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]))
    q = simplify(p[:far + 1], eps)[:-1] + simplify(p[far:] + [p[0]], eps)[:-1]
    return q if len(q) > 2 else None

def number(s, d=None):
    try: return float(str(s).split(';')[0].replace('m', '').strip())
    except (TypeError, ValueError): return d

def main():
    a = argparse.ArgumentParser(); a.add_argument('--lat', type=float, required=True); a.add_argument('--lon', type=float, required=True)
    a.add_argument('--radius', type=float, default=180, help='metres'); a.add_argument('--out', default='city.js'); a.add_argument('--drive', choices=['right', 'left'], default='right'); a.add_argument('--levels', type=float, default=3, help='floors when the map does not say'); a.add_argument('--palette', choices=['mediterranean', 'japan', 'jiangnan', 'nordic', 'brick'], default='mediterranean', help='wall and roof colours'); a.add_argument('--no-plant', action='store_true', help='do not add trees when the map has none')
    o = a.parse_args(); kx = 111320 * math.cos(math.radians(o.lat)); ky = 110574; R = o.radius * 1.15
    root = fetch(o.lon - R / kx, o.lat - R / ky, o.lon + R / kx, o.lat + R / ky)
    xy, tags = {}, lambda e: {k.get('k'): k.get('v') for k in e.findall('tag')}
    trees = []
    for n in root.findall('node'):
        p = (round((float(n.get('lon')) - o.lon) * kx, 1), round(-(float(n.get('lat')) - o.lat) * ky, 1)); xy[n.get('id')] = p
        if tags(n).get('natural') == 'tree' and math.hypot(*p) < R: trees.append(p)
    ways = {w.get('id'): ([r.get('ref') for r in w.findall('nd')], tags(w)) for w in root.findall('way')}
    pts = lambda ids: [xy[i] for i in ids if i in xy]
    shapes = [(pts(ids), t) for ids, t in ways.values()]
    for r in root.findall('relation'):
        t = tags(r)
        if t.get('type') != 'multipolygon': continue
        parts = [list(ways[m.get('ref')][0]) for m in r.findall('member') if m.get('type') == 'way' and m.get('role') == 'outer' and m.get('ref') in ways]
        while parts:  # an outline may be split over several ways: join them end to end
            c = parts.pop(); grown = True
            while c[0] != c[-1] and grown:
                grown = False
                for q in parts:
                    if q[0] == c[-1] or q[-1] == c[-1]: c += (q if q[0] == c[-1] else q[::-1])[1:]; parts.remove(q); grown = True; break
            if c[0] == c[-1]: shapes.append((pts(c), t))
    buildings, greens, waters = [], [], []
    for p, t in shapes:
        if len(p) < 4 or p[0] != p[-1]: continue
        q = ring(p)
        if not q: continue
        x, y = sum(v[0] for v in q) / len(q), sum(v[1] for v in q) / len(q)
        if t.get('building') and t['building'] not in ('no', 'roof', 'ruins'):
            if math.hypot(x, y) > o.radius * 1.1: continue
            size = abs(sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))) / 2
            if size < 12: continue
            h = number(t.get('height')) or (number(t.get('building:levels')) or (o.levels if size > 40 else 1)) * 3.4
            b = dict(p=q, h=round(min(h, 120), 1))
            if t['building'] in ('house', 'detached', 'semidetached_house', 'bungalow') and len(q) == 4: b['type'] = 'house'; b['h'] = round(min(b['h'], 7.5), 1)
            year = number((t.get('start_date') or t.get('building:year') or '')[-4:] if '-' not in (t.get('start_date') or '') else t['start_date'][:4], 0)
            if h > 24 and (t.get('building:material') == 'glass' or year >= 1965): b['type'] = 'glass'
            buildings.append(b)
        elif t.get('natural') == 'water' or t.get('waterway') == 'riverbank': waters.append(q)
        elif t.get('leisure') in ('park', 'garden', 'pitch') or t.get('landuse') in ('grass', 'forest') or t.get('natural') in ('wood', 'scrub'): greens.append(q)
    # join the short pieces of each street into one long line, so that cars do not appear and vanish half way
    segs = []
    for ids, t in ways.values():
        k = (t.get('highway') or '').replace('_link', '')
        if not k or k in SKIP or t.get('area') == 'yes' or t.get('tunnel') == 'yes': continue
        ids = [i for i in ids if i in xy]
        if len(ids) > 1:
            if t.get('oneway') == '-1': ids.reverse()
            segs.append([ids, t, k])
    def heading(a, b): a, b = xy[a], xy[b]; return math.atan2(b[1] - a[1], b[0] - a[0])
    joined = True
    while joined:
        joined = False
        for i in range(len(segs)):
            for j in range(len(segs)):
                if i == j or segs[i][2] != segs[j][2] or segs[i][1].get('name') != segs[j][1].get('name'): continue
                A, B = segs[i][0], segs[j][0]; one = segs[i][1].get('oneway') == 'yes' or segs[j][1].get('oneway') == 'yes'
                for rev in ((False,) if one else (False, True)):
                    b = B[::-1] if rev else B
                    if A[-1] == b[0] and len(set(A) & set(b)) == 1 and math.cos(heading(A[-2], A[-1]) - heading(b[0], b[1])) > .8:
                        segs[i][0] = A + b[1:]; del segs[j]; joined = True; break
                if joined: break
            if joined: break
    roads = []
    for ids, t, k in segs:
        p = simplify(pts(ids), .6); L = sum(math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) for i in range(1, len(p)))
        if L < 18: continue
        lanes = number(t.get('lanes')); one = t.get('oneway') == 'yes'
        r = dict(p=p, w=round(number(t.get('width')) if number(t.get('width'), 99) < 25 else lanes * 3.2 if lanes else WIDTH.get(k, 6) * (.7 if one else 1), 1), walk=3 if k in ('primary', 'secondary', 'tertiary', 'residential') else 2)
        if k == 'pedestrian': r['foot'] = True
        elif L > 90 and CARS.get(k): r['cars'] = CARS[k]
        if one: r['oneway'] = True
        if k in ('primary', 'secondary'): r['bus'] = True
        if t.get('name'): r['name'] = t['name']
        roads.append(r)
    planted = 0
    if len(trees) < 30 and not o.no_plant:  # most maps leave trees out, and a street without any looks bare
        rnd = random.Random(5)
        def inside(x, y, p): return sum((p[i][1] > y) != (p[i - 1][1] > y) and x < (p[i - 1][0] - p[i][0]) * (y - p[i][1]) / (p[i - 1][1] - p[i][1]) + p[i][0] for i in range(len(p))) % 2
        def off(x, y, a, b): dx, dy = b[0] - a[0], b[1] - a[1]; u = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1))); return math.hypot(x - a[0] - dx * u, y - a[1] - dy * u)
        near = [(b['p'], sum(v[0] for v in b['p']) / len(b['p']), sum(v[1] for v in b['p']) / len(b['p']), max(math.hypot(v[0] - b['p'][0][0], v[1] - b['p'][0][1]) for v in b['p'])) for b in buildings]
        def free(x, y, road):
            if any(off(x, y, r['p'][i - 1], r['p'][i]) < r['w'] / 2 + road for r in roads for i in range(1, len(r['p']))): return False
            return not any(math.hypot(x - cx, y - cy) < rad + 4 and (inside(x, y, p) or min(off(x, y, p[i - 1], p[i]) for i in range(len(p))) < 2.4) for p, cx, cy, rad in near) and all(math.hypot(x - t[0], y - t[1]) > 4.5 for t in trees)
        for r in roads:
            for i in range(1, len(r['p'])):
                (x0, y0), (x1, y1) = r['p'][i - 1], r['p'][i]; L = math.hypot(x1 - x0, y1 - y0); d = 5
                while d < L:
                    for side in (-1, 1):
                        q = r['w'] / 2 + 1.6; x, y = x0 + (x1 - x0) * d / L - (y1 - y0) / L * q * side, y0 + (y1 - y0) * d / L + (x1 - x0) / L * q * side
                        if math.hypot(x, y) < o.radius and free(x, y, 1.2): trees.append((round(x, 1), round(y, 1))); planted += 1
                    d += 9
        for _ in range(int(o.radius ** 2 * math.pi / 130)):
            x, y = rnd.uniform(-o.radius, o.radius), rnd.uniform(-o.radius, o.radius)
            if math.hypot(x, y) < o.radius and free(x, y, 4): trees.append((round(x, 1), round(y, 1))); planted += 1
    city = dict(palette=o.palette, credit='© OpenStreetMap contributors', drive=o.drive, roads=roads, buildings=buildings, trees=trees, greens=greens, waters=waters)
    os.makedirs(os.path.dirname(o.out) or '.', exist_ok=True)
    with open(o.out, 'w', encoding='utf-8') as f: f.write('// Map data (c) OpenStreetMap contributors, ODbL 1.0 - https://www.openstreetmap.org/copyright\nwindow.CITY=' + json.dumps(city, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'{o.out}: {len(buildings)} buildings, {len(roads)} streets, {len(trees)} trees' + (f' ({planted} of them planted by this tool, not on the map)' if planted else ''))
    if len(buildings) < 30: print('   Few buildings here: the map may be incomplete. Try another spot, or place them by hand (see examples/village).')
    for r in sorted(roads, key=lambda r: -r['w'])[:12]: print('  ', r.get('name', '-'), r['w'], 'm', 'one-way' if r.get('oneway') else '', f"cars {r.get('cars', 0)}", r['p'][0], '->', r['p'][-1])

if __name__ == '__main__': main()
