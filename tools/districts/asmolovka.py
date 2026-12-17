"""Asmolovka: bring the quarter into the detailed map and give its post-war houses their shared look.

Run once from the repository root: python3 tools/districts/asmolovka.py
It rewrites minsk.json in place (compact JSON, the same way every other tool writes it) and is safe to run again.

What it does, all inside the outline OpenStreetMap gives for the quarter (place=quarter "Асмалоўка"):
- adds a rectangle round the quarter to meta.focus, so the houses get full detail and can be walked
- every two-storey block of flats with a plain rectangular plan becomes the "Asmolovka house" seen on the panoramas
  (Kamunistychnaya 32, Chycheryna 37/39, 2026 imagery): ochre or cream stucco, a light cornice, belt and plinth,
  cream rusticated corners ('quoins'), a steep gabled grey metal roof with the long side to the street and a
  half-round moulding in each gable end ('lunette'), 3.6 m ground floor and 3.4 m upper floor
- lays lawn under the whole quarter (roads, paths and pavements draw over it)
- plants the quarter's courtyard trees, which OpenStreetMap does not map: broadleaf trees on a loose grid in every
  open space, kept off the houses, the roads and the pavements, with a few birches
The nightly review then corrects the houses one by one against the panoramas."""
import json, math, os, random

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
F = os.path.join(ROOT, 'minsk.json')
QUARTER = [[-558,791],[-414,719],[-390,706],[-346,681],[-343,681],[-302,654],[-274,635],[-264,626],[-252,618],[-246,619],[-170,720],
           [-127,778],[-127,781],[-208,838],[-294,896],[-306,902],[-477,972],[-482,971],[-558,798]]
FOCUS = [[-215.6, 572.7], [-86.3, 806.0], [-478.2, 1023.3], [-607.5, 789.9]]
WALLS = ['#dcb25e', '#e1bd6f', '#d7aa55', '#e5c582', '#dbb466', '#d9ad5c', '#e3c07a', '#e7d6ae']   # ochre, one in eight cream
ROOF = ['#7c8185', '#71767a', '#868b8e', '#7a7f80']
PITCH = math.radians(30)

def inside(x, y, poly):
    c = False
    for i in range(len(poly)):
        x1, y1 = poly[i]; x2, y2 = poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1)*(y - y1)/(y2 - y1) + x1: c = not c
    return c
def in_flat(x, y, ring):
    return inside(x, y, list(zip(ring[0::2], ring[1::2])))
