"""Nemiga and the Upper Town: everything between the avenue's detailed strip and the north-west edge of the data, from Haradski Val
to the Svislach (Nemiga Street with both its sides, Freedom Square, the cathedrals, Revalucyjnaja, Internacyjanalnaja, Zybickaja).
Run from the repository root: python3 tools/districts/nemiga.py. Safe to run again. Method: README.md in this folder.
SPEC is keyed by OpenStreetMap way; src says what each entry rests on ('pano' = street panorama, 'sat' = satellite only)."""
import json, math, os, random, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); F = os.path.join(ROOT, 'minsk.json')
HERE = os.path.dirname(__file__)
U = (0.74338, 0.66887); N = (-0.66887, 0.74338)                 # the avenue's own grid: U along it to the north-east, N square to it to the north-west
P = lambda u, n: [round(u*U[0] + n*N[0], 1), round(u*U[1] + n*N[1], 1)]
UN = lambda x, y: (x*U[0] + y*U[1], x*N[0] + y*N[1])
AREA = [P(-1760, 289), P(-480, 289), P(-480, 762), P(-1760, 762)]
ROOF = dict(RED='#b4553f', GREEN='#599784', LIGHT='#b7bdbf', MID='#8a9093', DARK='#5f6569')   # tiles or red metal, the Upper Town's green metal, new light metal, grey, dark flat
RED, GREEN, LIGHT, MID, DARK = (ROOF[k] for k in ('RED', 'GREEN', 'LIGHT', 'MID', 'DARK'))
BRICK = {'#a8553f', '#a5523f', '#b0553c', '#a8483a', '#9e4c39'}   # bare brick walls get courses drawn; every other checked wall is smooth plaster
SPEC = {   # all from street panoramas (2026; Freedom Square 2019), see nemiga_notes.md
  'w25387312':  dict(wall='#efe2ad', src='pano'),                                   # Peter and Paul church
  'w25387324':  dict(wall='#d9cdb5', roof=DARK, src='pano'),                                   # Freedom Square 17, the beige office slab
  'w53037722':  dict(wall='#eadfb8', shop=1, src='pano'),                           # Nemiga 3: cream fronts, red mansards, shops
  'w25387271':  dict(wall='#eadfb8', shop=1, src='pano'),
  'w25387260':  dict(wall='#eadfb8', shop=1, src='pano'),
  'w53037751':  dict(wall='#efe8da', base='#d48c7c', base2=1, shop=2, src='pano'),           # Nemiga 5: white over a pink shop floor, round corner tower
  'w25387439':  dict(wall='#8fa3b3', src='pano'),                                   # Nemiga 12A, the glass drum
  'w960722750': dict(wall='#a9a7a0', src='pano'),                                   # the trade house: grey concrete terraces
  'w25387326':  dict(wall='#7a8087', src='pano'),                                   # the dark glass hall beside the church
  'w25434522':  dict(wall='#ecebe6', add='loggias', src='pano'),                  # the long house: white panel towers with glazed loggia bands
  'w25434457':  dict(wall='#ecebe6', add='loggias', src='pano'),
  'w543987863': dict(wall='#ecebe6', add='loggias', src='pano'),
  'w25387231':  dict(wall='#f4f2ea', src='pano'),                                   # the Town Hall
  'w25387224':  dict(wall='#e8e0c8', src='pano'),                                   # Freedom Square 2, 4, 8: the cream two-storey row
  'w25387321':  dict(wall='#e8e0c8', src='pano'),
  'w25387279':  dict(wall='#e8e0c8', src='pano'),
  'w35995638':  dict(wall='#e8a48e', add='rustic', src='pano'),                     # Revalucyjnaja 8
  'w25387343':  dict(wall='#e8c878', src='pano'),                                   # Revalucyjnaja 10
  'w25387462':  dict(wall='#eee2bd', src='pano'),                                   # Revalucyjnaja 5
  'w35995636':  dict(wall='#d9a05c', floors=3, src='pano'),                                   # Revalucyjnaja 6
  'w482601237': dict(wall='#ece4cc', floors=3, src='pano'),                                   # Revalucyjnaja 3
}

def inside(x, y, poly):
    c = False
    for i in range(len(poly)):
        x1, y1 = poly[i]; x2, y2 = poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1)*(y - y1)/(y2 - y1) + x1: c = not c
    return c

def low_hip(ring, pitch=math.radians(20)):
    """A low hipped roof over a rectangle (heights from the eave): ridge along the long axis, four slopes."""
    Pn = list(zip(ring[0::2], ring[1::2]))
    if sum(Pn[i][0]*Pn[(i + 1) % 4][1] - Pn[(i + 1) % 4][0]*Pn[i][1] for i in range(4)) < 0: Pn = Pn[::-1]
    L = [math.dist(Pn[i], Pn[(i + 1) % 4]) for i in range(4)]; s = 0 if L[0] + L[2] >= L[1] + L[3] else 1
    a, b, c, d = Pn[s], Pn[(s + 1) % 4], Pn[(s + 2) % 4], Pn[(s + 3) % 4]
    half = (L[(s + 1) % 4] + L[(s + 3) % 4])/4; h = half*math.tan(pitch)
    m1 = ((b[0] + c[0])/2, (b[1] + c[1])/2); m0 = ((d[0] + a[0])/2, (d[1] + a[1])/2); Lr = math.dist(m0, m1); k = min(.45, half/Lr)
    r0 = (m0[0] + (m1[0] - m0[0])*k, m0[1] + (m1[1] - m0[1])*k); r1 = (m1[0] + (m0[0] - m1[0])*k, m1[1] + (m0[1] - m1[1])*k)
    V = [round(q, 2) for q in (*a, 0, *b, 0, *c, 0, *d, 0, *r1, h, *r0, h)]
    return [V, [0, 1, 4, 0, 4, 5, 2, 3, 5, 2, 5, 4, 1, 2, 4, 3, 0, 5], []]

def nemiga3(D):
    """Nemiga 3 is one footprint in OpenStreetMap (shops in front, a car park deck behind) and was drawn as one yellow slab.
    The street front is really a row of separate houses (panoramas of 2026 from three points): from the north-east a cream house of
    3 floors, a white one of 4, a taller cream one with a gable over the middle, a pale yellow one and a white one, all with red
    roofs and a glazed shop floor. The front 12 m become five houses of their own; the deck behind stays low and flat."""
    sys.path.insert(0, HERE); from asmolovka import gable
    B = D['b']; main = next(r for r in B if D['bp'][r[3]].get('id') == 'w53037722' and 'nem3sec' not in (r[11] or ''))
    if not any('nem3sec' in (r[11] or '') for r in B):
        v = main[0][0]; P = [(v[i], v[i + 1]) for i in range(0, len(v), 2)]
        p1, p2, p3 = P[1], P[2], P[3]; n = (0.743, -0.669); dep = 12.0
        L1 = math.dist(p3, p2); L2 = math.dist(p2, p1); T = L1 + L2
        def at(t):
            if t <= L1: k = t/L1; return (p3[0] + (p2[0] - p3[0])*k, p3[1] + (p2[1] - p3[1])*k)
            k = (t - L1)/L2; return (p2[0] + (p1[0] - p2[0])*k, p2[1] + (p1[1] - p2[1])*k)
        cuts = [0, 23, 46, 70, 94, T]
        spec = [('#efe8d6', 3, ''), ('#f6f6f4', 4, ''), ('#efe8d6', 5, 'F'), ('#efe2a8', 4, ''), ('#f6f6f4', 4, '')]
        for k, (wall, fl, extra) in enumerate(spec):
            a, b = at(cuts[k + 1]), at(cuts[k]); c = (b[0] + n[0]*dep, b[1] + n[1]*dep); d = (a[0] + n[0]*dep, a[1] + n[1]*dep)
            ring = [round(q, 1) for p in (a, b, c, d) for q in p]
            r = json.loads(json.dumps(main)); r[0] = [ring]; r[1] = round(4.4 + (fl - 1)*3.2 + .4, 1); r[8] = 3.2; r[17] = 4.4
            r[5] = wall; r[13] = 0; r[24] = 0; r[6] = RED; r[21] = 1; r[19] = 1; r[10] = 'S'; r[18] = 2.9; r[12] = [0]; r[15] = 0; r[16] = round(math.dist(a, b), 1)
            D['roofs'].append(gable(ring)); r[7] = len(D['roofs']) - 1
            mx, my = (a[0] + b[0])/2, (a[1] + b[1])/2
            r[11] = 'nem3sec' + (',fronton@%.1f/%.1f:7:w' % (mx, my) if extra == 'F' else '')
            B.append(r)
        for i in (1, 2, 3): P[i] = (round(P[i][0] + n[0]*(dep + .3), 1), round(P[i][1] + n[1]*(dep + .3), 1))
        main[0][0] = [q for p in P for q in p]
    main[1] = 9.0; main[6] = LIGHT; main[19] = 0; main[12] = []; main[5] = '#cfcabb'; main[21] = 1; main[11] = 'nodormers,nochim'
    for r, wall in zip([r for r in B if 'nem3sec' in (r[11] or '')], ['#efe8d6', '#f6f6f4', '#efe8d6', '#efe2a8', '#f6f6f4']):
        r[5] = wall; r[21] = 1                                                                # the houses keep their own colours when the script runs again

def hipped(ring, pitch=35):
    """A hipped roof over any footprint: every wall slopes in at the same pitch up to a small flat top, the inset as deep as the
    footprint allows (the mitred offset of mansard(), taken as far in as it stays valid). Irregular old houses whose outline is too
    ragged for one gable get this (19 December 2026). None when even a shallow inset fails."""
    from shapely.geometry import Polygon
    P = Polygon([(ring[i], ring[i + 1]) for i in range(0, len(ring), 2)])
    w = P.minimum_rotated_rectangle; c = list(w.exterior.coords)
    short = min(math.dist(c[0], c[1]), math.dist(c[1], c[2]))
    d = short*.46
    while d > .8:
        m = mansard(ring, h=round(d*math.tan(math.radians(pitch)), 2), d=d, minfrac=.02)
        if m: return m
        d *= .85
    return None

