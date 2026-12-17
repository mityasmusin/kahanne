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
OWN = ('quoins', 'lunette', 'nodormers', 'walldormer', 'fronton', 'balat')    # tokens this script owns and rewrites

# The panoramas show five or six window bays on a 23 m wall, so bays are 4 m wide.
# Per house, from the Yandex panoramas of 2026 (keyed by OpenStreetMap way). type 'H' = hipped roof with a small gabled dormer
# standing on the street wall; otherwise gabled, with 'lunette' (a half-round moulding and a small half-moon window in each gable);
# fronton='w' = a cross gable over the middle of the street wall with a big half-round window over a balcony. cam = where the panorama stands (lon, lat);
# bal = balconies on the wall it sees: (position along the wall from -0.5 to 0.5, floor, '' iron | 'b' white balusters | 's' solid panel).
# Houses hidden by trees in every panorama keep the shared look.
SPEC = {
  'w25431816': dict(type='H', wall='#dfb968', roof='#6e7377', cam=(27.566182, 53.911702), bal=[(-.2, 2, ''), (.2, 2, '')]),          # Kamunistychnaya 20
  'w25431823': dict(wall='#dcb867', cam=(27.566167, 53.911826), bal=[(-.3, 2, '')]),                                                   # Kamunistychnaya 22
  'w25432494': dict(wall='#e2c070', cam=(27.563748, 53.912673), bal=[(-.25, 2, '')]),                                                  # Kamunistychnaya 32
  'w25432526': dict(wall='#e4c47a'),                                                                                                    # Kamunistychnaya 34
  'w983377063': dict(wall='#e8d29a'),                                                                                                   # Kamunistychnaya 38
  'w25431822': dict(fronton='w', nolunette=True, wall='#e0b862', cam=(27.567249, 53.913394), bal=[(-.3, 2, 'b'), (.3, 2, 'b')]),               # Kisialiova 25
  'w25431829': dict(wall='#e3bd64', roof='#5f6468', cam=(27.566090, 53.913848), bal=[(.15, 2, 'b')]),                                 # Kisialiova 37
  'w25432458': dict(wall='#e2bb63', cam=(27.565680, 53.914007), bal=[(.3, 2, 'b')]),                                                   # Kisialiova 39
  'w25432403': dict(wall='#e3c27a'),                                                                                                    # Kisialiova 47
  'w25431825': dict(type='H', wall='#e3c174', roof='#b9bcbb', cam=(27.566460, 53.911919), bal=[(-.08, 2, ''), (.25, 2, '')]),       # Kuibysheva 25
  'w25431837': dict(wall='#e1bd6a', roof='#b8bbba', nolunette=True),                                                                    # Kuibysheva 27
  'w25431824': dict(type='H', wall='#e0bb6a', roof='#b6b9b8', cam=(27.567589, 53.912784), bal=[(-.2, 2, 'b')]),                      # Kuibysheva 29
  'w25432495': dict(type='H', wall='#ecdfba', roof='#8d8983', cam=(27.561134, 53.913442), bal=[(-.12, 2, 's'), (.2, 2, 's')]),       # Bahdanovicha 12
  'w25432560': dict(type='H', wall='#ebdcb4', roof='#857c72', cam=(27.561306, 53.913655), bal=[(-.12, 2, 's'), (.08, 2, 's')]),      # Bahdanovicha 14
  'w25432558': dict(type='H', wall='#ecdcb6', roof='#8d8983'),                                                                          # Bahdanovicha 14A (hidden; as its street)
  'w25432546': dict(type='H', wall='#ebdbb2', roof='#8a8378'),                                                                          # Bahdanovicha 16 (hidden; as its street)
  'w25432455': dict(type='H', wall='#eddfb9', roof='#8a8378', cam=(27.561910, 53.914403), bal=[(-.2, 2, 's'), (.12, 2, 's')]),       # Bahdanovicha 20
  'w25432407': dict(type='H', wall='#ecdcb3', roof='#9a958c', cam=(27.562105, 53.914649), bal=[(-.3, 2, 's'), (.1, 2, 's')]),        # Bahdanovicha 22
  'w25432475': dict(wall='#e3bf62', cam=(27.563748, 53.912673), bal=[(-.25, 2, 'b'), (.25, 2, 'b')]),                                # Chycheryna 8
  'w25432535': dict(wall='#e2c477', roof='#a9adae', cam=(27.563982, 53.912921), bal=[(.1, 2, '')]),                                   # Chycheryna 9
  'w25432528': dict(fronton='w', nolunette=True, wall='#d9b55c', cam=(27.563982, 53.912921), bal=[(-.3, 2, 'b'), (.3, 2, 'b')]),              # Chycheryna 10
  'w25432580': dict(wall='#dfbe68', nolunette=True),                                                                                    # Chycheryna 12
  'w25432537': dict(wall='#e0bc66', cam=(27.564674, 53.913667), bal=[(-.35, 2, 'b'), (.05, 2, 'b')]),                                # Chycheryna 14
}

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

