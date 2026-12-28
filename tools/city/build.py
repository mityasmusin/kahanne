"""Step 2 of the whole-city layer: cut what extract.py wrote into square tiles the page can load one at a time.

usage: python3 -I tools/city/build.py work_dir [site_dir]        writes site_dir/city/index.json and city/t_X_Y.json

A tile (1 km square, named by its south-west corner in km) holds, in the map's own metres:
  b   plain buildings: [rings, height]                       drawn as grey massing, as the map draws everything outside its detailed area
  p   9-storey slab blocks: {r: rings, h, pal, e: entrances, a: address, id}
  r   streets: [class, width, x, y, x, y, ...]               class 0 main, 1 side street, 2 drive, 3 pedestrian
  w, f, g   water, woods, other greenery: rings
Buildings the map already has (minsk.json) are left out, and streets, water and greenery are cut away where the map has its own.

Which buildings count as a 9-storey slab block: OpenStreetMap says 9 levels, a dwelling (apartments, residential, dormitory,
or untyped), and the outline is a slab: no deeper than 17 m and at least 30 m long (depth and length worked out from area
and perimeter, so bent and stepped slabs count too). OpenStreetMap does not say whether a block is panel or brick.

The colour scheme (pal) is the one seen on street panoramas of that district, for the districts in PALETTES that were
looked at; everywhere else it is the plain grey scheme, marked unchecked."""
import sys, json, math, os, collections
from shapely import wkt
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union
from shapely.prepared import prep

work = sys.argv[1]; site = sys.argv[2] if len(sys.argv) > 2 else os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
M = json.load(open(site + '/minsk.json')); meta = M['meta']
O, KX, KY = meta['origin'], meta['kx'], meta['ky']
have = {p['id'] for p in M['bp']}
TILE = 1000
xy = lambda lon, lat: ((lon - O[0])*KX, (lat - O[1])*KY)
def ring_m(r): return [xy(r[i], r[i+1]) for i in range(0, len(r), 2)]
def flat(coords, nd=1): return [round(v, nd) for p in coords for v in p]

city_ll = wkt.loads(json.load(open(work + '/city.json'))['wkt'])
city = unary_union([Polygon(ring_m([v for p in g.exterior.coords for v in p])) for g in getattr(city_ll, 'geoms', [city_ll])]).buffer(0)
pcity = prep(city)
covered = unary_union([Polygon(r) for r in meta['rects']]).buffer(0)          # where the map has its own streets and greenery
pcov = prep(covered)
print('city area km2:', round(city.area/1e6, 1), ' already mapped km2:', round(covered.area/1e6, 1))

# districts whose blocks were looked at on Yandex street panoramas (2026 imagery), 28 December 2026: [name, lon, lat, radius m, palette]
DISTRICTS = [['Serabranka', 27.6125, 53.8555, 1500, 1], ['Uruchcha', 27.6865, 53.9365, 1700, 2], ['Malinauka', 27.4520, 53.8500, 1500, 3]]
PALETTES = [   # wall, loggia screens and accents, white band under the roof, end walls in the accent colour, checked on panoramas
    {'name': 'grey panels (not checked)', 'wall': '#b7b4ab', 'accent': '#d6c9a8', 'band': 0, 'ends': 0, 'checked': 0},
    {'name': 'Serabranka: grey pebble-dash panels, ochre loggia screens', 'wall': '#b3b0a7', 'accent': '#d7b77a', 'band': 0, 'ends': 0, 'checked': 1,
     'seen': 'praspiekt Rakasouskaha 145, both sides'},
    {'name': 'Uruchcha: grey panels, white tiled bays with ochre frames, white band under the roof', 'wall': '#b6b3aa', 'accent': '#d9a441', 'band': 1, 'ends': 0, 'checked': 1,
     'seen': 'vulica Rusijanava 27 k1, 29 k1'},
    {'name': 'Malinauka: cream tiled panels, terracotta accents and end walls', 'wall': '#e7e1d3', 'accent': '#a8452f', 'band': 0, 'ends': 1, 'checked': 1,
     'seen': 'vulica Jasienina 29, 33 k2'},
]
DXY = [(xy(d[1], d[2]), d[3], d[4]) for d in DISTRICTS]
def palette(cx, cy):
    for (dx, dy), r, p in DXY:
        if math.hypot(cx - dx, cy - dy) <= r: return p
    return 0