def mansard(ring, h=3.2, d=1.3, minfrac=.25):
    """A mansard roof over any simple footprint (heights from the eave): a steep lower slope rising h metres while it steps d metres in
    from every wall, then a low top. The inset outline is the mitred offset of the walls; None when the footprint is too small or too
    ragged for that, and the caller keeps the old roof."""
    from shapely.geometry import Polygon
    import shapely
    P = [(ring[i], ring[i + 1]) for i in range(0, len(ring), 2)]
    if len(P) > 1 and P[0] == P[-1]: P = P[:-1]
    area = sum(P[i][0]*P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0]*P[i][1] for i in range(len(P)))/2
    if area < 0: P = P[::-1]
    n = len(P); Q = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        e1 = (b[0] - a[0], b[1] - a[1]); e2 = (c[0] - b[0], c[1] - b[1]); l1 = math.hypot(*e1) or 1; l2 = math.hypot(*e2) or 1
        n1 = (-e1[1]/l1, e1[0]/l1); n2 = (-e2[1]/l2, e2[0]/l2)                  # inward normals (counter-clockwise ring)
        m = (n1[0] + n2[0], n1[1] + n2[1]); ml = math.hypot(*m)
        if ml < 1e-6: return None
        m = (m[0]/ml, m[1]/ml); k = d/max(.35, m[0]*n1[0] + m[1]*n1[1])
        if k > 3*d: return None
        Q.append((b[0] + m[0]*k, b[1] + m[1]*k))
    po, pi = Polygon(P), Polygon(Q)
    if not pi.is_valid or pi.area < minfrac*po.area or not po.buffer(.01).contains(pi): return None
    V = []
    for x, y in P: V += [round(x, 2), round(y, 2), 0]
    for x, y in Q: V += [round(x, 2), round(y, 2), h]
    RT = []
    for i in range(n):
        j = (i + 1) % n; RT += [i, j, n + j, i, n + j, n + i]
    tris = shapely.constrained_delaunay_triangles(pi)
    idx = {(round(x, 2), round(y, 2)): n + k for k, (x, y) in enumerate(Q)}
    for t in tris.geoms:
        cs = list(t.exterior.coords)[:3]; ids = [idx.get((round(x, 2), round(y, 2))) for x, y in cs]
        if None in ids: return None
        RT += ids
    return [V, RT, []]

def part(D, way, x, y):
    """The part of a building (OpenStreetMap way) whose footprint centre is nearest to x, y."""
    best = None
    for r in D['b']:
        if D['bp'][r[3]].get('id') != way: continue
        v = r[0][0]; cx = sum(v[0::2])/(len(v)/2); cy = sum(v[1::2])/(len(v)/2); d = math.hypot(cx - x, cy - y)
        if best is None or d < best[0]: best = (d, r)
    return best[1] if best else None

def parts(D, way):
    return [r for r in D['b'] if D['bp'][r[3]].get('id') == way]

def setr(r, eave=None, wall=None, roof=None, base=None, feats=None, floors_h=None, flat=False):
    if r is None: return
    if eave is not None: r[1] = eave
    if floors_h: r[8] = floors_h
    if wall: r[5] = wall; r[21] = 1
    if roof: r[6] = roof
    if base is not None: r[13] = base or 0; r[24] = (r[17] or 4.0) if base else 0
    if flat: r[7] = -1
    if feats is not None:
        f = [t for t in (r[11] or '').split(',') if t]
        for t in feats:
            if t.startswith('-'): f = [q for q in f if q.split(':')[0].split('@')[0] != t[1:]]
            elif t not in f: f.append(t)
        r[11] = ','.join(f)

def streetfix(D):
    """Fixes from the street-level comparison of 18 December 2026: the map rendered from the exact point and direction of about 90
    street panoramas and set beside them. Heights here replace OpenStreetMap's where the photo plainly disagrees (floors counted)."""
    sys.path.insert(0, HERE); from asmolovka import gable
    def regable(r):
        if r is None or 'regab' in (r[11] or ''): return
        v = r[0][0]
        if len(v) == 8: D['roofs'].append(gable(v)); r[7] = len(D['roofs']) - 1; setr(r, feats=['regab'])
    for r in parts(D, 'w25327528'): setr(r, eave=8.5, floors_h=3.4)                         # Muzychny 1/2: two floors over a basement, not 20 m
    r = part(D, 'w25327498', -790, -32); setr(r, eave=5.2, floors_h=2.8, roof='#3f5a48')       # Herzen 12: one and a half storeys under a steep dark green roof
    if r is not None and 'mans' not in (r[11] or ''):
        m = mansard(r[0][0], h=3.6, d=2.6) or mansard(r[0][0], h=3.0, d=1.8)
        if not m:                                                                             # a ragged outline: a gable over its main rectangle
            from shapely.geometry import Polygon
            v = r[0][0]; mr = Polygon([(v[i], v[i + 1]) for i in range(0, len(v), 2)]).minimum_rotated_rectangle
            m = gable([round(q, 2) for p in list(mr.exterior.coords)[:4] for q in p])
        if m: D['roofs'].append(m); r[7] = len(D['roofs']) - 1; setr(r, feats=['mans'])
    for r in parts(D, 'w359177651'): setr(r, eave=4.0, floors_h=4.0, feats=['nodormers'])   # Zybickaja 8: a low white garage-like house
    for r in parts(D, 'w478294133'): setr(r, eave=3.0, floors_h=3.0, wall='#c9c7c0')        # the guard booth on Internacyjanalnaja: 7 m² drawn 16 m tall
    for r in parts(D, 'w532544199') + parts(D, 'w532544200'): setr(r, eave=19.0, floors_h=3.6, wall='#d5d8db', base='#3a3d42')   # Miasnikova 5, the court: five floors
    for r in parts(D, 'w25388486'): setr(r, eave=9.0, floors_h=4.5, wall='#ecebe7', feats=['smooth'])   # Kalektarnaja 4: a two-storey white hall, glazed band under the eaves
    for r in parts(D, 'w25387439'): setr(r, eave=15.0, floors_h=3.6, wall='#d3c4a6', feats=['smooth'])  # Nemiga 12A: beige block of four floors beside its glass drum
    for r in parts(D, 'w25387370'): setr(r, eave=8.0, floors_h=4.0, wall='#cdbfa5', feats=['smooth'])   # Nemiga 30: the beige two-storey shop base
    for r in parts(D, 'w441748756'): setr(r, eave=14.0, floors_h=3.4)                        # Herzen/Muzychny corner: four floors and a mansard
    r = part(D, 'w25327488', -800, -10); setr(r, eave=8.0, floors_h=4.0)                      # carriage-museum wing: two floors
    r = part(D, 'w25327505', -775, -45); setr(r, eave=4.6, floors_h=4.6)                      # Herzen 8B: one storey of peach panels
    for r in parts(D, 'w25327537'): setr(r, wall='#f2f0e8', roof='#b4553f', feats=['smooth'])   # St Joseph (Bernardine) church: white under red tiles
    for r in parts(D, 'w156144834'):
        if r[1] > 2: setr(r, wall='#f3f1ea', feats=['smooth'])                                # Freedom Square 23A: the white church front on the square
    for r in parts(D, 'r8478813'): setr(r, wall='#efe6cf', feats=['smooth'])                 # the Bernardine monastery: ivory, red roof
    for r in parts(D, 'w25387324'): setr(r, wall='#e6e5e1')                                 # Freedom Square 17: white-grey slab with blue glass bands
    for r in parts(D, 'w35995643'): setr(r, wall='#f3f2ee', roof=DARK, feats=['smooth'])     # Kamsamolskaja 3: the new white house with a round corner
    for r in parts(D, 'w25387402'): setr(r, wall='#d9d8d4', feats=['smooth'])                # Kamsamolskaja 6: plain grey-white
    for r in parts(D, 'w478294136'): setr(r, wall='#cdcac2', feats=['smooth'])               # Internacyjanalnaja 24A: grey-white
    for r in parts(D, 'w25387459'): setr(r, wall='#9e4c39', feats=['brick'])                 # Internacyjanalnaja 24: red brick behind the firs
    for r in parts(D, 'w25387282'): setr(r, roof=DARK, flat=True, feats=['nodormers', 'brick'])   # Zybickaja 27: flat roof behind a parapet, brick
    for r in parts(D, 'w465187327'): setr(r, feats=['darkfins'])                             # the bank: its fins are dark
    # mansard roofs the panoramas show (steep lower slope, dormers), on top of the walls: Nemiga 3, Revalucyjnaja 6, Zybickaja 2, 4, 6
    # and the corner house, the Herzen/Muzychny corner, Revalucyjnaja 17 on Haradski Val
    MANS = {'w35995636': '#8f3b36', 'w386718948': '#5c4038', 'w336559337': RED, 'r7657316': '#5c5552', 'w441748756': '#8f3b36',
            'w25434629': '#6b4a3a', 'w336559342': '#6b4a45'}
    for r in D['b']:
        way = D['bp'][r[3]].get('id'); sec = 'nem3sec' in (r[11] or '')
        if (way in MANS or sec) and 'mans' not in (r[11] or ''):
            m = mansard(r[0][0], h=3.0 if sec else 3.2)
            if m: D['roofs'].append(m); r[7] = len(D['roofs']) - 1; r[6] = RED if sec else MANS[way]; setr(r, feats=['mans'])

    # Nemiga 5, three blocks: the long front on Nemiga (white over a cream shop floor), the round corner tower at Revalucyjnaja (cream over
    # one terracotta floor) and the METRO block at Ramanauskaja Slabada (pink and cream over a two-storey dark red arcade)
    for q in parts(D, 'w53037751'):
        v = q[0][0]; cx = sum(v[0::2])/(len(v)/2); cy = sum(v[1::2])/(len(v)/2)
        if abs(cx + 1234) < 8 and abs(cy + 336) < 8: setr(q, wall='#f4f3ef', base='#e6d6a8')
        elif cx > -1225: setr(q, wall='#efe6d8', base='#b8664c')
        else: setr(q, wall='#ead6c8')

