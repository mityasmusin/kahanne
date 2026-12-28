"""Step 1 of the whole-city layer: read an OpenStreetMap extract of Minsk and write what the city tiles are built from.

usage: python3 -I tools/city/extract.py Minsk.osm.pbf work_dir
  (the extract: https://download.bbbike.org/osm/bbbike/Minsk/Minsk.osm.pbf)
writes into work_dir:
  buildings.jsonl   every building outline: id, tags, rings in lon/lat
  entrances.json    building id -> the entrance nodes on its outline (kind, number, lon, lat)
  roads.jsonl       every street and drive: class, lanes, width, bridge or not, line in lon/lat
  areas.jsonl       water and greenery polygons
  city.json         the city's boundary (relation 59195), as WKT
Needs: pip install osmium shapely"""
import sys, json, collections, osmium
from osmium.geom import WKBFactory
from shapely import wkb
from shapely.geometry import LineString
from shapely.ops import polygonize, unary_union

src, out = sys.argv[1], sys.argv[2]
KEEP = ['building', 'building:levels', 'height', 'building:material', 'building:colour', 'start_date', 'addr:street',
        'addr:housenumber', 'name', 'roof:shape', 'roof:colour', 'design:ref', 'amenity', 'shop', 'layer', 'location']
ROADS = {'motorway': 'M', 'trunk': 'M', 'primary': 'M', 'secondary': 'M', 'motorway_link': 'M', 'trunk_link': 'M', 'primary_link': 'M',
         'secondary_link': 'M', 'tertiary': 'm', 'tertiary_link': 'm', 'residential': 'm', 'unclassified': 'm', 'living_street': 'm',
         'service': 's', 'pedestrian': 'p'}
fab = WKBFactory()
CITY = 59195

ent, boundary_ways = {}, {}
class Pass1(osmium.SimpleHandler):
    def node(self, n):
        e = n.tags.get('entrance')
        if e: ent[n.id] = (e, n.tags.get('ref'), round(n.location.lon, 7), round(n.location.lat, 7))
    def relation(self, r):
        if r.id == CITY:
            for m in r.members:
                if m.type == 'w': boundary_ways[m.ref] = 1
Pass1().apply_file(src)

by = collections.defaultdict(list); lines = []
fb, fr, fa = (open(f'{out}/{n}.jsonl', 'w') for n in ('buildings', 'roads', 'areas'))
cnt = collections.Counter()
def rings(g):
    return [[[round(x, 7) for xy in p.exterior.coords[:-1] for x in xy]] + [[round(x, 7) for xy in r.coords[:-1] for x in xy] for r in p.interiors] for p in g.geoms]
class Pass2(osmium.SimpleHandler):
    def way(self, w):
        t = w.tags
        if w.id in boundary_ways:
            try: lines.append(LineString([(n.lon, n.lat) for n in w.nodes]))
            except Exception: pass
        if 'building' in t:
            for nd in w.nodes:
                if nd.ref in ent: by['w' + str(w.id)].append(ent[nd.ref])
        k = ROADS.get(t.get('highway'))
        if k and t.get('tunnel') not in ('yes', 'building_passage') and t.get('area') != 'yes' and t.get('access') != 'private':
            try: pts = [round(v, 7) for n in w.nodes for v in (n.lon, n.lat)]
            except Exception: return
            fr.write(json.dumps([k, t.get('highway'), t.get('lanes'), t.get('width'), 1 if t.get('bridge') else 0, t.get('oneway') == 'yes', t.get('name'), pts], ensure_ascii=False) + '\n'); cnt['roads'] += 1
    def area(self, a):
        t = a.tags; kind = None
        if 'building' in t: kind = 'b'
        elif t.get('natural') == 'water' or t.get('waterway') == 'riverbank' or t.get('landuse') in ('reservoir', 'basin'): kind = 'w'
        elif t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('forest', 'grass', 'meadow', 'recreation_ground', 'village_green', 'cemetery') or t.get('natural') in ('wood', 'scrub', 'grassland'): kind = 'f' if (t.get('landuse') == 'forest' or t.get('natural') == 'wood') else 'g'
        if not kind: return
        try: g = wkb.loads(fab.create_multipolygon(a), hex=True)
        except Exception: return
        if kind == 'b':
            fb.write(json.dumps({'id': ('w' if a.from_way() else 'r') + str(a.orig_id()), 't': {k: t[k] for k in KEEP if k in t}, 'p': rings(g)}, ensure_ascii=False) + '\n'); cnt['buildings'] += 1
        else:
            fa.write(json.dumps([kind, rings(g)]) + '\n'); cnt[kind] += 1
Pass2().apply_file(src, locations=True, idx='flex_mem')
for f in (fb, fr, fa): f.close()
json.dump(by, open(out + '/entrances.json', 'w'), ensure_ascii=False)
city = unary_union(list(polygonize(unary_union(lines))))
json.dump({'wkt': city.wkt}, open(out + '/city.json', 'w'))
print(dict(cnt), 'buildings with entrances:', len(by), 'city boundary pieces:', len(getattr(city, 'geoms', [city])))