def num(s):
    try: return float(str(s).replace(',', '.').split()[0].replace('m', ''))
    except Exception: return None
LOW = {'garage': 2.8, 'garages': 2.8, 'shed': 2.6, 'service': 3.2, 'roof': 3.5, 'kiosk': 2.8, 'guardhouse': 2.8, 'greenhouse': 3, 'hut': 2.6,
       'house': 5.5, 'detached': 5.5, 'allotment_house': 4.5, 'semidetached_house': 5.5, 'industrial': 8, 'warehouse': 7, 'retail': 5,
       'commercial': 7, 'kindergarten': 7, 'school': 11, 'apartments': 15, 'residential': 15, 'dormitory': 15, 'office': 12, 'construction': 9}
def height(t):
    h = num(t.get('height')); l = num(t.get('building:levels'))
    if h and 2 <= h <= 220: return round(h, 1)
    if l and 0 < l <= 60: return round(l*(2.8 if t.get('building') in ('apartments', 'residential', 'dormitory') else 3.3) + (2.2 if l >= 4 else 1.2), 1)
    return LOW.get(t.get('building'), 4.5)

tiles = collections.defaultdict(lambda: {'b': [], 'p': [], 'r': [], 'w': [], 'f': [], 'g': []})
key = lambda x, y: (math.floor(x/TILE), math.floor(y/TILE))
ent = json.load(open(work + '/entrances.json'))
stat = collections.Counter()
for line in open(work + '/buildings.jsonl'):
    b = json.loads(line); t = b['t']
    if b['id'] in have: stat['already on the map'] += 1; continue
    if t.get('location') == 'underground' or t.get('building') in ('roof', 'no'): continue
    for rings in b['p']:
        outer = ring_m(rings[0])
        if len(outer) < 3: continue
        poly = Polygon(outer, [ring_m(r) for r in rings[1:] if len(r) >= 6])
        if not poly.is_valid: poly = poly.buffer(0)
        if poly.is_empty or poly.area < 14: continue
        c = poly.centroid
        if not pcity.contains(c): stat['outside the city'] += 1; continue
        s = poly.simplify(.25)
        if s.geom_type != 'Polygon' or s.is_empty: s = poly if poly.geom_type == 'Polygon' else max(poly.geoms, key=lambda g: g.area)
        rr = [flat(list(s.exterior.coords)[:-1])] + [flat(list(i.coords)[:-1]) for i in s.interiors if Polygon(i).area > 6]
        h = height(t); stat['buildings'] += 1
        A, Pm = s.area, s.length; disc = Pm*Pm - 16*A
        depth = (Pm - math.sqrt(disc))/4 if disc > 0 else math.sqrt(A); length = A/max(depth, .1)
        nine = t.get('building:levels') == '9' and t.get('building') in ('apartments', 'residential', 'dormitory', 'yes')
        if nine: stat['9-storey dwellings'] += 1
        if nine and depth <= 17 and length >= 30:
            es = [xy(e[2], e[3]) for e in ent.get(b['id'], []) if e[0] in ('staircase', 'yes', 'main', 'home')]
            a = ' '.join(v for v in (t.get('addr:street'), t.get('addr:housenumber')) if v)
            cx, cy = c.x, c.y
            tiles[key(cx, cy)]['p'].append({'r': rr, 'h': max(h, 27.4) if not num(t.get('height')) else h, 'pal': palette(cx, cy), 'e': flat(es), 'a': a, 'id': b['id']})
            stat['slab blocks'] += 1; stat['slab blocks with entrances'] += 1 if es else 0
        else:
            tiles[key(c.x, c.y)]['b'].append([rr, h])

