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
            r[5] = wall; r[13] = 0; r[24] = 0; r[6] = RED; r[21] = 1; r[19] = 1; r[10] = 'M'; r[12] = [0]; r[15] = 0; r[16] = round(math.dist(a, b), 1)
            D['roofs'].append(gable(ring)); r[7] = len(D['roofs']) - 1
            mx, my = (a[0] + b[0])/2, (a[1] + b[1])/2
            r[11] = 'nem3sec' + (',fronton@%.1f/%.1f:7:w' % (mx, my) if extra == 'F' else '')
            B.append(r)
        for i in (1, 2, 3): P[i] = (round(P[i][0] + n[0]*(dep + .3), 1), round(P[i][1] + n[1]*(dep + .3), 1))
        main[0][0] = [q for p in P for q in p]
    main[1] = 9.0; main[6] = LIGHT; main[19] = 0; main[12] = []; main[5] = '#cfcabb'; main[21] = 1; main[11] = 'nodormers,nochim'
    for r, wall in zip([r for r in B if 'nem3sec' in (r[11] or '')], ['#efe8d6', '#f6f6f4', '#efe8d6', '#efe2a8', '#f6f6f4']):
        r[5] = wall; r[21] = 1                                                                # the houses keep their own colours when the script runs again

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
            else: add.append(t)
        if add: sp['add'] = ','.join(add)
        SPEC[c[0]] = sp
    n = 0
    for r in D['b']:
        bp = D['bp'][r[3]]; sp = SPEC.get(bp.get('id'))
        if not sp or 'nem3sec' in (r[11] or ''): continue
        if sp.get('wall'): r[5] = sp['wall']; r[21] = 1
        if sp.get('roof'): r[6] = sp['roof']
        if sp.get('floors'): r[1] = round((r[17] or 3.6) + (sp['floors'] - 1)*(r[8] or 3.4) + .4, 1)
        if sp.get('base'): r[13] = sp['base']; r[24] = (r[17] or 4.0) + ((r[8] or 3.2) if sp.get('base2') else 0)
        if 'tarch' in sp: r[20] = sp['tarch']
        if 'shop' in sp: r[19] = sp['shop']
        if 'win' in sp: r[9] = sp['win']
        if 'cls' in sp: r[10] = sp['cls']
        if sp.get('low'): r[1] = min(r[1], 4.2); r[11] = ''
        feats = [f for f in (r[11] or '').split(',') if f]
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
        elif A < 80: r[1] = 21.0; r[8] = 4.6; r[17] = 11.8; r[6] = '#3f4446'; r[7] = -1; r[11] = 'nodormers,nochim,bellcap:5'; r[20] = 1
        elif r[1] <= 3.7 or r[1] == 1.0: r[1] = 1.0; r[9] = 0; r[5] = '#cfcac0'; r[6] = '#cfcac0'  # the terrace on the south side
        else:
            r[1] = 9.6; r[8] = 4.3; r[17] = 4.9; r[6] = '#8f9a8c'
            if m == 4: D['roofs'][r[7]] = low_hip(v) if r[7] >= 0 else D['roofs'][r[7]]          # a low hipped roof in place of OpenStreetMap's steep gables
            if 120 < A < 200: r[11] = 'nodormers,nochim,colporch@-900/-267.5:11:9.3:4'
            else: r[11] = 'nodormers,nochim,colporch@-876.5/-270.5:9.5:9.3:4,colporch@-911.5/-287:9.5:9.3:4'
    nemiga3(D)
    for r in D['b']:                                                                          # Freedom Square 10: cream like the rest of the row, not pink (panorama of 2019)
        if D['bp'][r[3]].get('id') == 'w25387237' and r[1] > 2: r[5] = '#e8e0c8'; r[21] = 1
    for r in D['b']:                                                                          # Freedom Square 2: two floors, not one
        if D['bp'][r[3]].get('id') == 'w25387224' and r[1] <= 3.7: r[1] = 8.0; r[8] = 3.6; r[17] = 4.0
    # trees the satellite picture shows and OpenStreetMap lacks (nemiga_trees.json, made with satellite.py trees)
    T = [tuple(p) for p in json.load(open(os.path.join(HERE, 'nemiga_trees.json')))]; S = set(T)
    D['trees'] = [t for t in D['trees'] if (t[0], t[1]) not in S]
    rnd = random.Random(1067)
    for x, y in T: D['trees'].append([x, y, 0, 2 if rnd.random() < .06 else 0, 0])
    open(F, 'w', encoding='utf-8').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))
    print('buildings', n, 'roofs', nr, 'trees', len(T))

if __name__ == '__main__': main()