# The window pass: rows, columns and kinds of windows, shopfronts, dormers and balconies, building by building, read off the
# street-level comparison (the map drawn from each panorama's own point beside the photo). Key: way, or way@x/y for one part.
# eave = height of the wall top; rows = rows of windows counted on the photo, ground floor included; cls = window kind (S tall
# framed, H with hoods, M plain modern, K wide, C glass wall, V small village, R arched); bay = metres between window centres;
# gh = ground floor height; shop = 0 none, 1 square shop windows, 2 arched; tarch = 1 arched top row; dorm = 0 no dormers, 1 dormers;
# add / drop = features to add or take away (separated by +).
WIN = [
    ('w486762575', dict(cls='C', shop=1, gh=3.6)),                                        # Nemiga 2A: dark glass hall
    ('w53037751@-1219/-309', dict(eave=20.5, rows=6, cls='S', bay=2.8, gh=4.0)),          # Nemiga 5, corner house with the rotunda
    ('w53037751@-1217/-308', dict(eave=20.5, rows=6, cls='S', bay=2.8, gh=4.0)),
    ('w53037751@-1234/-336', dict(eave=21.5, rows=6, cls='S', bay=2.7, gh=4.2)),          # Nemiga 5, the white house
    ('w53037751@-1322/-446', dict(eave=23.0, rows=7, cls='S', bay=2.7, gh=3.6)),          # METRO block: two-storey arcade, five floors over it
    ('w53037751@-1344/-470', dict(eave=23.0, rows=7, cls='S', bay=2.7, gh=3.6)),
    ('w53037751@-1337/-483', dict(eave=23.0, rows=7, cls='S', bay=2.7, gh=3.6)),
    ('w156144834', dict(rows=2, cls='R', bay=5.5, dorm=0)),                               # Freedom Square 23A, the church: two tiers of tall arched windows
    ('w25387237', dict(rows=2, cls='S', bay=3.0)),                                         # Freedom Square 10: two tall floors of framed windows
    ('w611216464', dict(cls='S', rows=3)),                                                 # Freedom Square 13/2: white, tall windows
    ('w638748801', dict(cls='S', rows=3, gh=4.0, shop=2)),                               # Internacyjanalnaja 3: dark brick, arched ground-floor windows
    ('w38809285', dict(cls='S', rows=2, gh=3.4, shop=1, dorm=0)),                         # Internacyjanalnaja 5: two tall floors, cafe windows below
    ('w25327535', dict(cls='S', rows=2, bay=2.7, dorm=0)),                                # Internacyjanalnaja 23: two floors of close tall windows
    ('w960462884', dict(cls='C', add='fins')),                                            # Valadarskaha 2A tower: white piers and glass strips
    ('w38809286', dict(tarch=1)),                                                         # Haradski Val 10: arched windows in the top row
    ('w332899356', dict(cls='S', dorm=0)),                                                # Internacyjanalnaja 12: white, tall windows, iron balcony
    ('w35605528', dict(rows=4, dorm=0, wall='#e8c6aa')),                                   # Kamsamolskaja 17: peach, four floors, no dormers
    ('w35605527', dict(cls='S', rows=2)),                                                 # Kamsamolskaja 15: red brick, two floors
    ('w25387469', dict(cls='S', bay=2.8, add='balconies')),                               # Kamsamolskaja 13: white, tall windows, small balconies
    ('w25387471', dict(wall='#d9bd92')),                                                  # Pobeda cinema: sandy ochre all over, columns too
    ('w35605529', dict(wall='#a5523f', add='brick', drop='smooth')),                      # Internacyjanalnaja 22: dark red brick
    ('w25434673', dict(cls='M', shop=1, gh=3.6, add='balconies')),                       # Internacyjanalnaja 15: plain post-war windows, closed balconies, shop windows
    ('w441748756', dict(eave=12.0, rows=3, gh=4.4, cls='S', dorm=1)),                     # Herzen / Muzychny corner: two floors over a tall ground floor, mansard with dormers
    ('w25327528', dict(cls='S', rows=2, bay=2.6)),                                       # Muzychny 1/2: red brick, two floors of narrow tall windows
    ('w78411554', dict(eave=3.6, rows=1, cls='V', roof='gable', rc='#6b4a3a', dorm=1)),   # Zybickaja 9: one storey under brown gabled roofs with dormers
    ('w386718948', dict(cls='S', rows=4, gh=4.0, shop=1, dorm=1)),                       # Zybickaja 2/5: shop floor, three floors of tall windows, mansard dormers
    ('w180967655', dict(dorm=0)),                                                          # Zybickaja 3: one storey, a fronton, no dormers
    ('r7657316', dict(cls='S', rows=3, gh=4.4, shop=1, dorm=1)),                          # Zybickaja 6: shops below, two tall floors, dormers in the mansard
    ('w336559337', dict(eave=10.5, cls='S', rows=3, gh=4.0, shop=1, dorm=1)),            # Zybickaja 4: shop floor, two tall floors, mansard with dormers
    ('w25434629', dict(eave=14.0, cls='S', rows=4, gh=4.0, shop=1, bay=2.6, dorm=1)),     # Revalucyjnaja 17: sand, shops, three tall floors, dormers
    ('w263934875', dict(cls='S', rows=2, tarch=1, gh=4.2, shop=1)),                       # Revalucyjnaja 32: olive, round-headed upper windows, bar below
    ('w263934874', dict(cls='S', gh=4.2, shop=1, nobase=1, add='balconies')),             # Revalucyjnaja 30: iron balconies at the upper windows, shops below
    ('w25387419', dict(dorm=0, add='balconies')),                                         # Revalucyjnaja 7: white, small iron balconies, no dormers
    ('w35995626', dict(cls='S')),                                                          # Kamsamolskaja 12: tall framed windows
    ('w25387420', dict(cls='S', bay=2.9)),                                                # Revalucyjnaja 12: red, narrow tall windows
    ('w35995640', dict(cls='S', tarch=1, dorm=0)),                                         # Revalucyjnaja 14: yellow, round-headed upper windows
    ('w25387294', dict(cls='S', base='#e6d6a4')),                                          # Revalucyjnaja 4: peach over a pale yellow ground floor, tall windows
    ('w25327505', dict(eave=3.8, win=0, dorm=0, add='nochim+pilasters')),                 # Herzen 8B: one storey of blind peach panels, no windows to the street, no dormers
    ('w25327495', dict(wall='#f1efe8', cls='V', dorm=0)),                                  # Herzen 8: white, small windows, a gable end
    ('w25388485', dict(cls='S', rows=3)),                                                 # Miasnikova 25, the hotel: three floors of tall classical windows
    ('w25435123', dict(cls='M')),                                                          # Miasnikova 17: plain post-war windows and many balconies
    ('w532544199', dict(cls='K', bay=3.0)),                                               # Miasnikova 5: tall glass bays between grey stone piers
    ('w532544200', dict(cls='K', bay=3.0)),
    ('w25434608', dict(cls='S', dorm=0)),                                                  # Revalucyjnaja 28: yellow, tall windows, no dormers
    ('w35606014', dict(cls='S', tarch=1, base='#e0a493')),                                 # Revalucyjnaja 22: cream over a pink ground floor, arched upper windows
    ('w25387399', dict(cls='S')),                                                          # Revalucyjnaja 16: white, tall windows
    ('w35995645', dict(wall='#d3ccc0', cls='S')),                                         # Kamsamolskaja 8: grey-beige rusticated stone, big arched shop windows
    ('w25387313', dict(eave=9.5, rows=2, cls='S', add='blank@-1074/-225')),               # Freedom Square 15, the city museum: its end wall to the yard is blind
    ('w25327488', dict(rows=2, cls='S')),                                                  # the carriage wing: two floors
    ('w336559342', dict(cls='S', rows=2)),                                                 # Zybickaja corner house: two floors and an attic lunette
    ('w25327498@-790/-32', dict(cls='S', rc='#6f6b66')),                                   # Herzen 12: grey metal roof, not green
    ('w465187327', dict(win=0)),                                                           # the bank on Ramanauskaja Slabada: closed panels between its fins, no windows
    ('w25434654', dict(rows=3, tarch=1)),                                                  # Ramanauskaja Slabada 3: three floors, round-headed top windows
    ('w25434672', dict(dorm=0)),                                                           # Ramanauskaja Slabada 1: no dormers
    ('w25388473', dict(cls='M', bay=4.2, dorm=0)),                                         # Kalektarnaja 3: the white sports hall, small square windows
    ('w25388416', dict(cls='K', bay=2.6)),                                                 # Ramanauskaja Slabada 5: grey panels and ribbon windows
    ('w35740825', dict(wall='#bf9670', add='balconies')),                                  # Ramanauskaja Slabada 10B: brown tower, balconies on every floor
    ('w25327519', dict(cls='S', roof='gable', rc='#8f3b36')),                              # Bahdanovicha 2/4: white, under a red-brown pitched roof
    ('w25327504', dict(cls='S', dorm=1)),                                                  # Bahdanovicha 7: teal over pink, tall windows, dormers
    ('w25387282', dict(tarch=1)),                                                          # Zybickaja 27: red brick, round-headed top windows
    # --- the three-street pass (Internacyjanalnaja, Lenina, Muzychny), 18 December 2026, from 99 new panoramas ---
    ('w25327539@-794/-174', dict(eave=7.5, rows=2, cls='H', roof='gable', rc='#9a4a32', dorm=0)),  # Basilian monastery, the gable house over the arched passage on Muzychny
    ('w1213421919', dict(eave=15.0, rows=4, gh=4.0, cls='S', wall='#ece4d0', base='#a8553f', roof='flat')),  # Internacyjanalnaja 25A: brick ground floor, cream above, dark glazed attic
    ('w1019494219', dict(eave=6.5, rows=2, gh=2.4, cls='K', wall='#efe9dc', base='#8d8a84')),  # the one-storey terrace restaurant on its high stone base (Muzychny)
    ('w25327528@-762/-153', dict(wall='#f2f1ec', drop='brick', add='smooth')),               # Muzychny 1/2: the west wing is white plaster, the brick begins further east
    ('w25327509', dict(wall='#e6c3bb')),                                                  # Muzychny 3: pale pink, not salmon
    ('w25327540', dict(eave=9.5, rows=2, cls='S', wall='#f3f2ec', roof='gable', rc='#6f6b66')),                    # Herzen 2A: white, two floors under a gable, not 20 m
    ('w25327511', dict(wall='#efe2d8', dorm=1)),                                          # Muzychny 5: pale pinkish cream, green metal roof with dormers
    ('w638748801', dict(eave=14.0, rows=4, gh=4.0, cls='S', shop=2, wall='#dcdddc', base='#5f6062', roof='mansard', rc='#4a4d52', dorm=1)),  # Internacyjanalnaja 3: light grey, four floors over a dark grey ground floor with arches, dark mansard with dormers
    ('w38809289', dict(wall='#ece6d4')),                                                  # Internacyjanalnaja 14: light cream, not yellow
    ('w332888698', dict(wall='#8e97c9', cls='S', tarch=1, shop=2, gh=4.2, drop='bluebands+whitebands')),  # Internacyjanalnaja 16: lavender blue, round-headed windows
    ('w25387442', dict(wall='#e5dac3')),                                                  # Kamsamolskaja 16: pale stone cream, not yellow
    ('w25387452', dict(wall='#efe6d2', base='#dcbfa9', gh=4.2, shop=2, tarch=1, dorm=0)),  # Internacyjanalnaja 11, the Garni hotel: cream, pinkish ground floor with round-headed windows
    ('w478294136', dict(wall='#c9a46a', add='brick', drop='smooth')),    # Internacyjanalnaja 24A: buff yellow brick with balconies, not grey
    ('w25434624', dict(wall='#cda77a')),                                                  # Freedom Square 5, the corner on Internacyjanalnaja: buff ochre, not bright yellow
    ('w25327595', dict(eave=22.0, rows=6, gh=4.5, shop=2, wall='#efebe3', rc='#4f5257', roof='mansard', dorm=1)),  # Internacyjanalnaja 28, the Europe hotel: six floors and a dark mansard
    ('w25327551', dict(cls='K', bay=3.6, wall='#c2b195')),                                # Janki Kupaly 25: beige stone, big glass bays, red awnings over the windows
    ('w25327624', dict(wall='#e9dfc9')),                                                  # Internacyjanalnaja 30: cream, not grey
    ('w25327578', dict(wall='#e7e2d8')),                                                  # Internacyjanalnaja 32: pale stone
    ('r8478813', dict(wall='#d6bb72', cls='S', rows=3)),                                  # Freedom Square 23 on the Internacyjanalnaja corner: ochre yellow with white surrounds (panorama of 2026)
    ('w25327522', dict(wall='#efe9dc', eave=11.5, rows=3, cls='S', add='balconies')),    # Engelsa 3 on the corner with Internacyjanalnaja: white, three floors, iron balcony
    ('w180967644', dict(cls='S', rc='#8a3b30', dorm=1, wall='#eceae6')),                  # Internacyjanalnaja 25: white, red roof with dark red dormers
    ('w180967647', dict(cls='S', wall='#cf8676')),                                        # Internacyjanalnaja 27: salmon red with white surrounds
    ('w25327518', dict(wall='#d9c8ab', base='#7e6d5c')),                                  # Internacyjanalnaja 31: beige over a rubble-stone ground floor
    ('w775589274', dict(wall='#efe8d8', dorm=0)),                                        # Internacyjanalnaja 33B: cream, a pediment, red roof without dormers
    ('w25432683', dict(wall='#f1f0ec', base='#eadc9f', gh=3.6, rows=4, cls='S')),          # Lenina 21/21A: white over a pale yellow ground floor
    ('w25327684', dict(wall='#dcc28e', cls='S', rows=3)),                                 # Lenina 30, the hospital: ochre cream, three tall floors
    ('w25327679', dict(wall='#dcc28e', cls='S', eave=13.0, rows=3)),
    ('r6984454', dict(wall='#a9a294', base='#6f6a63', gh=4.5, bt=2.0, shop=0, cls='S', add='pilasters')),  # Lenina 17: grey-beige stone with a giant order, dark granite base
    ('w25327598', dict(wall='#59665e', win=0, rc='#3b463f')),                             # Lenina 20 corner block under reconstruction: wrapped in dark green netting on a steel frame (2026)
    ('w25434542', dict(wall='#bf7048')),                                                  # Lenina 2: terracotta orange like the rest of the row, darker than drawn
    ('w25432657', dict(wall='#bf7048')),                                                  # Lenina 4
    ('w25432614', dict(wall='#c4774e')),                                                  # Lenina 6
    ('w25432661', dict(wall='#d3925e')),                                                  # Lenina 3: orange ochre, not pale
    ('w25434542', dict(gh=6.5, shop=2, base='#7a4a38', bt=6.5)),                         # Lenina 2-8: a two-storey arcade of round arches in dark brown stone under the terracotta
    ('w25432657', dict(gh=6.5, shop=2, base='#7a4a38', bt=6.5)),
    ('w25432614', dict(gh=6.5, shop=2, base='#7a4a38', bt=6.5)),
    ('w25432641', dict(gh=6.5, shop=2, base='#7a4a38', bt=6.5)),
    ('w25432661', dict(gh=6.0, shop=2, base='#b9784c', bt=6.0)),                         # Lenina 3 and 5: tall round-arched ground floor under the ochre
    ('w25432665', dict(gh=6.0, shop=2, base='#b9784c', bt=6.0, wall='#d3925e')),
    ('w35995662', dict(wall='#aaa395')),                                                  # avenue 20 on the Lenina corner: grey-brown stone, not white
    ('w35995663', dict(base='#6e3b34', bt=1.2)),                                          # Lenina 14: dark red granite plinth under the sand stone
    ('w35995652', dict(wall='#d6d2c8', base='#a7a49d', shop=0)),                          # Lenina 13, the Svyatitsky house row: grey-beige stucco, rough grey ground floor
    ('w25327591', dict(wall='#d99260')),                                                  # Karla Marksa 28 on the Lenina corner: orange salmon
    ('w25327691', dict(wall='#d7bd85', base='#6e4a42', bt=1.0, rows=4, cls='M')),         # Lenina 30/2, the hospital blocks: buff, plain windows, dark red plinth
    ('w25327693', dict(wall='#d7bd85', base='#6e4a42', bt=1.0, cls='M')),
    ('w25327627', dict(wall='#b3ad9f', eave=14.0, rows=2, cls='S')),                      # Lenina 20, the Art Museum: grey stone, two tall storeys behind its portico
    ('w25432653', dict(wall='#d9b3a0', base='#8e4a3a')),                                  # Lenina 16 / Karla Marksa 33: salmon beige over a brown-red shop floor
    ('w1217885336', dict(eave=3.6, roof='hip', pitch=62, rc='#5c6064', wall='#f4f2ec', dorm=0)),   # the gate of the Peter and Paul church: two small white chapels
    ('w1217885337', dict(eave=3.6, roof='hip', pitch=62, rc='#5c6064', wall='#f4f2ec', dorm=0)),   # under steep dark pyramid roofs (panoramas of 2023)
    ('w25327595', dict(drop='drum', add='ironrail+balmany', wall='#eadfc6', bay=2.65)),   # warm cream, bays of 2.65 m, iron balconies in every other bay
    ('w156144834@-832.3/-227.3', dict(win=0, wall='#d3d3cc')),                          # Freedom Square 23A: the low annex beside the church has plain walls
    ('w156144834@-847.5/-237.3', dict(win=0, wall='#4d5054', eave=5.6)),                # and the entrance pavilion in the corner is dark grey with a glass front                                 # the Europe hotel has no domed towers: a rounded corner with balconies and curved gables (landmarks.js); black iron railings
    ('w38809286', dict(add='drum@-1199.5/-596:3.6:4:dome')),                               # Haradski Val 10: the round corner tower with its dome
    # --- Karla Marksa, Kirava, Kamsamolskaja and Revalucyjnaja, 18 December 2026, from 82 new panoramas ---
    ('w25327569', dict(rows=3, cls='S', tarch=1, wall='#c4bba7')),                       # Chyrvonaarmejskaja 3 (the swimming base on Karla Marksa): grey stone, three tall floors, round-headed hall windows
    ('w176540481', dict(wall='#ebdfbd', shop=0, drop='balconies')),                      # Kamsamolskaja 35 at Kirava: pale cream, plain windows down to the ground
    ('w25432689', dict(wall='#dcc6a0', base='#e4e0d5', shop=0, drop='balconies')),       # Kamsamolskaja 33: sand beige over a whitish ground floor, no balconies, not pink
    ('w35995661', dict(wall='#bdb38f')),                                                 # Independence 18, the Kamsamolskaja corner: khaki grey stone, not beige
    ('w976911450', dict(wall='#aba37d', base='#dcd8cc', shop=0)),                        # Kamsamolskaja 32: olive khaki over a pale ground floor
    ('w976911452', dict(wall='#d5a965')),                                                # the ochre corner with the round-headed shop windows: deeper ochre
    ('w35995650', dict(wall='#6c5a45', base='#4f4238', drop='rustic', add='smooth')),                                  # Karla Marksa 14 at Kamsamolskaja: dark brown stone with the rounded corner, not pale
    ('w25327680', dict(wall='#b9a987', base='#5d5750')),                                  # Kamsamolskaja 38: khaki rusticated stone over grey granite
    ('w25432653', dict(wall='#dcc6a2', base='#b55b40')),                                  # Karla Marksa 33 at Lenina: cream over a terracotta ground floor of shops, not pink
    ('w25327628', dict(wall='#a99f84', base='#8b8270')),                                  # Karla Marksa 31, the economics faculty: grey khaki stone, darker rusticated ground floor
    ('w25327616', dict(wall='#c8bea5', tarch=1)),                                         # Karla Marksa 29: grey stone, round-headed windows on the top floor
    ('w25432639', dict(wall='#ebe1c6', base='#d8b2a8')),                                  # Karla Marksa 25: pale cream over a pinkish ground floor, not white
    ('w586354950', dict(wall='#6f5949')),                                                 # Karla Marksa 9, the low cafe wing: dark brown, not yellow
    ('w35996172', dict(wall='#87402f', tarch=1)),                                         # Karla Marksa 5, the red brick house: deeper red, round-headed upper windows
    ('w25387563', dict(wall='#dcc3a3', base='#6a4a3e', tarch=1)),                         # Karla Marksa 3: pinkish beige, round-headed top windows, brown granite base
    ('w25387542', dict(wall='#dbb15d')),                                                  # Karla Marksa 1: deeper ochre yellow
    ('w552517231', dict(wall='#cbbea3')),                                                 # Karla Marksa 39: warm stone beige, not grey
    ('w25326702', dict(wall='#eeeee8', base='#d6d5cf', roof='flat', dorm=0)),             # Chyrvonaarmejskaja 11 on Kirava: white, flat roof behind the attic, on its high white plinth wall
    ('w25326696', dict(wall='#eeeee8', base='#3d3d40', roof='flat', dorm=0)),             # Kirava 49: white over black granite, flat roof
    ('w25431883', dict(wall='#e9e7e0', base='#7b3e31')),                                  # Kirava 9 at Karla Marksa: white, red granite ground floor with the pedimented door
    ('w25327562', dict(wall='#dcb3a2', base='#6a3a31')),                                  # Kirava 43: terracotta bays between cream piers, red granite base
    ('w25326691', dict(wall='#d8d8d2')),                                                  # Chyrvonaarmejskaja 4 on Kirava: light grey rusticated stone, not mid grey
    ('w25387471', dict(rows=1, wall='#d7b883')),                                          # Internacyjanalnaja 20, the Pobeda cinema: one tall floor of windows, sandy ochre
    ('w25387432', dict(wall='#e4e2db', tarch=1)),                                         # Kamsamolskaja 22-24, the Weisbrem house: off-white, round-headed upper windows, not sand
    ('w35995628', dict(wall='#d8b569', base='#7a3a3a')),                                  # Kamsamolskaja 28A: ochre over a burgundy ground floor, not cream
    ('w25434675', dict(base='#a69e86', bt=8.5)),                                          # Independence 19 on Kamsamolskaja: the two lower floors in khaki rusticated stone
    ('w25387402', dict(base='#ddae78')),                                                  # Kamsamolskaja 6 on the pedestrian stretch: warm ochre ground floor under the white upper floors
    ('w568632795', dict(wall='#d9c69c', base='#cbb487')),                                 # Kirava 14: sand beige with the blind arcade on the ground floor, not lemon yellow
    ('w25434700', dict(tarch=1)),                                                         # Kirava 11: round-headed top windows in the red front
    ('w25387595', dict(wall='#ebdcd5')),                                                  # Kirava 13: a pinkish white
    ('w25326688', dict(wall='#ded3b7')),                                                  # Karla Marksa 40 at the square: warm cream stone, not white
    ('w35995645', dict(wall='#d3b9a9')),                                                  # the Kristall corner on pedestrian Kamsamolskaja: rose beige stone, not grey
    ('w759851562', dict(wall='#c6b499')),                                                 # Revalucyjnaja 9: plain light brown, not yellow
    ('w25434676', dict(wall='#e4e0d4')),                                                  # Kamsamolskaja 14: off-white, not grey brown
    ('w35995626', dict(wall='#ddd3c0')),                                                  # Kamsamolskaja 12: light warm stone
    ('w332888504', dict(wall='#e9e2d1', rc='#8b4b3b')),                                   # Kamsamolskaja 18 at Internacyjanalnaja: cream white under a red-brown roof
    ('w35995653', dict(wall='#d9cdb5')),                                                  # Karla Marksa 32: grey beige, not sand yellow
    ('w25431875', dict(wall='#c9b994', base='#6e3a30')),                                  # Karla Marksa 13 at Janki Kupaly: stone beige over a dark red granite ground floor
    # --- Zybitskaja, Freedom Square, Herzena, Kiryly i Mjafodzija, Revalucyjnaja and Kamsamolskaja, 18 December 2026, from 129 new panoramas ---
    ('w25387282', dict(wall='#eeede8', drop='brick', roof='mansard', rc='#728b7d', eave=9.0)),   # Zybitskaja 27/1 and 27/2: white houses under grey-green mansards with balconies, not red brick
    ('w25387282@-917/-15', dict(wall='#a8483a', add='brick', roof='flat', tarch=1, eave=10.4)),  # Zybitskaja 27, the corner block: the red brick one, round-headed upper windows
    ('w347338491', dict(wall='#f2f1ec', rc='#4f8a63', base='#7d4436', bt=0.9)),                                # Zybitskaja 25, St Kiryla Turauski church and its houses: white under green roofs
    ('w25327493', dict(wall='#f0efea', base='#5d6064', bt=3.6)),                     # Kiryly i Mjafodzija 7: white over a dark grey ground floor
    ('w25327488@-801/-16', dict(wall='#b5643f', add='brick', eave=5.2, rows=1, roof='flat', tarch=1, dorm=0)),   # the low red brick house with four arched gates (8B) at the Zybitskaja corner
    ('w25327488@-823/-35', dict(wall='#e9dcbc', base='#d8a99c', bt=0.6)),                     # the cream house behind it on Kiryly i Mjafodzija, pink plinth
    ('w359177651', dict(rc='#8a5246')),                                                 # the little white substation with the folk-pattern mural: brown-red gable
    ('r7657316', dict(wall='#ece2c4', roof='mansard', rc='#7a4f3e')),                  # Zybitskaja 6, the bar row: cream under a brown mansard with dormers, not yellow
    ('w25327498', dict(base='#e0cd93', bt=1.0, rc='#8b8d8c', dorm=0)),                  # Herzena 12 (the clinic): a yellow plinth, a grey gable, no dormers
    ('w336559337', dict(wall='#e6b48a', rc='#6e4235')),                                # Zybitskaja 4: tan brick piers and glass bays under a brown roof, not red
    ('w775589273', dict(wall='#e8dcb6')),                                               # Internacyjanalnaja 31A on Muzychny: pale cream, not yellow
    ('w25327517', dict(wall='#e5d699', rc='#8a4a3a')),                                  # Internacyjanalnaja 33A, the portico house on Muzychny: pale yellow, not lime
    ('w1309124187', dict(eave=3.6, rows=1, wall='#7d5d40', roof='flat', cls='V', add='boards+smooth')),     # the timber cafe pavilion at the foot of Zybitskaja: one low storey, brown boards, not a yellow block
    ('w25327551', dict(wall='#c39e86', rows=4, add='awn:8a2a2e')),                                     # Janki Kupaly 25 (the Zhuravinka hotel): pinkish tan stone, four floors with the glazed top one
    ('w25327534', dict(wall='#e7dec6')),                                                # Internacyjanalnaja 33 (the Legend bar corner): cream, not pink
    ('w78411542', dict(wall='#e8e0c6', rc='#b0553f')),                                  # Internacyjanalnaja 33V: cream under a red tiled roof
    ('w574852129', dict(eave=3.4, rows=1, wall='#e6e4dc', roof='flat', cls='V')),      # the little white booth by the Zhuravinka parking: one low storey, not a yellow tower
    ('w347338490', dict(wall='#8c3d2d', add='brick')),                                  # Muzychny 2, at the Herzena corner: dark red brick, not salmon plaster
    ('w25327528@-762/-153', dict(base='#6f675c', bt=1.3)),                              # Muzychny 1/2, the white wing: a plinth of grey rubble stone
    ('w25327509', dict(wall='#efe0d9')),                                                # Muzychny 3: white with the faintest pink, under its green mansard
    ('w25327505@-789/-95', dict(win=1, cls='R', rows=1, dorm=1, wall='#ecd3ad')),        # Herzena 8E along the street: arched windows in pink panels on pale yellow, dark red metal roof with dormers
    ('w25327505@-785/-70', dict(win=1, cls='S', rows=1, dorm=0, wall='#c7a275', add='brick', drop='smooth+pilasters', rc='#7a3b30')),   # its northern part: bare buff brick with red brick window arches
    ('w25327495', dict(base='#6f675c', bt=1.0)),                                        # Herzena 8: white over a plinth of grey rubble stone
    ('w25327503', dict(eave=8.0, rows=2, add='boards+smooth')),                         # Herzena 6, the Rapaport house: two storeys of dark timber boarding with white carved frames
    ('w53037722@-1159.5/-251', dict(wall='#e8dfc8', cls='R', rows=2)),                   # Nemiga 3, the long back wall on the lane: cream, with round-headed windows under the white roof truss
    ('w25387271', dict(wall='#69615b', base='#a89490', bt=3.4)),                         # Nemiga 3A: dark grey-brown frame of open galleries over a pinkish ground floor, not cream
    ('w486927912', dict(wall='#eadfb2', base='#d8a27f', bt=3.4, cls='S')),             # the house over the gateway behind Freedom Square 15: pale yellow with white pilasters, peach below
    ('w25387289', dict(wall='#ead9a0', rc='#9a3a32', cls='V', roof='hip')),            # Revalucyjnaja 6V: pale yellow under a hipped red tiled roof (its outline is too broken for one gable)
    ('w25387324', dict(wall='#d9c6a8', base='#6e5650', bt=7.0, cls='K')),             # Freedom Square 17, the office block: beige stone with ribbon windows over red-brown granite, not white
    ('w754479924', dict(wall='#d9c6a8', base='#6e5650', bt=7.0, cls='K')),            # its lower wing: the same stone, not orange
    ('w482601237', dict(wall='#e2c27f', cls='S', add='pilasters')),                    # Revalucyjnaja 3: ochre yellow with white pilasters and a columned porch, not grey white
    ('w482601234', dict(wall='#9b4634', add='brick', drop='smooth', cls='S', shop=2, gh=4.4, eave=16.0, rows=4)),         # Freedom Square 11, beside the cathedral: red brick, not ochre plaster
    ('w478294136', dict(base='#8b3a30', bt=1.4)),                                       # Internacyjanalnaja 24A: a dark red plinth under the buff brick
    ('w25434542', dict(wall='#a65a36', base='#5a4b44')),                                # Lenina 2: deeper terracotta over an arcade of dark grey-brown stone, not red
    ('w25327595', dict(shop=1, base='#d9cdb2', bt=4.5, add='awnings+awn:7d2a2e')),       # the Europe hotel: a slightly darker cream ground floor of tall square windows under dark red awnings, not dark arches
    ('w25327578', dict(wall='#d6c9b2', bt=7.0)),                                        # Internacyjanalnaja 32: beige stone over two storeys of dark granite
    ('w25432661', dict(wall='#e2c29a', base='#c9a58c')),                               # Lenina 3: pale ochre with terracotta friezes (sunlit 2026 panorama), the arcade storey pinkish stone, not orange
    ('w25434624', dict(shop=2, gh=4.2, add='balconies')),                               # Freedom Square 5 on Lenina: round-arched windows on the ground floor, little balconies above
    ('w25387466', dict(eave=15.0, rows=3, cls='S', wall='#eadcbf')),                   # Freedom Square 7, the old Jesuit college: three tall storeys of pale cream, not a five-storey block
    ('w25387224', dict(rc='#8d3b30')),                                                  # Freedom Square 2: a dark red roof over the white house
    ('w25387321', dict(eave=12.5, rows=3, add='balconies+awnings+awn:a3262a+drum@-935/-229.5:3.2:4:cupola')),   # Freedom Square 4: three white storeys with balconies and red cafe awnings, a domed turret at its east end
    ('w25387248', dict(base='#2f2f30', bt=0.9)),                                        # Kiryly i Mjafodzija 5: white over a black plinth
    ('w53037751@-1322/-446', dict(wall='#ecd5b9', base='#a0584c', bt=3.6)),                    # Nemiga 5 on Haradski Val: pastel peach and cream above a deep red arcade storey
    ('w53037751@-1344/-470', dict(wall='#ecd5b9', base='#a0584c', bt=3.6)),
    ('w53037751@-1337/-483', dict(wall='#ecd5b9', base='#a0584c', bt=3.6)),
    ('w25434629', dict(rc='#4a3830')),                                                  # Revalucyjnaja 17 on Haradski Val: a dark brown mansard
    ('w613397229', dict(roof='flat')),                                                  # Kamsamolskaja 11: a stucco parapet to the street, no gable end
    ('w35995626', dict(wall='#d3bfb1')),                                                # Kamsamolskaja 12: pinkish beige stucco
    ('w35995645', dict(wall='#e3d7c2', base='#c49a8a', bt=7.0)),                        # the Kristall corner on pedestrian Kamsamolskaja: cream rusticated stone above, two rose storeys below
    ('w25387398', dict(wall='#dccaa9')),                                                # Kamsamolskaja 7: light tan with white trims, not white
    ('w25434101', dict(eave=10.0, rows=3, cls='S', wall='#a7a2a8', add='blank@-1296.3/-157.5+smooth')),                   # Rakauskaja 12: a tall grey-mauve house with a blind gable to the corner, not a low pink one
    ('w25387279', dict(eave=16.0, rows=5, gh=4.0, shop=1, wall='#dcdcd6', base='#4a4744', bt=4.0, add='balconies')),   # Freedom Square 8: light grey with pilaster strips, four storeys over dark glazed cafes
    ('w25327547', dict(wall='#e0cc98')),                                                # Kiryly i Mjafodzija 6: pale straw yellow
    ('w274148485', dict(wall='#f1efe9', rc='#b9553f', cls='S', eave=6.5, gh=4.0, shop=2, rows=2)),   # the white gate house of the Basilian yard: round-arched passages under a red roof, not a beige box
    ('w25327539@-767/-224', dict(roof='gable', rc='#b0503a')),                         # Engelsa 1, the south wing of the monastery: red tiles like the rest
    # --- Karla Marksa again, house by house from 64 new panoramas taken every 30 m, 19 December 2026 ---
    ('w25327619', dict(wall='#d9c890')),                                                # Engelsa 7 on the Karla Marksa corner: muted olive yellow with white trims, not lemon
    ('w401636935', dict(wall='#c6b9a1', shop=2, gh=5.0, drop='awnings')),              # Karla Marksa 36, the Writers' House: warm grey stone, tall round-arched shop windows with carved lunettes, no awnings
    ('w552517231', dict(wall='#c3b69d')),                                               # Karla Marksa 39: warm grey-beige stone
    ('w25432635', dict(wall='#dddcd5', cls='S', shop=0)),                               # Karla Marksa 34: grey-white stucco, plain windows on the ground floor (no shopfronts) and white surrounds, not orange hoods
    ('w25327587', dict(wall='#bdb19a', drop='rustic', add='smooth')),                   # Karla Marksa 37, the British embassy: warm grey stucco, plain ground floor
    ('w25432618', dict(wall='#d9c9a3', add='rustic')),                                   # Karla Marksa 35 at the Lenina corner: cream stucco (tan in the shade of Karla Marksa), rusticated
    ('w35995652', dict(cls='S')),                                                       # Karla Marksa 30, the Sventsitski house: white surrounds, not orange hoods
    ('w25432653', dict(base='#b06a4c', bt=8.5)),                                        # Karla Marksa 33: the terracotta shop front covers the two lower storeys
    ('w35995666', dict(wall='#e2dccb', shop=0)),                                        # Karla Marksa 26: grey white with balconies and plain ground-floor windows, not yellow shopfronts
    ('w25327593', dict(shop=2, gh=4.6)),                                                # Karla Marksa 24: round-arched windows in the rusticated ground floor
    ('w25327628', dict(eave=20.5, rows=5, wall='#b3a78f')),                             # Karla Marksa 31, the university faculties: five storeys of grey-beige stone over a rusticated ground floor
    ('w25432638', dict(cls='S', wall='#e6e3da')),                                       # Karla Marksa 20: light grey-white with white surrounds (round-headed windows on the first floor), not orange hoods
    ('w25327616', dict(cls='S', tarch=1)),                                              # Karla Marksa 29: round-headed upper windows over a rusticated ground floor, white surrounds
    ('w35995665', dict(wall='#e6daa9', add='rustic')),                                  # Karla Marksa 18: pale buff yellow with white trims over a rusticated ground floor
    ('w25432639', dict(nobase=1, eave=21.0, rows=6, wall='#ebe3d0')),                  # Karla Marksa 25: six storeys of cream-white with balconies, the ground floor the same colour (2026), not four over pink
    ('w25432677', dict(cls='S', add='pilasters+awn:e9e3d2', wall='#ede3cf')),                          # Karla Marksa 16: pale apricot with white pilasters and cream cafe awnings, not orange hoods and green awnings
    ('w35995650', dict(wall='#5f574c', base='#46403a', bt=1.2, add='rustic')),          # Karla Marksa 14 with the round corner: grey-khaki stone, rusticated below, a low dark granite plinth (not a dark brown storey)
    ('w25434692', dict(cls='S', wall='#d4c393', add='balconies')),                      # Karla Marksa 21: buff yellow with white balustraded balconies and white surrounds, not orange hoods
    ('w25387528', dict(cls='S', tarch=1)),                                              # Karla Marksa 12: white stucco, round-headed windows above the rusticated ground floor, white surrounds
    ('w25387592', dict(wall='#f0f0ed', cls='S', add='checker+smooth')),                 # Karla Marksa 10, the Palace of Chess and Draughts: white with a black and white chequerboard above the ground floor, not a yellow block
    ('w25434704', dict(cls='S', shop=0, wall='#e5d8ad')),                               # Karla Marksa 19, the Munvez house: cream yellow, plain ground floor windows, white surrounds
    ('w25434741', dict(wall='#dbc98f')),                                                # Karla Marksa 8: buff yellow, a little deeper than drawn
    ('w25434740', dict(cls='S', shop=0)),                                               # Karla Marksa 17, the old philharmonic: salmon pink with white surrounds and plain ground floor windows
    ('w586354951', dict(cls='S', wall='#e8dfc0')),                                      # Karla Marksa 9: pale cream with white surrounds, not orange hoods
    ('w25434707', dict(cls='S', wall='#ebe3c8')),                                       # Karla Marksa 7: cream with white surrounds, not orange hoods
    ('w25434694', dict(wall='#e8e2d2', shop=2, gh=4.6)),                                # Karla Marksa 6: off-white stucco, round-arched recesses along the ground floor, not pinkish shopfronts
    ('w35996172', dict(cls='S', wall='#723a2a')),                                       # Karla Marksa 5, the red house: darker red-brown brick, brick reveals, not orange hoods
    ('w25387563', dict(cls='S', wall='#d4b384', base='#5a3c36')),                       # Karla Marksa 3: ochre tan over a dark red granite ground floor
    ('w25387604', dict(base='#d8c2a6')),                                                # Karla Marksa 2 (Sviardlova 7): a peach-tan rusticated ground floor under the white
    ('w25387542', dict(drop='pilasters')),                                              # Karla Marksa 1: its pilasters are the same yellow as the wall, not white stripes
    # --- storey check over 211 older panoramas, 19 December 2026 ---
    ('w25327686', dict(wall='#dcc0a6', shop=0, nobase=1)),                              # Lenina 28, the Supreme Court: pinkish beige, four storeys over plain ground floor windows, no shopfronts
    ('w25387432', dict(cls='S')),                                                       # Kamsamolskaja 22-24, the Weisbrem house: two storeys with white surrounds, not orange hoods
    ('w25327528@-762/-153', dict(roof='hip')),                                      # Muzychny 1/2, the white wing: its terracotta tiles on a hipped roof, not a flat top
    ('w347338491@-908/-47', dict(roof='hip')),                                     # the low house of the Zybitskaja 25 church yard: a green hipped roof like its neighbours
    # --- Nemiga street, Maxima Bahdanovicha and Ramanauskaja Slabada, 19 December 2026, from 26 new panoramas ---
    ('w25387229', dict(wall='#e2c6b0', cls='S', add='smooth')),                         # Trajeckaja embankment 2, the corner of the Trinity row: pinkish beige under red tiles, not orange-yellow blocks
    ('w25327489', dict(wall='#ead8a8')),                                                # Maxima Bahdanovicha 3: pale yellow with its gable to the street
    ('w25327500', dict(wall='#e3cf9c', base='#d6a59c', bt=1.0)),                        # Maxima Bahdanovicha 9: pale yellow over a pink plinth, not white
    ('w25327497', dict(wall='#d0c3ab')),                                                # Maxima Bahdanovicha 11: grey beige
    ('w960722749', dict(wall='#cfc3ad')),                                               # the long canopy over the Nemiga gallery: beige concrete
]