def cut(geom, emit):
    """Give each tile its share of a line or polygon."""
    x0, y0, x1, y1 = geom.bounds
    for ix in range(math.floor(x0/TILE), math.floor(x1/TILE) + 1):
        for iy in range(math.floor(y0/TILE), math.floor(y1/TILE) + 1):
            part = geom.intersection(box(ix*TILE, iy*TILE, (ix + 1)*TILE, (iy + 1)*TILE))
            if not part.is_empty: emit((ix, iy), part)

DEFW = {'motorway': 11.5, 'trunk': 11, 'primary': 10.5, 'secondary': 9, 'motorway_link': 6.5, 'trunk_link': 6.5, 'primary_link': 6.5, 'secondary_link': 6,
        'tertiary': 7.5, 'tertiary_link': 6, 'residential': 6, 'unclassified': 6, 'living_street': 5.5, 'service': 4, 'pedestrian': 5}
CI = {'M': 0, 'm': 1, 's': 2, 'p': 3}
for line in open(work + '/roads.jsonl'):
    k, hw, lanes, width, bridge, oneway, name, pts = json.loads(line)
    ln = LineString(ring_m(pts))
    if not pcity.intersects(ln): continue
    if pcov.contains(ln): continue
    ln = ln.intersection(city).difference(covered).simplify(.4)
    if ln.is_empty: continue
    w = num(width) or (num(lanes)*3.4 + .6 if num(lanes) else DEFW.get(hw, 5)); w = round(min(max(w, 3), 30), 1)
    def emit(tk, part):
        for g in getattr(part, 'geoms', [part]):
            if g.geom_type == 'LineString' and g.length > 1.5: tiles[tk]['r'].append([CI[k], w] + flat(g.coords)); stat['street pieces'] += 1
    cut(ln, emit)

for line in open(work + '/areas.jsonl'):
    kind, polys = json.loads(line)
    for rings in polys:
        if len(rings[0]) < 6: continue
        poly = Polygon(ring_m(rings[0]), [ring_m(r) for r in rings[1:] if len(r) >= 6])
        if not poly.is_valid: poly = poly.buffer(0)
        if poly.is_empty or poly.area < 80 or not pcity.intersects(poly): continue
        poly = poly.intersection(city).difference(covered).simplify(1.5 if kind != 'w' else .8)
        if poly.is_empty: continue
        def emit(tk, part):
            for g in getattr(part, 'geoms', [part]):
                if g.geom_type == 'Polygon' and g.area > 60:
                    tiles[tk][kind].append([flat(list(g.exterior.coords)[:-1])] + [flat(list(i.coords)[:-1]) for i in g.interiors if Polygon(i).area > 30]); stat[{'w': 'water', 'f': 'woods', 'g': 'greenery'}[kind] + ' pieces'] += 1
        cut(poly, emit)

os.makedirs(site + '/city', exist_ok=True)
for f in os.listdir(site + '/city'):
    if f.startswith('t_'): os.remove(site + '/city/' + f)
index = {}; total = 0
for (ix, iy), t in sorted(tiles.items()):
    if not (t['b'] or t['p'] or t['r'] or t['w'] or t['f'] or t['g']): continue
    s = json.dumps(t, ensure_ascii=False, separators=(',', ':'))
    open(f'{site}/city/t_{ix}_{iy}.json', 'w').write(s); total += len(s.encode())
    index[f'{ix},{iy}'] = [len(t['b']), len(t['p'])]
# the level the ground settles to beyond the map's own terrain: the mean of the terrain grid's rim
T = meta['terrain']; hh = T['h']; nx, ny = T['nx'], T['ny']
rim = [hh[j*nx + i] for j in range(ny) for i in range(nx) if i in (0, nx - 1) or j in (0, ny - 1)]
json.dump({'tile': TILE, 'tiles': index, 'palettes': PALETTES, 'districts': DISTRICTS, 'ground': round(sum(rim)/len(rim)/10, 2),
           'source': '(c) OpenStreetMap contributors (ODbL), extract via BBBike', 'stat': dict(stat)}, open(site + '/city/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(dict(stat)); print('tiles:', len(index), ' total MB:', round(total/1e6, 1), ' largest KB:', max(os.path.getsize(f'{site}/city/' + f) for f in os.listdir(site + '/city'))//1000)
