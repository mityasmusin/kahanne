"""Kamarouka, Yakub Kolas Square and Zalataja Horka (23 December 2026): the strip of the avenue from Victory Square to Yakub Kolas
Square, Very Kharuzhaj Street from the square to the market, and the market itself with the streets round it.
Run from the repository root: python3 tools/districts/kamarouka.py. Safe to run again. Method: README.md in this folder.

What rests on what:
  * The three things built by hand (the market hall, Saint Roch's church, the Kolas monument, the market's sculptures) are drawn in
    landmarks3.js and kolas.js; every measure and colour there is listed with its source in kamarouka_facts.json, and
    tools/districts/check_facts.py fails if the code holds a number or colour that the list does not account for.
  * The market stood half outside the old data (cut along N = 750 on the avenue's grid). kamarouka_osm.txt holds what OpenStreetMap
    has beyond that line: 13 buildings and the streets. Their walls are NOT yet checked against panoramas (src 'osm'): they keep the
    map's default look until the nightly review reaches them.
  * The houses of the two new strips were already in the data as grey massing; they now get the map's automatic detail from their
    OpenStreetMap tags and are NOT yet reviewed one by one either.

Second pass, 29 December 2026 (the three areas still looked like a sketch): SPEC below gives every house of the market quarter and
of Very Kharuzhaj Street, and the two tower houses on Yakub Kolas Square, the walls, roofs and features that the Yandex panoramas
of 2026 and the satellite picture show ('pano' = seen from the street, 'sat' = only the roof seen from above, walls kept plain).
The covered rows of the market get their barrel vaults (details.js, 'vaults'); a fourth area takes in the rest of the rows and the
car park behind them; the ground beyond the old edge gets pavement round the houses, the service lane and the yard of Kujbysheva 69,
the paved forecourt of the round tower, and a lawn under the trees between the hall and Kujbysheva Street; the trees of all four
areas are read off the satellite picture (kamarouka_trees.json) and the street rows the panoramas show are planted along the kerbs."""
import json, math, os, random, re, sys
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); F = os.path.join(ROOT, 'minsk.json'); HERE = os.path.dirname(__file__)
U = (0.74338, 0.66887); N = (-0.66887, 0.74338)                 # the avenue's own grid: U along it to the north-east, N square to it to the north-west
P = lambda u, n: [round(u*U[0] + n*N[0], 1), round(u*U[1] + n*N[1], 1)]
UN = lambda x, y: (x*U[0] + y*U[1], x*N[0] + y*N[1])
quad = lambda u0, u1, n0, n1: [P(u0, n0), P(u1, n0), P(u1, n1), P(u0, n1)]
EDGE = 750                                                       # the old north-west edge of the data
AREAS = {'avenue':    quad(627, 1500, -190, 330),                # Victory Square to Yakub Kolas Square, both sides of the avenue (Saint Roch's, the Philharmonic)
         'kharuzhaj': quad(1190, 1500, 330, EDGE),               # Very Kharuzhaj Street from the square to the market
         'market':    quad(1150, 1670, EDGE, 1010)}              # the market hall, its yard, Kujbysheva Street behind it
AREAS['rows'] = quad(1500, 1670, 590, EDGE)                     # second pass: the eastern rows of the market, the service house and the car park on Kulman Street
MARKET_SIDE = (1296, 1670, EDGE - 2, 897)                        # the paved market block between the two streets (U0, U1, N0, N1)
HALL = 'w26475910'                                               # the market hall: drawn by hand (landmarks3.js); its full outline is kept here for walking and for the plaza
HALL_RING = [576.8, 1517.6, 502.7, 1438.3, 422.3, 1512.2, 496.3, 1591.6]