def seg_d(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay; L2 = dx*dx + dy*dy or 1; t = max(0, min(1, ((px - ax)*dx + (py - ay)*dy)/L2))
    return math.hypot(px - ax - dx*t, py - ay - dy*t)

def gable(ring):
    """A gabled roof over a rectangle: ridge along the long sides, two slopes and two gable walls. Heights are above the eaves."""
    P = list(zip(ring[0::2], ring[1::2]))
    if sum(P[i][0]*P[(i + 1) % 4][1] - P[(i + 1) % 4][0]*P[i][1] for i in range(4)) < 0: P = P[::-1]   # faces must wind anticlockwise
    L = [math.dist(P[i], P[(i + 1) % 4]) for i in range(4)]
    s = 0 if L[0] + L[2] >= L[1] + L[3] else 1          # edges s and s+2 are the long sides
    a, b, c, d = (P[s], P[(s + 1) % 4], P[(s + 2) % 4], P[(s + 3) % 4])
    half = (L[(s + 1) % 4] + L[(s + 3) % 4])/4; h = half*math.tan(PITCH)
    m1 = ((b[0] + c[0])/2, (b[1] + c[1])/2); m0 = ((d[0] + a[0])/2, (d[1] + a[1])/2)
    V = [*a, 0, *b, 0, *c, 0, *d, 0, *m1, h, *m0, h]
    V = [round(v, 2) for v in V]
    RT = [0, 1, 4, 0, 4, 5, 2, 3, 5, 2, 5, 4]           # the slope over a-b, the slope over c-d
    WT = [1, 2, 4, 3, 0, 5]                             # the gable over b-c, the gable over d-a
    return [V, RT, WT]

def main():
    raw = open(F, encoding='utf-8').read(); D = json.loads(raw)
    if FOCUS not in D['meta']['focus']: D['meta']['focus'].append(FOCUS)
    houses = []
    for bi, r in enumerate(D['b']):
        v = r[0][0]; m = len(v)//2; cx, cy = sum(v[0::2])/m, sum(v[1::2])/m
        if not inside(cx, cy, QUARTER): continue
        bp = D['bp'][r[3]]
        if bp.get('l') != '2' or bp.get('t') != 'apartments' or m != 4 or len(r[0]) != 1: continue
        k = int(bp.get('id', 'w0')[1:] or 0)
        roof = gable(v)
        if r[7] is not None and r[7] >= 0: D['roofs'][r[7]] = roof
        else: D['roofs'].append(roof); r[7] = len(D['roofs']) - 1
        r[1] = 7.0; r[2] = 0; r[8] = 3.4; r[17] = 3.6; r[18] = 3.3; r[9] = 1; r[10] = 'S'
        r[5] = WALLS[k % len(WALLS)]; r[6] = ROOF[(k//7) % len(ROOF)]; r[13] = 0
        feats = [f for f in (r[11] or '').split(',') if f and f not in ('quoins', 'lunette')]
        r[11] = ','.join(feats + ['quoins', 'lunette']); r[21] = 1
        houses.append(bi)
    # courtyard trees: none of the quarter's trees are in OpenStreetMap
    if not any(inside(t[0], t[1], QUARTER) for t in D['trees']):
        rnd = random.Random(1947)
        foot = [list(zip(r[0][0][0::2], r[0][0][1::2])) for r in D['b'] if any(inside(x, y, QUARTER) or math.dist((x, y), (-340, 800)) < 330 for x, y in zip(r[0][0][0::2][:1], r[0][0][1::2][:1]))]
        # each ground layer is a list of polygons, each a list of rings: the outline, then its holes
        hard = [poly for k in ('road_service', 'road_major', 'road_minor', 'sidewalk', 'plaza', 'road_path') for poly in D['flat'].get(k, [])]
        near = lambda rg: any(-700 < x < -30 and 500 < y < 1100 for x, y in zip(rg[0::2], rg[1::2]))
        hard = [poly for poly in hard if any(near(rg) for rg in poly)]
        on_hard = lambda x, y: any(in_flat(x, y, poly[0]) and not any(in_flat(x, y, h) for h in poly[1:]) for poly in hard)
        G = 8.5; added = 0
        for i in range(-80, 80):
            for j in range(-80, 80):
                x = -340 + i*G + rnd.uniform(-3, 3); y = 800 + j*G + rnd.uniform(-3, 3)
                if not inside(x, y, QUARTER) or rnd.random() > .62: continue
                if any(min(seg_d(x, y, *f[k], *f[(k + 1) % len(f)]) for k in range(len(f))) < 4.2 or inside(x, y, f) for f in foot if abs(f[0][0] - x) < 60 and abs(f[0][1] - y) < 60): continue
                if on_hard(x, y) or on_hard(x + 1.8, y) or on_hard(x - 1.8, y) or on_hard(x, y + 1.8) or on_hard(x, y - 1.8): continue
                D['trees'].append([round(x, 1), round(y, 1), 0, 2 if rnd.random() < .12 else 0, 0]); added += 1
        print('trees planted', added)
    # lawns: the courtyards are grass, so the whole quarter goes under the green layer; roads, paths and pavements draw over it
    lawn = [round(c, 1) for p in QUARTER for c in p]
    if [lawn] not in D['flat']['green']: D['flat']['green'].append([lawn])
    out = json.dumps(D, ensure_ascii=False, separators=(',', ':'))
    open(F, 'w', encoding='utf-8').write(out)
    print('houses', len(houses))

if __name__ == '__main__': main()
