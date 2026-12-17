"""Asmolovka: bring the quarter into the detailed map and give its post-war houses their shared look.

Run once from the repository root: python3 tools/districts/asmolovka.py
It rewrites minsk.json in place (compact JSON, the same way every other tool writes it) and is safe to run again.

What it does, all inside the outline OpenStreetMap gives for the quarter (place=quarter "Асмалоўка"):
- adds a rectangle round the quarter to meta.focus, so the houses get full detail and can be walked
- every two-storey block of flats with a plain rectangular plan becomes an Asmolovka house: stucco walls with a light cornice,
  belt and plinth, cream rusticated corners ('quoins'), 3.6 m ground floor, 3.4 m upper floor, 4.5 m window bays, and the roof,
  dormer, cross gable, balconies and street door that the panoramas and the satellite picture show for that house (SPEC below)
- lays lawn under the whole quarter (roads, paths and pavements draw over it)
- plants a tree under every crown the satellite picture shows (asmolovka_trees.json), and the street rows the panoramas show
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
OWN = ('quoins', 'lunette', 'nodormers', 'walldormer', 'fronton', 'balat', 'housedoor')    # tokens this script owns and rewrites

# The panoramas show five windows on a 23 m wall and four on a 16 m gable end, so bays are 4.5 m wide.
#
# Per house (keyed by OpenStreetMap way), from two sources:
# - Yandex street panoramas of 2026, and of 2019 and 2010 where summer leaves hide the house in 2026: colours, balconies, entrances,
#   which wall has the dormer or the cross gable;
# - the Yandex satellite picture, for the houses no panorama reaches: roof shape (hipped or gabled) and where the dormer sits.
# There are three kinds of house:
#   type 'H'  a hipped roof with one small gabled dormer standing on a wall (Kuibysheva, Bahdanovicha, most courtyard houses);
#   default   a gabled roof, a half-round moulding with a half-moon window in each gable end ('lunette');
#   fronton   'w' = a cross gable over the middle of the street wall with a big half-round window over a balcony (Kisialiova 25, 37, 39,
#             Chycheryna 10, 14); 'p' = small plain pediments (Kuibysheva 27).
# cam = where the panorama stands (lon, lat); dir = the compass side a feature faces, as (east, north), read off the satellite picture;
# side = 'short' | 'long' forces which wall is meant. bal = balconies on that wall: (position along the wall from -0.5 to 0.5, floor,
# '' iron | 'b' white balusters | 's' solid panel). door = position of a street entrance on that wall. dorm = positions of dormers.
# src says what the entry rests on: 'pano' (seen from the street) or 'sat' (roof only, walls not seen: colours follow the neighbours).
CREAM = '#ebdcb4'
SPEC = {
  'w25431816': dict(type='H', wall='#dfb968', roof='#6e7377', cam=(27.566182, 53.911702), bay=5.4, bal=[(-.2, 2, ''), (.2, 2, '')]),   # Kamunistychnaya 20 (four windows on its 22 m)
  'w25431823': dict(wall='#dcb867', cam=(27.566167, 53.911826), bal=[(-.3, 2, '')], dormdir=(-1, .5)),                                  # Kamunistychnaya 22
  'w25432521': dict(wall='#e9dfc0', cam=(27.564705, 53.912078), side='short', door=0, bal=[(-.27, 2, 'b'), (.27, 2, 'b')]),             # Kamunistychnaya 26 (2010, 2019)
  'w25432522': dict(wall='#e6d9ae', cam=(27.564309, 53.912222), side='short', door=0, bal=[(-.27, 2, 'b'), (.27, 2, 'b')]),             # Kamunistychnaya 28 (2019)
  'w25432494': dict(wall='#e2c070', cam=(27.563748, 53.912673), bal=[(-.25, 2, '')], dormdir=(-1, .3)),                                 # Kamunistychnaya 32
  'w25432526': dict(wall='#e4c47a', dormdir=(-1, .3)),                                                                                  # Kamunistychnaya 34
  'w25432525': dict(type='H', src='sat', dir=(-.5, -1)),                                                                                # Kamunistychnaya 34A
  'w25432536': dict(type='H', src='sat', dir=(.2, -1)),                                                                                 # Kamunistychnaya 36
  'w983377063': dict(wall='#e8d29a', dormdir=(-1, .2)),                                                                                 # Kamunistychnaya 38
  'w25431822': dict(fronton='w', nolunette=True, wall='#e0b862', cam=(27.567249, 53.913394), bal=[(-.3, 2, 'b'), (.3, 2, 'b')]),        # Kisialiova 25
  'w25431821': dict(type='H', src='sat'),                                                                                               # the house east of Kisialiova 25
  'w25431828': dict(type='H', src='sat', dir=(1, -.2)),                                                                                 # Kisialiova 27
  'w25431820': dict(type='H', src='sat', dir=(.5, 1)),                                                                                  # Kisialiova 29
  'w25431827': dict(type='H', src='sat', dir=(1, -.6)),                                                                                 # Kisialiova 31
  'w25431819': dict(type='H', src='sat', dir=(1, .3)),                                                                                  # Kisialiova 33
  'w25432460': dict(type='H', src='sat', dir=(.6, -1)),                                                                                 # Kisialiova 35
  'w25431829': dict(fronton='w', nolunette=True, wall='#e3bd64', roof='#5f6468', cam=(27.565712, 53.914028), bal=[(-.3, 2, 'b'), (.3, 2, 'b')]),   # Kisialiova 37 (2019)
  'w25432458': dict(fronton='w', nolunette=True, wall='#e2bb63', cam=(27.565680, 53.914007), side='long', bal=[(-.3, 2, 'b'), (.3, 2, 'b')]),      # Kisialiova 39
  'w25432493': dict(src='sat', dormdir=(-1, .3)),                                                                                       # Kisialiova 41
  'w25432539': dict(type='H', src='sat', dir=(.3, -1)),                                                                                 # Kisialiova 43
  'w25432453': dict(type='H', src='sat', dir=(.2, -1)),                                                                                 # Kisialiova 45
  'w25432403': dict(wall='#e3c27a', dormdir=(-1, .2)),                                                                                  # Kisialiova 47
  'w25432454': dict(type='H', src='sat', dir=(1, .3)),                                                                                  # Kisialiova 49
  'w25431825': dict(type='H', wall='#e3c174', roof='#b9bcbb', cam=(27.566460, 53.911919), bal=[(-.08, 2, ''), (.25, 2, '')]),           # Kuibysheva 25
  'w25431837': dict(wall='#e1bd6a', roof='#b8bbba', nolunette=True, cam=(27.567041, 53.912363), side='long', frontons=[(-.27, 5, 'p'), (.27, 5, 'p')], dormdir=(-1, .6), dorm=[-.3, 0, .3]),   # Kuibysheva 27
  'w25431824': dict(type='H', wall='#e0bb6a', roof='#b6b9b8', cam=(27.567589, 53.912784), bal=[(-.2, 2, 'b')]),                         # Kuibysheva 29
  'w25432495': dict(type='H', wall='#ecdfba', roof='#8d8983', cam=(27.561134, 53.913442), bal=[(-.12, 2, 's'), (.2, 2, 's')]),          # Bahdanovicha 12
  'w25432560': dict(type='H', wall='#ebdcb4', roof='#857c72', cam=(27.561306, 53.913655), bal=[(-.12, 2, 's'), (.08, 2, 's')]),         # Bahdanovicha 14
  'w25432558': dict(type='H', wall='#ecdcb6', roof='#8d8983', src='sat'),                                                               # Bahdanovicha 14A
  'w25432546': dict(type='H', wall='#ebdbb2', roof='#8a8378', src='sat', dir=(-1, .6)),                                                 # Bahdanovicha 16
  'w25432561': dict(type='H', wall=CREAM, roof='#8a8378', src='sat', dir=(-1, .2)),                                                     # Bahdanovicha 18
  'w25432455': dict(type='H', wall='#eddfb9', roof='#8a8378', cam=(27.561910, 53.914403), bal=[(-.2, 2, 's'), (.12, 2, 's')]),          # Bahdanovicha 20
  'w25432407': dict(type='H', wall='#ecdcb3', roof='#9a958c', cam=(27.562105, 53.914649), bal=[(-.3, 2, 's'), (.1, 2, 's')]),           # Bahdanovicha 22
  'w25432475': dict(wall='#e3bf62', cam=(27.563748, 53.912673), bal=[(-.25, 2, 'b'), (.25, 2, 'b')], dormdir=(-1, .3)),                 # Chycheryna 8
  'w25432535': dict(wall='#e2c477', roof='#a9adae', cam=(27.563982, 53.912921), bal=[(.1, 2, '')], dormdir=(-1, .3)),                   # Chycheryna 9
  'w25432528': dict(fronton='w', nolunette=True, wall='#d9b55c', cam=(27.563982, 53.912921), bal=[(-.3, 2, 'b'), (.3, 2, 'b')]),        # Chycheryna 10
  'w25432580': dict(wall='#dfbe68', nolunette=True, dormdir=(-1, .5), dorm=[-.32, 0, .32]),                                             # Chycheryna 12
  'w25432530': dict(src='sat', dormdir=(-1, .3)),                                                                                       # Chycheryna 13
  'w25432537': dict(fronton='w', nolunette=True, wall='#e0bc66', roof='#c3ccc6', cam=(27.564632, 53.913646), side='long', bal=[(-.3, 2, 'b'), (.3, 2, 'b')]),   # Chycheryna 14 (2019)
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

def seen_edge(ring, cam, side=None):
    """The wall a camera at cam looks at: the edge whose outward side faces it most squarely. side = 'long' | 'short' limits the choice."""
    P = list(zip(ring[0::2], ring[1::2]))
    if sum(P[i][0]*P[(i + 1) % 4][1] - P[(i + 1) % 4][0]*P[i][1] for i in range(4)) < 0: P = P[::-1]
    Ls = [math.dist(P[i], P[(i + 1) % 4]) for i in range(4)]; mid = (max(Ls) + min(Ls))/2
    best = None
    for i in range(4):
        (x1, y1), (x2, y2) = P[i], P[(i + 1) % 4]; L = Ls[i]; ux, uy = (x2 - x1)/L, (y2 - y1)/L
        if side and (L > mid) != (side == 'long'): continue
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
        r[1] = 7.0; r[2] = 0; r[8] = 3.4; r[17] = 3.6; r[18] = sp.get('bay', 4.5); r[9] = 1; r[10] = 'S'
        r[5] = WALLS[k % len(WALLS)]; r[6] = ROOF[(k//7) % len(ROOF)]; r[13] = 0
        if sp.get('wall'): r[5] = sp['wall']
        if sp.get('roof'): r[6] = sp['roof']
        feats = [f for f in (r[11] or '').split(',') if f and f.split('@')[0].split(':')[0] not in OWN]
        own = ['quoins'] + ([] if sp.get('type') == 'H' or sp.get('nolunette') else [sp.get('gable', 'lunette')])
        own.append('nodormers')                           # no panorama shows a dormer on the slopes: chimneys only
        far = lambda d: (cx + 300*d[0], cy + 300*d[1])
        wall = lambda cam, side=None: (lambda e: (lambda f: f"{e[0][0] + e[1][0]*e[2]*(.5 + f) + e[3][0]*.05:.1f}/{e[0][1] + e[1][1]*e[2]*(.5 + f) + e[3][1]*.05:.1f}"))(seen_edge(v, cam, side))
        if 'cam' in sp or 'dir' in sp:                    # the wall the panorama shows, or the side the satellite picture shows
            cam = ((sp['cam'][0] - 27.569740)*65579.8, (sp['cam'][1] - 53.906078)*110574) if 'cam' in sp else far(sp['dir'])
            at = wall(cam, sp.get('side') or (None if 'cam' in sp else 'long'))
            if sp.get('type') == 'H': own.append('walldormer@' + at(0))
            if sp.get('fronton'): own.append('fronton@' + at(0) + ':9:' + sp['fronton'])
            for f0, w0, k0 in sp.get('frontons', []): own.append(f"fronton@{at(f0)}:{w0}:{k0}")
            if 'door' in sp: own.append('housedoor@' + at(sp['door']))
            for f0, fl0, kind in sp.get('bal', []): own.append(f"balat@{at(f0)}:{fl0}:2.4" + (':' + kind if kind else ''))
        if 'dormdir' in sp:                               # gabled houses: the small dormer the satellite picture shows on one slope
            at = wall(far(sp['dormdir']), 'long')
            for f0 in sp.get('dorm', [0]): own.append('walldormer@' + at(f0))
        r[11] = ','.join(feats + own); r[21] = 1
        houses.append(bi)
    # Kamunistychnaya 24 is a later office house: cream walls, a red tiled roof (panorama 2026)
    for r in D['b']:
        if D['bp'][r[3]].get('id') == 'w25432459': r[5] = '#efe6d3'; r[6] = '#b8603f'
    # Trees. OpenStreetMap maps none here, so they come from the Yandex satellite picture: asmolovka_trees.json holds a point under
    # every tree crown it shows (found by colour, on a loose 8 m grid, kept off houses, roads and paths). The street rows the panoramas
    # show are added on top: both sides of Chycheryna, the north side of Kamunistychnaya, the south side of Kisialiova.
    D['trees'] = [t for t in D['trees'] if not inside(t[0], t[1], QUARTER)]
    rnd = random.Random(1947)
    pts = [tuple(p) for p in json.load(open(os.path.join(os.path.dirname(__file__), 'asmolovka_trees.json')))]
    foot = [list(zip(r[0][0][0::2], r[0][0][1::2])) for r in D['b'] if -700 < r[0][0][0] < -60 and 520 < r[0][0][1] < 1080]
    hard = [poly for k in ('road_service', 'road_major', 'road_minor', 'plaza', 'road_path') for poly in D['flat'].get(k, [])
            if any(-700 < x < -30 and 500 < y < 1100 for x, y in zip(poly[0][0::2], poly[0][1::2]))]
    on_hard = lambda x, y: any(in_flat(x, y, poly[0]) and not any(in_flat(x, y, h) for h in poly[1:]) for poly in hard)
    rows = [((-405, 707), (-300, 893), 7.5), ((-405, 707), (-300, 893), -7.5),      # Chycheryna, both verges
            ((-300, 643), (-535, 774), -8.5),                                         # Kamunistychnaya, north side
            ((-150, 800), (-455, 972), 8.5)]                                          # Kisialiova, south side
    for (ax, ay), (bx, by), off in rows:
        L = math.dist((ax, ay), (bx, by)); ux, uy = (bx - ax)/L, (by - ay)/L; t = 6
        while t < L - 6:
            x = ax + ux*t + uy*off + rnd.uniform(-.6, .6); y = ay + uy*t - ux*off + rnd.uniform(-.6, .6); t += 9 + rnd.uniform(-1, 1)
            if not inside(x, y, QUARTER) or on_hard(x, y): continue
            if any(abs(f[0][0] - x) < 60 and abs(f[0][1] - y) < 60 and (inside(x, y, f) or min(seg_d(x, y, *f[k], *f[(k + 1) % len(f)]) for k in range(len(f))) < 3) for f in foot): continue
            if all(math.dist((x, y), p) > 5.5 for p in pts): pts.append((round(x, 1), round(y, 1)))
    for x, y in pts: D['trees'].append([x, y, 0, 2 if rnd.random() < .1 else 0, 0])
    print('trees planted', len(pts))
    # lawns: the courtyards are grass, so the whole quarter goes under the green layer; roads, paths and pavements draw over it
    lawn = [round(c, 1) for p in QUARTER for c in p]
    if [lawn] not in D['flat']['green']: D['flat']['green'].append([lawn])
    out = json.dumps(D, ensure_ascii=False, separators=(',', ':'))
    open(F, 'w', encoding='utf-8').write(out)
    print('houses', len(houses))

if __name__ == '__main__': main()