def street_edges(D, r):
    """Indices of the outline's edges that face a street: a point 5 m out from the edge's middle lies on a road or pavement."""
    from shapely.geometry import Polygon, Point
    from shapely.strtree import STRtree
    if not hasattr(street_edges, 'tree'):
        polys = []
        for k in ('road_major', 'road_minor', 'road_service', 'sidewalk'):
            for q in D['flat'].get(k, []):
                v = q[0]
                if len(v) >= 6:
                    pg = Polygon([(v[i], v[i + 1]) for i in range(0, len(v), 2)]).buffer(0)
                    if not pg.is_empty: polys.append(pg)
        street_edges.polys = polys; street_edges.tree = STRtree(polys)
    v = r[0][0]; pts = [(v[i], v[i + 1]) for i in range(0, len(v), 2)]; poly = Polygon(pts).buffer(0); out = []
    for i in range(len(pts)):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % len(pts)]; L = math.hypot(bx - ax, by - ay)
        if L < 4: continue
        mx, my, nx, ny = (ax + bx)/2, (ay + by)/2, (by - ay)/L, -(bx - ax)/L
        if poly.contains(Point(mx + nx*1.5, my + ny*1.5)): nx, ny = -nx, -ny
        p = Point(mx + nx*5, my + ny*5)
        if any(street_edges.polys[j].contains(p) for j in street_edges.tree.query(p)): out.append(i)
    return out

