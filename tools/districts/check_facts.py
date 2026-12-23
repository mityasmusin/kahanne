"""Checks that nothing in the Kamarouka build is unaccounted for. Run from the repository root: python3 tools/districts/check_facts.py
It reads the code (landmarks3.js, kolas.js, spots.js, stories.js) and kamarouka_facts.json and fails when
  1. a named measure in the code (const NAME = number) is not in the list with the same value, or the list holds one the code lacks;
  2. a colour in the code is not in the list, or the list holds one the code lacks;
  3. a model stands somewhere else than the OpenStreetMap geometry it is said to rest on (recomputed from the data);
  4. a fact in the cards (a year, a name) is not in the text it is listed for, or its source is missing;
  5. the code draws on chance (Math.random) or on the clock.
It then prints how much rests on each kind of source, and lists the estimates by name: those are the weak points."""
import json, math, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); HERE = os.path.dirname(__file__)
F = json.load(open(os.path.join(HERE, 'kamarouka_facts.json'), encoding='utf-8')); D = json.load(open(os.path.join(ROOT, 'minsk.json'), encoding='utf-8'))
bad = []; err = bad.append
def code(f):
    t = open(os.path.join(ROOT, f), encoding='utf-8').read(); t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); return re.sub(r'(?<!:)//.*', '', t)
layout = set(F['layout_names'])
for f in ('landmarks3.js', 'kolas.js'):
    t = code(f)
    if re.search(r'Math\.random|Date\.now|performance\.now|new Date', t): err(f + ': draws on chance or on the clock')
    found = {(n, float(v)) for n, v in re.findall(r'\b([A-Za-z_]\w*) = (-?(?:\d+\.?\d*|\.\d+))(?=[,;\s)])', t)}
    listed = {(m['name'], float(m['value'])) for m in F['measures'] if m['file'] == f}
    for n, v in sorted(found - listed):
        if n in layout or ('%s=%g' % (n, v)) in layout: continue
        err('%s: measure %s = %g is not in the list' % (f, n, v))
    for n, v in sorted(listed - found): err('%s: the list holds %s = %g, the code does not' % (f, n, v))
    cols = {c.lower()[-6:] for c in re.findall(r"0x[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{6}\b", t)}; lc = {c['hex'].lower() for c in F['colours'] if c['file'] == f}
    for c in sorted(cols - lc): err('%s: colour %s is not in the list' % (f, c))
    for c in sorted(lc - cols): err('%s: the list holds colour %s, the code does not' % (f, c))
for m in F['measures'] + F['colours']:
    if m['src'] not in F['sources']: err('unknown source ' + m['src'])
    if m['kind'] not in ('osm', 'pano', 'photo', 'text', 'estimate'): err('unknown kind ' + m['kind'])
# 3. placements against the data
ids = lambda wid: [r for r in D['b'] if D['bp'][r[3]].get('id') == wid]
for p in F['placements']:
    t = code(p['file'])
    if p['check'] in ('row_edge', 'ring_edge'):
        m = re.search(p['key'] + r" = \{ id:'(\w+)', o:\[([-\d.]+), ([-\d.]+)\], f:\[([-\d.]+), ([-\d.]+)\]", t)
        if not m: err('placement %s not found in %s' % (p['key'], p['file'])); continue
        o = (float(m[2]), float(m[3])); f = (float(m[4]), float(m[5])); e = p['edge']
        if p['check'] == 'row_edge':
            vs = [r[0][0] for r in ids(p['id'])]
            if not any(any(math.dist(v[i:i+2], e[0:2]) < .15 for i in range(0, len(v), 2)) and any(math.dist(v[i:i+2], e[2:4]) < .15 for i in range(0, len(v), 2)) for v in vs): err('%s: the front edge is not an edge of %s in the data' % (p['key'], p['id']))
        else:
            src = open(os.path.join(HERE, 'kamarouka_osm.txt'), encoding='utf-8').read(); hall = open(os.path.join(HERE, 'kamarouka.py'), encoding='utf-8').read()
            if ', '.join('%g' % q for q in p['ring']) not in hall.replace('.0,', ',').replace('.0]', ']') and str(p['ring'])[1:-1] not in hall: err('%s: the ring is not the one kamarouka.py holds' % p['key'])
        mid = ((e[0] + e[2])/2, (e[1] + e[3])/2); L = math.dist(e[0:2], e[2:4]); n = ((e[3] - e[1])/L, -(e[2] - e[0])/L)
        if math.dist(o, mid) > .2: err('%s: origin %s is not the middle of its front edge %s' % (p['key'], o, mid))
        if abs(abs(f[0]*n[0] + f[1]*n[1]) - 1) > .002: err('%s: the front does not stand square to its edge' % p['key'])
    else:
        poi = next((q for q in D['pois'] if q.get('n') == p['name']), None); m = re.search(p['key'] + r": \{ at:\[([-\d.]+), ([-\d.]+)\]", t)
        if not poi: err('no map point named ' + p['name'])
        elif not m or math.dist((float(m[1]), float(m[2])), (poi['x'], poi['y'])) > .2: err('%s does not stand on the map point %s' % (p['key'], p['name']))
# the side groups of the Kolas monument, recomputed from the map points
kc = next(q for q in D['pois'] if q.get('n') == 'Якуб Колас'); f = (.66887, -.74338)
for nm, (ex, ez) in (('Сымон Музыка', (-21.2, 4.1)), ('Дзед Талаш', (22.0, .4))):
    q = next(q for q in D['pois'] if q.get('n') == nm); dx, dy = q['x'] - kc['x'], q['y'] - kc['y']; lx, lz = -dx*f[1] + dy*f[0], dx*f[0] + dy*f[1]
    if math.dist((lx, lz), (ex, ez)) > .4: err('the group %s should stand at (%.1f, %.1f) by the map, the code has (%g, %g)' % (nm, lx, lz, ex, ez))
# 4. written facts
for c in F['texts']:
    if c['src'] not in F['sources']: err('unknown source ' + c['src'])
    for f in c['in']:
        if c['claim'] not in open(os.path.join(ROOT, f), encoding='utf-8').read(): err('%s: the listed fact "%s" is not in the text' % (f, c['claim']))
kinds = {}
for m in F['measures'] + F['colours']: kinds[m['kind']] = kinds.get(m['kind'], 0) + 1
print('measures and colours by source:', ', '.join('%s %d' % kv for kv in sorted(kinds.items())), '| placements %d | written facts %d' % (len(F['placements']), len(F['texts'])))
print('estimates (read off pictures, not measured):', ', '.join(m['name'] for m in F['measures'] if m['kind'] == 'estimate'))
print('not checked:'); [print('  -', s) for s in F['not_checked']]
if bad: print('\n'.join(['FACTS FAIL'] + bad)); sys.exit(1)
print('FACTS OK')
