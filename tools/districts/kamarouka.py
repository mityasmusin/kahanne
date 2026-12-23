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
    OpenStreetMap tags and are NOT yet reviewed one by one either."""
import json, math, os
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
MARKET_SIDE = (1296, 1670, EDGE - 2, 897)                        # the paved market block between the two streets (U0, U1, N0, N1)
HALL = 'w26475910'                                               # the market hall: drawn by hand (landmarks3.js); its full outline is kept here for walking and for the plaza
HALL_RING = [576.8, 1517.6, 502.7, 1438.3, 422.3, 1512.2, 496.3, 1591.6]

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
    lawn = beyond.difference(yard).difference(road).difference(walk).difference(serv)
    marks = {}
    for k, g in (('road_major', road.intersection(beyond)), ('road_service', serv.intersection(beyond.union(yard))), ('sidewalk', walk.intersection(beyond)), ('plaza', yard), ('green', lawn)):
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
    json.dump(D, open(F, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('focus quads', len(foc), '| buildings added', len(B), '| flats', {k: len(v) for k, v in marks.items()})
if __name__ == '__main__': main()