# the lawns in front of the Presidential Administration at the Engelsa corner and the chess courtyard of Karla Marksa 10 are full of
# big trees in the street photos (19 December 2026), and a tall one stands in the gap beside Karla Marksa 18; OpenStreetMap has only a few
KM_TREES = [(-758.5, -884.0), (-940.0, -1048.0), (-960.0, -1050.0), (-408.6, -669.2), (-419.5, -658.7), (-410.8, -657.7), (-430.1, -649.1), (-420.9, -648.6), (-409.3, -648.9), (-427.4, -639.2), (-417.0, -638.6), (-409.6, -639.9), (-399.0, -641.0), (-419.0, -628.9), (-408.7, -629.0), (-400.8, -630.4), (-409.5, -619.2), (-389.1, -616.0), (-390.3, -608.1), (-380.2, -608.3), (-468.6, -709.2), (-459.7, -710.8), (-475.4, -699.4), (-952, -1027), (-957, -1042)]
LENINA_AREA = [[-580.7, -966.5], [-120.7, -1386.5], [0.7, -1253.5], [-459.3, -833.5]]   # Lenina south of the avenue to Kirava, drawn in full (was haze)
KIRAVA_AREA = [[-585.5, -849.4], [-35.5, -429.4], [55.5, -548.6], [-494.5, -968.6]]   # Kirava from Lenina to the avenue, drawn in full (was haze)