# ---------------- second pass (29 December 2026): what the panoramas and the satellite picture show ----------------
RED, BRICKRED, LIGHT, MID, DARK, PARK = '#b4553f', '#a4574a', '#b7bdbf', '#8a9093', '#5f6569', '#9a9c98'   # roofs: red sheet, red-brown tiles, pale new metal, grey, dark flat, a parking deck
BLUE = '#2f62ad'                                                 # the blue sheet cladding of the furniture house and the shops behind it
# wall, base (ground floor colour; bt = how high it reaches, default the ground floor), roof, rise (the most a pitched roof may rise), cls (style class), win (0 = no windows),
# add (features), eave, gh (ground floor height), shop (1 = shop windows on the street fronts), face ('all' or 'street': which walls
# count as street fronts), tarch (arched top windows), src. A callable under 'part' narrows an entry to some parts of a house (by eaves height).
SPEC = {
  # Yakub Kolas Square: the two tower houses at the mouth of Very Kharuzhaj Street (panoramas 27.582410,53.915739 and 27.581325,53.915036, 27.583030,53.916172)
  'w25325850': dict(wall='#dd9b7a', base='#5f4c44', roof='#9c5f55', rise=1.2, cls='S', win=1, gh=4.6, add='smooth,rustic,pilasters,nodormers,nochim', face='street', src='pano',
                    at=[('archwin@{}:3', 1287, 276), ('archwin@{}:3', 1300, 276), ('archwin@{}:3', 1309, 300), ('archwin@{}:3', 1309, 335), ('archwin@{}:3', 1309, 370)]),   # the printing house: salmon over a dark brown rusticated ground floor
  'w25325857': dict(wall='#e8dbb4', roof=LIGHT, rise=2.6, add='smooth,pilasters,nodormers,nochim', src='pano',
                    at=[('archwin@{}:3', 1356, 281), ('archwin@{}:3', 1368, 281), ('archwin@{}:3', 1398, 278), ('archwin@{}:3', 1410, 278)]),                                                            # the sports university: cream, pale metal roof
  # Very Kharuzhaj Street, the west side from the square to Kujbysheva Street
  'w25325805': dict(wall='#8ea2ac', roof=MID, cls='C', src='pano'),                                    # 1A: blue-green glass in grey bands
  'w25325841': dict(wall='#e9dfbd', roof=LIGHT, add='rustic', src='pano'),                             # 3: cream, rusticated ground floor
  'w25325833': dict(wall='#e8dba8', src='pano'),                                                       # 3A in the yard: pale yellow under its hipped roof
  'w25431367': dict(wall='#cdb894', roof=LIGHT, cls='K', add='brick,balconies', shop=1, face='street', src='pano'),   # 5: beige brick, balconies, shops
  'w25431366': dict(roof=RED, src='sat'),                                                              # 5A
  'w25325845': dict(wall='#b9c9a0', roof=LIGHT, src='pano'),                                           # 7, the college: pale green
  'w25431370': dict(wall='#eadfb8', base='#6b574c', roof=RED, add='rustic,balconies,balfront:r,balfloors:3+4', shop=1, face='street', src='pano'),   # 9: cream over brown stone, dark red sheet balconies on floors 3 and 4
  'w25431376': dict(wall='#d9ceb2', base='#8f8e8a', roof=DARK, cls='K', add='balconies,balsolid', shop=1, face='street', src='pano'),   # 11: cream panels, glazed shops
  # Kujbysheva Street and the crossing
  'w25431365': dict(wall='#e3d8b8', base='#a8493a', roof=DARK, add='balconies,balsolid', shop=1, face='street', src='pano'),            # Kujbysheva 38: the corner house over a red shop front
  'w25431378': dict(wall='#c9a66b', base='#e6e4dc', bt=1.1, roof=DARK, cls='K', add='brick', src='pano'),                               # Kujbysheva 36: yellow-brown brick on a white plinth
  'w25326491': dict(wall='#d8c58f', base='#8a5a48', roof=DARK, eave=16.4, add='brick,attic', shop=1, face='all', src='pano'),                         # Kujbysheva 61: yellow brick, four floors over brown shops, a blank attic band on top
  'w25326540': dict(wall='#cdbf9f', roof=DARK, face='all', src='pano'),                                            # Very Kharuzhaj 13: beige stone-clad offices
  'w25654346': dict(wall='#2a2f36', roof=LIGHT, cls='M', win=0, add='floorband:1-2:k,roofslab:1.0', face='all', src='pano'),                                   # Kujbysheva 69A: a low round pavilion of black glass under a pale roof edge
  'w285407805': dict(wall='#eeeeea', roof=MID, add='floorband:2-18:d', face='all', src='pano'),                  # Very Kharuzhaj 10 k1: the white round tower, a white balcony band over a dark strip on every floor (its lobed plan is not drawn)
  'w25431361': dict(wall='#e3e3de', base='#e0a892', bt=9.6, roof=MID, add='balconies,balsolid', shop=1, face='street', src='pano'),     # Kujbysheva 69: pale panels, salmon lower floors, shops
  'w26475921': dict(wall='#e6e6e2', roof=PARK, add='floorband:2-4:d', shop=1, face='all', src='pano', at=[('facadetext@{}:4.3:14:1.5:ПАРКИНГ', 1490, 890)]),   # Kujbysheva 40, the car park: white parapets, open decks, shops below
  'w58095741': dict(wall='#ecece8', roof='#e4e4e0', add='floorband:2-3:k,floorband:6-6:g', shop=1, face='all', src='pano'),   # Kulman 9: a dark mirrored glass band two floors high over the shops, two white floors, a blue glass band under the roof (its yellow name over the shops is not drawn)
  'w116540065': dict(wall='#d9d7cf', roof=MID, src='sat'),                                             # the market's office: walls not seen from any street
  'w116540067': dict(wall='#c9ccce', roof=MID, win=0, src='sat'),                                      # a shed
  'w151025978': dict(wall='#c9ccce', roof=MID, src='sat'),                                             # the line of stalls beside Kulman 9
  # the covered rows: glazed stalls under six barrel vaults a block (panoramas 27.580117,53.919477 and 27.581057,53.920106; satellite)
  'w116540088': dict(wall='#5f5048', base='#d6ad52', bt=0, roof='#7f9bcf', eave=3.0, gh=3.0, win=1, add='vaults:6', shop=1, face='all', src='pano'),
  'w116540073': dict(wall='#5f5048', base='#d6ad52', bt=0, roof='#7f9bcf', eave=3.0, gh=3.0, win=1, add='vaults:6', shop=1, face='all', src='pano'),
  'w116540068': dict(wall='#5f5048', base='#d6ad52', bt=0, roof='#b4bfd2', eave=3.0, gh=3.0, win=1, add='vaults:6', shop=1, face='all', src='pano'),
  'w116540095': dict(wall='#5f5048', base='#d6ad52', bt=0, roof='#7f9bcf', eave=3.0, gh=3.0, win=1, add='vaults:6', shop=1, face='all', src='pano'),
  'w116540080': dict(wall='#ecebe6', base='#ecebe6', bt=0, roof='#f4f4f1', eave=3.6, gh=3.6, win=1, add='vaults:1:2.4:.6:l', shop=1, face='all', src='pano'),   # the white pavilion beside the rows: glazed shop fronts under one long curved white roof
  'w116540087': dict(wall='#d9d7cf', src='sat'),                                                       # the low link between the furniture house and the hall
  # Very Kharuzhaj Street, the east side
  'w29613289': dict(wall='#2456a8', add='smooth', base='#2b333d', bt=4.2, roof=DARK, eave=9.0, gh=4.2, fl=20, shop=1, face='all', src='pano'),   # 6, the furniture house: a blank blue band (fl = 20 keeps windows off it) over dark glass
  'r5967313':  dict(wall=BLUE, base='#8f8f8b', bt=1.0, roof=MID, shop=1, face='street', src='pano'),   # 6B: blue cladding on a grey granite plinth
  'w29613325': dict(wall=BLUE, base='#8f8f8b', bt=1.0, roof=MID, shop=1, face='street', src='pano'),   # the shopping centre on its corner: the same
  'w1546318812': dict(wall='#5f86a8', roof=DARK, cls='C', src='pano'),                                 # the blue glass block along the south side of the park
  'w25325844': dict(wall='#e9e2cf', roof=DARK, src='pano'),                                            # Kulman 5A, the restaurant (its painted round tower and windmill are not drawn)
  'w26475926': dict(wall='#e2e2de', roof=PARK, add='floorband:2-6:d', face='all', src='pano'),                        # Kulman 5B: the car park with a ramp drum at each end, white parapets
  'w25325790': dict(wall='#e4e4de', base='#8d8f89', roof=DARK, cls='K', face='all', src='pano'),                   # Kulman 5, the service house: white over grey pebble-dash
  # the back streets of the avenue strip (panoramas 27.577850,53.914116, 27.578617,53.914264, 27.576045,53.913726, 27.575425,53.912611, 27.581215,53.912071;
  # houses standing in the yards are seen from no panorama: only their roofs are set, from the satellite picture)
  'w25431386': dict(wall='#efe6c3', base='#8a5a4c', bt=1.0, roof=LIGHT, add='balconies', src='pano'),                  # Chyrvonaya 19: pale yellow on a red-brown plinth
  'w25431372': dict(roof=RED, src='sat'),                                                                              # Chyrvonaya 21: wrapped in building mesh in 2026
  'w25431422': dict(wall='#e9e0c6', roof=LIGHT, add='pilasters,balconies', shop=1, face='street', src='pano'),         # Chyrvonaya 18: cream, pilasters above, shops below
  'w25431420': dict(wall='#d9cdaa', roof=LIGHT, add='balconies', src='pano'),                                          # Chyrvonaya 14: beige
  'w25325881': dict(wall='#efe9d6', roof=MID, cls='S', add='pilasters', shop=1, face='street', src='pano'),            # Chyrvonaya 12: three floors, cream-white, giant pilasters
  'w25431408': dict(roof=LIGHT, src='sat'),                                                                            # Chyrvonaya 16
  'w37725961': dict(wall='#e3d5b4', roof=RED, add='balconies', shop=2, face='street', src='pano'),                     # Masherava 8: beige, red roof, arched shop windows
  'w25325906': dict(roof=LIGHT, src='sat'),                                                                            # Masherava 6A
  'w25431419': dict(wall='#d8d2c2', roof=DARK, add='balconies', src='pano'),                                           # Chyrvonazorkavaya 3: plain grey-beige (seen along the street from No. 1)
  'w25431403': dict(roof=DARK, src='sat'), 'w25431404': dict(roof=DARK, src='sat'),                                    # Chyrvonazorkavaya 3A and 1A
  'w25431397': dict(roof=MID, src='sat'), 'w25431392': dict(roof=DARK, src='sat'),                                     # Zalataja Horka 9 and 11
  'w25431409': dict(roof=DARK, src='sat'), 'w25431418': dict(roof=DARK, src='sat'), 'w25431410': dict(roof=LIGHT, src='sat'),   # Independence 46B, 46A, 48A
  'w379422967': dict(roof='#5d6b63', src='sat'),                                                                       # Independence 46D
}
PARTS = {   # the tower parts: tall arched openings in the stage above the cornice (bigwin over the two floors there); the university's red ground floor only on its tall square front
  'w25325850': [(lambda r: r[1] > 25, dict(add='bigwin:5-5:a,oculi:6,belts:4', bay=6.5, face='all'))],              # two arched openings a face, a round window over each
  'w25325857': [(lambda r: r[1] > 20, dict(add='bigwin:5-6:a,belts:4', bay=6.5, face='all', eave=25.2, fl=3.6)),                       # two a face
                (lambda r: r[1] > 15, dict(base='#a8614d', add='rustic'))],
}
OWN = ('oculi', 'vaults', 'bigwin', 'clerestory', 'belts', 'floorband', 'facadetext', 'archwin', 'balfront', 'balfloors', 'roofslab', 'balconies', 'balsolid', 'aedicules')                         # features this script sets with values: a second run replaces them
def apply_spec(D):
    sys.path.insert(0, HERE)
    from nemiga import street_edges
    n = 0; ring = lambda r: Polygon(list(zip(r[0][0][0::2], r[0][0][1::2]))).exterior
    from shapely.geometry import Point
    nearest = {}                                                  # a feature placed at a point goes on the part of the house whose outline is nearest to it
    for wid, sp in SPEC.items():
        for k, (tpl, u, v) in enumerate(sp.get('at', [])):
            x, y = P(u, v); parts = [r for r in D['b'] if D['bp'][r[3]].get('id') == wid]
            if parts: nearest.setdefault(id(min(parts, key=lambda r: ring(r).distance(Point(x, y)))), []).append(tpl.format('%s/%s' % (x, y)))
    for r in D['b']:
        wid = D['bp'][r[3]].get('id'); sp = SPEC.get(wid)
        if not sp: continue
        sp = dict(sp)
        for test, extra in PARTS.get(wid, []):
            if test(r):
                sp = {**sp, **extra, 'add': ','.join(x for x in (sp.get('add'), extra.get('add')) if x)}
        if sp.get('wall'): r[5] = sp['wall']; r[21] = 1
        if sp.get('roof'): r[6] = sp['roof']
        if sp.get('rise') and r[7] is not None and r[7] >= 0:        # a low roof behind the cornice: the pitched roof is pressed down to this rise (the panoramas show none of it from the square)
            V = D['roofs'][r[7]][0]; top = max(V[2::3]) or 1
            if top > sp['rise'] + .05: V[2::3] = [round(z*sp['rise']/top, 2) for z in V[2::3]]
        if sp.get('cls'): r[10] = sp['cls']
        if 'win' in sp: r[9] = sp['win']
        if 'eave' in sp: r[1] = sp['eave']
        if 'gh' in sp: r[17] = sp['gh']
        if 'fl' in sp: r[8] = sp['fl']
        if 'bay' in sp: r[18] = sp['bay']
        if 'base' in sp: r[13] = sp['base']; r[24] = sp['bt'] if 'bt' in sp else (r[17] or 4.0)
        if 'tarch' in sp: r[20] = sp['tarch']
        if 'shop' in sp: r[19] = sp['shop']
        m = len(r[0][0])//2
        if sp.get('face') == 'all': r[12] = list(range(m))
        elif sp.get('face') == 'street' and not r[12]: r[12] = street_edges(D, r) or [r[15] if r[15] is not None and r[15] >= 0 else 0]
        own = OWN if (sp.get('add') or sp.get('at')) else ()         # an entry that only sets a roof leaves the house's features alone
        feats = [f for f in (r[11] or '').split(',') if f and re.split('[:@]', f)[0] not in own]
        for f in (sp.get('add') or '').split(',') + nearest.get(id(r), []):
            if f and f not in feats: feats.append(f)
        r[11] = ','.join(feats); n += 1
    return n