def hip(ring):
    """A hipped roof over a rectangle: the ridge along the long axis, stopping short of each end, four slopes, no gables."""
    P = list(zip(ring[0::2], ring[1::2]))
    if sum(P[i][0]*P[(i + 1) % 4][1] - P[(i + 1) % 4][0]*P[i][1] for i in range(4)) < 0: P = P[::-1]
    L = [math.dist(P[i], P[(i + 1) % 4]) for i in range(4)]
    s = 0 if L[0] + L[2] >= L[1] + L[3] else 1
    a, b, c, d = (P[s], P[(s + 1) % 4], P[(s + 2) % 4], P[(s + 3) % 4])
    half = (L[(s + 1) % 4] + L[(s + 3) % 4])/4; h = half*math.tan(PITCH)
    m1 = ((b[0] + c[0])/2, (b[1] + c[1])/2); m0 = ((d[0] + a[0])/2, (d[1] + a[1])/2)
    Lr = math.dist(m0, m1); k = min(.45, half/Lr)                       # the hips slope like the sides
    r0 = (m0[0] + (m1[0] - m0[0])*k, m0[1] + (m1[1] - m0[1])*k); r1 = (m1[0] + (m0[0] - m1[0])*k, m1[1] + (m0[1] - m1[1])*k)
    V = [round(v, 2) for v in (*a, 0, *b, 0, *c, 0, *d, 0, *r1, h, *r0, h)]
    RT = [0, 1, 4, 0, 4, 5, 2, 3, 5, 2, 5, 4, 1, 2, 4, 3, 0, 5]
    return [V, RT, []]

def seen_edge(ring, cam):
    """The wall the panorama camera looks at: the edge whose outward side faces the camera most squarely."""
    P = list(zip(ring[0::2], ring[1::2]))
    if sum(P[i][0]*P[(i + 1) % 4][1] - P[(i + 1) % 4][0]*P[i][1] for i in range(4)) < 0: P = P[::-1]
    best = None
    for i in range(4):
        (x1, y1), (x2, y2) = P[i], P[(i + 1) % 4]; L = math.dist(P[i], P[(i + 1) % 4]); ux, uy = (x2 - x1)/L, (y2 - y1)/L
        nx, ny = uy, -ux; mx, my = (x1 + x2)/2, (y1 + y2)/2; dx, dy = cam[0] - mx, cam[1] - my; dd = math.hypot(dx, dy) or 1
        sc = (dx*nx + dy*ny)/dd
        if best is None or sc > best[0]: best = (sc, (x1, y1), (ux, uy), L, (nx, ny))
    return best[1:]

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
        sp = SPEC.get(bp.get('id'), {})
        roof = hip(v) if sp.get('type') == 'H' else gable(v)
        if r[7] is not None and r[7] >= 0: D['roofs'][r[7]] = roof
        else: D['roofs'].append(roof); r[7] = len(D['roofs']) - 1
        r[1] = 7.0; r[2] = 0; r[8] = 3.4; r[17] = 3.6; r[18] = 4.0; r[9] = 1; r[10] = 'S'
        r[5] = WALLS[k % len(WALLS)]; r[6] = ROOF[(k//7) % len(ROOF)]; r[13] = 0
        if sp.get('wall'): r[5] = sp['wall']
        if sp.get('roof'): r[6] = sp['roof']
        feats = [f for f in (r[11] or '').split(',') if f and f.split('@')[0].split(':')[0] not in OWN]
        own = ['quoins'] + ([] if sp.get('type') == 'H' or sp.get('nolunette') else [sp.get('gable', 'lunette')])
        own.append('nodormers')                           # no panorama shows a dormer on the slopes: chimneys only
        if 'cam' in sp:                                   # balconies and the wall dormer go on the wall the panorama shows
            cam = ((sp['cam'][0] - 27.569740)*65579.8, (sp['cam'][1] - 53.906078)*110574)
            (x1, y1), (ux, uy), L, (nx, ny) = seen_edge(v, cam)
            at = lambda f: f"{x1 + ux*L*(.5 + f) + nx*.05:.1f}/{y1 + uy*L*(.5 + f) + ny*.05:.1f}"
            if sp.get('type') == 'H': own.append('walldormer@' + at(0))
            if sp.get('fronton'): own.append('fronton@' + at(0) + ':9:' + sp['fronton'])
            for f0, fl0, kind in sp.get('bal', []): own.append(f"balat@{at(f0)}:{fl0}:2.4" + (':' + kind if kind else ''))
        r[11] = ','.join(feats + own); r[21] = 1
        houses.append(bi)
    # Kamunistychnaya 24 is a later office house: cream walls, a red tiled roof (panorama 2026)
    for r in D['b']:
        if D['bp'][r[3]].get('id') == 'w25432459': r[5] = '#efe6d3'; r[6] = '#b0503a'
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