def windows(D):
    D['meta']['focus'] = [f for f in D['meta']['focus'] if f != [[-480.8, -1056.3], [-120.8, -1386.3], [0.8, -1253.7], [-359.2, -923.7]]]   # a first, shorter outline
    if LENINA_AREA not in D['meta']['focus']: D['meta']['focus'].append(LENINA_AREA)
    if KIRAVA_AREA not in D['meta']['focus']: D['meta']['focus'].append(KIRAVA_AREA)
    sys.path.insert(0, HERE); from asmolovka import gable
    from shapely.geometry import Polygon
    for key, w in WIN:
        if '@' in key:
            way, xy = key.split('@'); x, y = map(float, xy.split('/')); rs = [part(D, way, x, y)]
        else: rs = parts(D, key)
        for r in rs:
            if r is None: continue
            if 'eave' in w: r[1] = w['eave']
            if 'wall' in w: r[5] = w['wall']; r[21] = 1
            if 'rc' in w and (r[6] != 'gold' or w.get('gold')): r[6] = w['rc']     # gilded domes keep their gold unless the entry says otherwise
            if w.get('nobase'): r[13] = 0; r[24] = 0
            if 'base' in w: r[13] = w['base']; r[24] = r[24] or (w.get('gh') or r[17] or 4.0)
            if 'bt' in w: r[24] = w['bt']                                    # top of the base band, metres
            if w.get('roof') == 'flat': r[7] = -1
            if w.get('roof') == 'mansard' and ('mans' not in (r[11] or '') or r[7] < 0):  # a mansard with its steep lower slope, as the photos show
                m = mansard(r[0][0], h=3.2, d=1.4)                          # (again when an earlier step flattened the house: the same roof is found and reused)
                if m:
                    if m in D['roofs']: r[7] = D['roofs'].index(m)
                    else: D['roofs'].append(m); r[7] = len(D['roofs']) - 1
                    if 'mans' not in (r[11] or ''): r[11] = ','.join([t for t in (r[11] or '').split(',') if t] + ['mans'])
            if w.get('roof') == 'hip' and 'hip' not in (r[11] or '').split(','):    # a hipped roof all round, for outlines too ragged for one gable
                m = hipped(r[0][0], pitch=w.get('pitch', 35))
                if m:
                    if m in D['roofs']: r[7] = D['roofs'].index(m)
                    else: D['roofs'].append(m); r[7] = len(D['roofs']) - 1
                    r[11] = ','.join([t for t in (r[11] or '').split(',') if t] + ['hip'])
            if w.get('roof') == 'gable' and 'wgab' not in (r[11] or ''):    # a pitched roof where OpenStreetMap gives the house a flat top
                v = r[0][0]; mr = Polygon([(v[i], v[i + 1]) for i in range(0, len(v), 2)]).minimum_rotated_rectangle
                D['roofs'].append(gable([round(q, 2) for p in list(mr.exterior.coords)[:4] for q in p])); r[7] = len(D['roofs']) - 1
                r[11] = ','.join([t for t in (r[11] or '').split(',') if t] + ['wgab'])
            if 'gh' in w: r[17] = w['gh']
            if 'cls' in w: r[10] = w['cls']
            if 'bay' in w: r[18] = w['bay']
            if 'shop' in w: r[19] = w['shop']
            if w.get('shop') and not r[12]: r[12] = street_edges(D, r)        # shop windows go on the walls to the street
            if 'tarch' in w: r[20] = w['tarch']
            if 'win' in w: r[9] = w['win']
            if 'rows' in w:
                g = r[17] or 0; k = w['rows'] - (1 if g else 0)
                r[8] = round((r[1] - max(r[2], 0) - g - (.6 if r[7] < 0 else .3))/max(k, 1), 2)
            if r[24] >= 2 and r[13]: r[24] = (r[17] or 4.0) + (r[8] if r[24] > (r[17] or 4.0) + .5 else 0)   # a base band keeps to whole storeys; a plinth under 2 m stays as it is
            f = [t for t in (r[11] or '').split(',') if t]
            if w.get('dorm') == 0 and 'nodormers' not in f: f.append('nodormers')
            if w.get('dorm') == 1: f = [t for t in f if t != 'nodormers']
            for t in (w.get('add') or '').split('+'):
                if t and t not in f: f.append(t)
            for t in (w.get('drop') or '').split('+'):
                f = [q for q in f if q.split(':')[0].split('@')[0] != t]
            r[11] = ','.join(f)
    for r in D['b']:                                                                          # the five houses of Nemiga 3: tall framed windows, closer set
        if 'nem3sec' in (r[11] or ''): r[10] = 'S'; r[18] = 2.9
    for r in D['b']:                                                                          # shop floors set by the street pass need walls to the street too
        if r[21] and r[19] and not r[12] and D['bp'][r[3]].get('id') in SPEC: r[12] = street_edges(D, r)