def read_osm():
    B, H = [], []
    for line in open(os.path.join(HERE, 'kamarouka_osm.txt'), encoding='utf-8'):
        if line.startswith('B|'):
            _, wid, tags, pts = line.rstrip('\n').split('|'); t = dict(kv.split('=', 1) for kv in tags.split(';'))
            B.append((wid, t, [float(q) for p in pts.split() for q in p.split(',')]))
        elif line.startswith('H|'):
            _, wid, name, lanes, pts = line.rstrip('\n').split('|'); H.append((wid, name, float(lanes), [tuple(map(float, p.split(','))) for p in pts.split()]))
    return B, H
def uvpoly(u0, u1, n0, n1): return Polygon([P(u0, n0), P(u1, n0), P(u1, n1), P(u0, n1)])
def rings(geom):
    out = []
    for g in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
        if g.is_empty or g.geom_type != 'Polygon' or g.area < 4: continue
        g = g.simplify(.15)
        out.append([[round(q, 1) for p in list(r.coords)[:-1] for q in p] for r in [g.exterior] + list(g.interiors)])
    return out
def main():
    D = json.load(open(F, encoding='utf-8')); bp = D['bp']; idof = lambda r: bp[r[3]].get('id')
    # 1. the detailed area
    foc = D['meta']['focus']
    for q in AREAS.values():
        if q not in foc: foc.append(q)
    # 2. the buildings beyond the old edge (and whole outlines for the three that were cut by it)
    B, H = read_osm(); mine = {b[0] for b in B}
    D['b'] = [r for r in D['b'] if idof(r) not in mine]
    tmpl = [None, 0, 0, 0, 0, 0, '#8a8d90', -1, 3.0, 1, 'M', '', [], 0, 0, -1, 0, 0, 0, 0, 0, 0, -1, 0, 0]
    for wid, t, ring in B:
        e = next((i for i, p in enumerate(bp) if p.get('id') == wid and p.get('osm23')), None)
        meta = {'id': wid, 't': t.get('t', 'yes'), 'osm23': 1}
        for k, kk in (('a', 'a'), ('n', 'n'), ('lv', 'l'), ('y', 'y')):
            if k in t: meta[kk] = int(t[k]) if k == 'y' else t[k]
        if e is None: bp.append(meta); e = len(bp) - 1
        else: bp[e] = meta
        lv = int(t.get('lv', 1)); r = json.loads(json.dumps(tmpl)); n = len(ring)//2
        L = [math.dist(ring[2*i:2*i+2], ring[2*((i+1) % n):2*((i+1) % n)+2]) for i in range(n)]
        r[0] = [ring]; r[1] = round(lv*3.0 + (1.2 if lv > 1 else 1.5), 1); r[3] = e; r[15] = L.index(max(L)); r[16] = round(max(L), 1)
        D['b'].append(r)
    # 3. the ground beyond the old edge: streets, pavements along them, the paved market block, lawns across the streets
    fl = D['flat']
    beyond = uvpoly(1150, 1670, EDGE - .5, 1010)
    road = unary_union([LineString(c).buffer((ln*3.3 + 1)/2, cap_style=2, join_style=1) for _, name, ln, c in H if name != 'service'])
    serv = unary_union([LineString(c).buffer(2.6, cap_style=2, join_style=1) for _, name, ln, c in H if name == 'service']).difference(road)
    walk = unary_union([LineString(c).buffer((ln*3.3 + 1)/2 + 3.2, cap_style=2, join_style=1) for _, name, ln, c in H if name != 'service']).difference(road).difference(serv)
    hall = Polygon(list(zip(HALL_RING[0::2], HALL_RING[1::2])))
    yard = uvpoly(*MARKET_SIDE).union(hall.buffer(14)).intersection(beyond.union(hall.buffer(14))).difference(road).difference(walk)
    # second pass: what the satellite picture and the panoramas show round the houses
    foot = {wid: Polygon(list(zip(ring[0::2], ring[1::2]))).buffer(0) for wid, t, ring in B}
    houses = unary_union(list(foot.values()))
    kujb = unary_union([LineString(c) for _, name, ln, c in H if name.endswith('Куйбышава')])
    k69 = foot['w25431361']; mr = list(k69.minimum_rotated_rectangle.exterior.coords)                 # Kujbysheva 69: a service lane with parked cars on the street side, an asphalt yard behind
    e = max(((mr[i], mr[i + 1]) for i in range(4)), key=lambda q: math.dist(*q)); L = math.dist(*e); dx, dy = (e[1][0] - e[0][0])/L, (e[1][1] - e[0][1])/L
    cx, cy = k69.centroid.x, k69.centroid.y; nx, ny = -dy, dx
    q = kujb.interpolate(kujb.project(k69.centroid))
    if (q.x - cx)*nx + (q.y - cy)*ny < 0: nx, ny = -nx, -ny                                            # (nx, ny) points from the house to the street
    half = lambda sg: Polygon([(cx - dx*600, cy - dy*600), (cx + dx*600, cy + dy*600), (cx + dx*600 + sg*nx*600, cy + dy*600 + sg*ny*600), (cx - dx*600 + sg*nx*600, cy - dy*600 + sg*ny*600)])
    lane = k69.buffer(12.5, join_style=2).difference(k69.buffer(2.5, join_style=2)).intersection(half(1))
    back = k69.buffer(18, join_style=2).difference(k69.buffer(2.5, join_style=2)).intersection(half(-1))
    serv = unary_union([serv, lane, back]).intersection(beyond).difference(road).difference(walk).difference(yard)
    fore = unary_union([foot['w285407805'].buffer(16), foot['w25654346'].buffer(14)])                  # the paved forecourt of the round tower and the glass pavilion
    apron = houses.buffer(4.0, join_style=2)                                                           # a strip of pavement round every house (no house stands straight in the grass)
    # the lawn under big trees between the hall and Kujbysheva Street (panorama 27.576504,53.920430 looking 138; dark crowns in the satellite picture)
    cn = lambda u: 857.8 + (u - 1266.9)*.2283                                                          # the street's middle on the avenue grid
    wedge = Polygon([P(1334, 853.5), P(1452, 853.5), P(1452, cn(1452) - 12.6), P(1334, cn(1334) - 12.6)]).difference(hall.buffer(5)).difference(road).difference(walk)
    yard = yard.difference(wedge)
    pave = unary_union([apron, fore]).intersection(beyond).difference(road).difference(walk).difference(serv).difference(yard).difference(wedge)
    walk = unary_union([walk.intersection(beyond), pave])
    lawn = beyond.difference(yard).difference(road).difference(walk).difference(serv)
    # the courtyards of the avenue strip are grass under trees (satellite picture): behind Nos. 44 to 48 down to Zalataja Horka, and
    # between Chyrvonaya Street and the houses on the avenue; lanes, yards and pavements draw over the grass
    lawn = unary_union([lawn, uvpoly(1035, 1250, -188, 58), uvpoly(835, 1085, 185, 330)])
    marks = {}
    for k, g in (('road_major', road.intersection(beyond)), ('road_service', serv.intersection(beyond.union(yard))), ('sidewalk', walk), ('plaza', yard), ('green', lawn)):
        was = D['meta'].get('km23', {}).get(k, []); new = rings(g)
        fl[k] = [p for p in fl.get(k, []) if p not in was] + new; marks[k] = new
    D['meta']['km23'] = marks                                     # what this script added (so that a second run replaces it instead of adding it again)
    # 4. no trees on the granite terrace of the Kolas monument (OpenStreetMap puts a few there; the real spruces stand behind it, on the lawn).
    #    The terrace is 62 x 12 m in the monument's own frame (kolas.js): x along its front, z towards the avenue
    kc = (848.6, 1056.5); fr = (.66887, -.74338)
    def on_terrace(t): dx, dy = t[0] - kc[0], t[1] - kc[1]; lx, lz = -dx*fr[1] + dy*fr[0], dx*fr[0] + dy*fr[1]; return -31.5 < lx < 32.5 and -5.8 < lz < 8.2
    D['trees'] = [t for t in D['trees'] if not on_terrace(t)]
    # 5. the round basin on the market square is the fountain, which the map draws as a fountain; as a sheet of open water it lay below the paving
    def cen(p): v = p[0]; return (sum(v[0::2])/(len(v)/2), sum(v[1::2])/(len(v)/2))
    fl['water'] = [p for p in fl['water'] if math.dist(cen(p), (521.8, 1400.1)) > 30]
    # 6. second pass: the houses (SPEC), then the trees
    nspec = apply_spec(D)
    # trees the satellite picture shows and OpenStreetMap lacks (kamarouka_trees.json: satellite.py trees over the four areas, rule 'g'),
    # except on two lawns it took for crowns: the park on Very Kharuzhaj Street in the long shadow of the glass block (its own trees are
    # in the data already) and the grass plot south of No. 1A
    not_here = [uvpoly(1305, 1500, 478, 598), uvpoly(1190, 1255, 340, 392)]
    from shapely.geometry import Point
    T = [tuple(p) for p in json.load(open(os.path.join(HERE, 'kamarouka_trees.json'))) if not any(z.contains(Point(p)) for z in not_here)]
    # street rows from the panoramas: lindens on the grass strip along the west kerb of Very Kharuzhaj Street (27.579361,53.917403 to
    # 27.576449,53.918905), big trees on the lawn between the hall and Kujbysheva Street, young trees in front of Kujbysheva 69
    roads = unary_union([Polygon(list(zip(q[0][0::2], q[0][1::2]))).buffer(0) for k in ('road_major', 'road_minor') for q in fl[k] if len(q[0]) >= 6])
    def kerb(u, n0, n1, along_n=False, step=.5):                  # the first point on a road walking along the grid from n0 to n1 (or along U when along_n)
        k = 0
        while abs(k*step) <= abs(n1 - n0):
            v = n0 + k*step*(1 if n1 > n0 else -1); pt = Point(P(v, u)) if along_n else Point(P(u, v))
            if roads.contains(pt): return v
            k += 1
        return None
    rows = []
    n = 458
    while n <= 742:
        k = kerb(n, 1240, 1330, along_n=True)                     # walking east from the houses: the west kerb
        if k is not None: rows.append(tuple(P(k - 3.4, n)))
        n += 9.5
    u = 1330
    while u <= 1500:
        k = kerb(u, 990, 880)                                     # walking south from Kujbysheva 69: the north kerb
        if k is not None: rows.append(tuple(P(u, k + 5.2)))
        u += 12.5
    rnd = random.Random(1979)
    gx0, gy0, gx1, gy1 = wedge.bounds; y = gy0
    while y < gy1:
        x = gx0
        while x < gx1:
            pt = Point(x + rnd.uniform(-2, 2), y + rnd.uniform(-2, 2))
            if wedge.buffer(-3).contains(pt): rows.append((round(pt.x, 1), round(pt.y, 1)))
            x += 10.5
        y += 9.5
    T += [t for t in rows if all(math.dist(t, o) > 5 for o in T)]
    S = set(T); D['trees'] = [t for t in D['trees'] if (t[0], t[1]) not in S]
    rnd = random.Random(1947)
    for x, y in T: D['trees'].append([x, y, 0, 2 if rnd.random() < .06 else 0, 0])
    D['trees'] = [t for t in D['trees'] if not on_terrace(t)]
    json.dump(D, open(F, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('focus quads', len(foc), '| buildings added', len(B), '| reviewed parts', nspec, '| trees', len(T), '(street rows', len(rows), ') | flats', {k: len(v) for k, v in marks.items()})
if __name__ == '__main__': main()