def main():
    D = json.load(open(F, encoding='utf-8'))
    if AREA not in D['meta']['focus']: D['meta']['focus'].append(AREA)
    # roofs OpenStreetMap gives no colour for: read off the satellite picture (nemiga_roofs.json, keyed by way and part; classes checked by eye)
    RF = json.load(open(os.path.join(HERE, 'nemiga_roofs.json'))); seen = {}; nr = 0
    for r in D['b']:
        i = D['bp'][r[3]].get('id') or f"p{r[3]}"; k = f"{i}#{seen.get(i, 0)}"; seen[i] = seen.get(i, 0) + 1
        if k in RF and (not r[6] or r[6] in ROOF.values()): r[6] = ROOF[RF[k]]; nr += 1
    # the street-by-street pass: one line per building in nemiga_walls.tsv (way, wall, base, extras, what the panorama showed)
    for ln in open(os.path.join(HERE, 'nemiga_walls.tsv'), encoding='utf-8'):
        c = ln.rstrip('\n').split('\t')
        if len(c) < 5 or not c[0]: continue
        sp = dict(wall=c[1], src='pano')
        if c[2]: sp['base'] = c[2]
        add = []
        for t in c[3].split(';'):
            if not t: continue
            if t.startswith('roof='): sp['roof'] = ROOF.get(t[5:], t[5:])
            elif t.startswith('shop='): sp['shop'] = int(t[5:])
            elif t.startswith('tarch='): sp['tarch'] = int(t[6:])
            elif t == 'base2=1': sp['base2'] = 1
            elif t.startswith('floors='): sp['floors'] = int(t[7:])
            elif t == 'win=1': sp['win'] = 1; sp['cls'] = 'M'
            elif t == 'nowin=1': sp['win'] = 0; sp['low'] = 1
            elif t.startswith('cls='): sp['cls'] = t[4:]          # window kind: S classical, H with hoods, M modern, K wide, C glass wall, V village, R arched
            elif t.startswith('fl='): sp['fl'] = float(t[3:])     # storey height, so the rows of windows come out as counted
            elif t.startswith('gh='): sp['gh'] = float(t[3:])     # ground-floor height
            elif t.startswith('bay='): sp['bay'] = float(t[4:])   # window spacing along the wall, so the columns come out as counted
            elif t.startswith('rows='): sp['rows'] = int(t[5:])  # rows of windows counted on the photo, ground floor included
            elif t.startswith('drop='): sp['drop'] = t[5:].replace('+', ',')
            else: add.append(t)
        if add: sp['add'] = ','.join(add)
        SPEC[c[0]] = sp
    n = 0
    for r in D['b']:
        bp = D['bp'][r[3]]; sp = SPEC.get(bp.get('id'))
        if not sp or 'nem3sec' in (r[11] or ''): continue
        if sp.get('wall'): r[5] = sp['wall']; r[21] = 1
        if sp.get('roof'): r[6] = sp['roof']
        if sp.get('fl'): r[8] = sp['fl']
        if sp.get('gh'): r[17] = sp['gh']
        if sp.get('bay'): r[18] = sp['bay']
        if sp.get('floors'): r[1] = round((r[17] or 3.6) + (sp['floors'] - 1)*(r[8] or 3.4) + .4, 1)
        if sp.get('rows'):
            g = r[17] or 0; k = sp['rows'] - (1 if g else 0)
            r[8] = round((r[1] - g - (.6 if r[7] < 0 else .3))/max(k, 1), 2)
        if sp.get('base'): r[13] = sp['base']; r[24] = (r[17] or 4.0) + ((r[8] or 3.2) if sp.get('base2') else 0)
        if 'tarch' in sp: r[20] = sp['tarch']
        if 'shop' in sp: r[19] = sp['shop']
        if 'win' in sp: r[9] = sp['win']
        if 'cls' in sp: r[10] = sp['cls']
        if sp.get('low'): r[1] = min(r[1], 4.2); r[11] = ''
        feats = [f for f in (r[11] or '').split(',') if f]
        brick = (sp.get('wall') or '').lower() in BRICK
        for t in (['brick'] if brick else ['smooth']):
            if t not in feats: feats.append(t)
        for t in (sp.get('add') or '').split(','):
            if t and t not in feats: feats.append(t)
        for t in (sp.get('drop') or '').split(','):
            feats = [f for f in feats if f.split(':')[0].split('@')[0] != t]
        r[11] = ','.join(feats); n += 1
    # the Town Hall: OpenStreetMap has it as five loose parts with wrong heights (a 3.6 m shed, a 1.4 m wide 32 m pole), drawn as a glass hall.
    # Rebuilt from panoramas of 2019 and 2026 taken from four sides: a white two-storey block under a low grey-green hipped roof,
    # a middle projection to the square, porches of four round columns with balustrade balconies on the square side and both ends,
    # a square white tower of two tiers over the middle with a clock, a dark bell cap and a needle. Heights are read off the photos.
    for r in D['b']:
        if D['bp'][r[3]].get('id') != 'w25387231': continue
        v = r[0][0]; m = len(v)//2; xs, ys = v[0::2], v[1::2]
        A = abs(sum(xs[i]*ys[(i + 1) % m] - xs[(i + 1) % m]*ys[i] for i in range(m)))/2
        r[10] = 'S'; r[5] = '#f4f2ea'; r[21] = 1; r[11] = 'nodormers,nochim'; r[13] = 0; r[24] = 0
        if A < 3:    r[1] = 19.0; r[9] = 0                                                      # OpenStreetMap's pole: hidden inside the tower
        elif A < 80:                                                                          # the tower: OpenStreetMap's 8 m square is too stout; the photos give about 6 m
            r[1] = 21.0; r[8] = 4.6; r[17] = 11.8; r[6] = '#3f4446'; r[7] = -1; r[11] = 'nodormers,nochim,bellcap:5'; r[20] = 1
            if A > 45:
                cx, cy = sum(xs)/m, sum(ys)/m; k = 6.0/math.sqrt(A)
                r[0] = [[round(q, 2) for i in range(m) for q in (cx + (xs[i] - cx)*k, cy + (ys[i] - cy)*k)]]
        elif r[1] <= 3.7 or r[1] == 1.0: r[1] = 1.0; r[9] = 0; r[5] = '#cfcac0'; r[6] = '#cfcac0'  # the terrace on the south side
        else:
            r[1] = 9.6; r[8] = 4.3; r[17] = 4.9; r[6] = '#8f9a8c'
            r[19] = 2; r[12] = list(range(m))                                                     # round-headed windows all round the ground floor
            if m == 4: D['roofs'][r[7]] = low_hip(v) if r[7] >= 0 else D['roofs'][r[7]]          # a low hipped roof in place of OpenStreetMap's steep gables
            if 120 < A < 200: r[11] = 'nodormers,nochim,colporch@-900/-267.5:11:9.3:4'
            else: r[11] = 'nodormers,nochim,colporch@-876.5/-270.5:9.5:9.3:4,colporch@-911.5/-287:9.5:9.3:4'
    # the Europe hotel: the corner of Lenina and Internacyjanalnaja is rounded (a stack of round balconies, a curved gable on top), not a
    # sharp edge; the walls, the shop-window edges and the mansard follow the new outline (panoramas of 2026 from both streets)
    for r in parts(D, 'w25327595'):
        v = r[0][0]; P = [(v[i], v[i + 1]) for i in range(0, len(v), 2)]; n = len(P)
        k = next((i for i, p in enumerate(P) if abs(p[0] + 855.6) < .25 and abs(p[1] + 377.1) < .25), None)
        if k is None: continue
        C, A, Bn = P[k], P[k - 1], P[(k + 1) % n]; R = 4.0
        d1 = ((C[0] - A[0])/math.dist(A, C), (C[1] - A[1])/math.dist(A, C)); d2 = ((Bn[0] - C[0])/math.dist(C, Bn), (Bn[1] - C[1])/math.dist(C, Bn))
        th = math.acos(max(-1, min(1, d1[0]*d2[0] + d1[1]*d2[1]))); tl = R*math.tan(th/2)
        P1 = (C[0] - d1[0]*tl, C[1] - d1[1]*tl); P2 = (C[0] + d2[0]*tl, C[1] + d2[1]*tl)
        cr = 1 if d1[0]*d2[1] - d1[1]*d2[0] < 0 else -1                                   # clockwise ring: the centre lies to the right of d1
        cen = (P1[0] + cr*d1[1]*R, P1[1] - cr*d1[0]*R)
        a0 = math.atan2(P1[1] - cen[1], P1[0] - cen[0]); a1 = math.atan2(P2[1] - cen[1], P2[0] - cen[0])
        while a1 - a0 > math.pi: a1 -= 2*math.pi
        while a0 - a1 > math.pi: a1 += 2*math.pi
        arc = [(cen[0] + R*math.cos(a0 + (a1 - a0)*j/6), cen[1] + R*math.sin(a0 + (a1 - a0)*j/6)) for j in range(7)]
        P = P[:k] + arc + P[k + 1:]
        r[0] = [[round(q, 2) for p in P for q in p]] + r[0][1:]
        sh = lambda e: e if e < k else e + 6
        r[12] = sorted(set([sh(e) for e in r[12]] + ([k + j for j in range(6)] if k in r[12] or k - 1 in r[12] else [])))
        if isinstance(r[15], int) and r[15] >= 0: r[15] = sh(r[15])
        m = mansard(r[0][0], h=3.2, d=1.4)
        if m: D['roofs'].append(m); r[7] = len(D['roofs']) - 1
    nemiga3(D)
    streetfix(D)
    windows(D)
    for r in D['b']:                                                                          # Freedom Square 10: cream like the rest of the row, not pink (panorama of 2019)
        if D['bp'][r[3]].get('id') == 'w25387237' and r[1] > 2: r[5] = '#e8e0c8'; r[21] = 1
    for r in D['b']:                                                                          # Freedom Square 2: two floors, not one
        if D['bp'][r[3]].get('id') == 'w25387224' and r[1] <= 3.7: r[1] = 8.0; r[8] = 3.6; r[17] = 4.0
    # trees the satellite picture shows and OpenStreetMap lacks (nemiga_trees.json, made with satellite.py trees)
    T = [tuple(p) for p in json.load(open(os.path.join(HERE, 'nemiga_trees.json')))] + KM_TREES; S = set(T)
    D['trees'] = [t for t in D['trees'] if (t[0], t[1]) not in S]
    rnd = random.Random(1067)
    for x, y in T: D['trees'].append([x, y, 0, 2 if rnd.random() < .06 else 0, 0])
    open(F, 'w', encoding='utf-8').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))
    print('buildings', n, 'roofs', nr, 'trees', len(T))

if __name__ == '__main__': main()
