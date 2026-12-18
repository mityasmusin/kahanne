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
            else: add.append(t)
        if add: sp['add'] = ','.join(add)
        SPEC[c[0]] = sp
    n = 0
    for r in D['b']:
        bp = D['bp'][r[3]]; sp = SPEC.get(bp.get('id'))
        if not sp: continue
        if sp.get('wall'): r[5] = sp['wall']; r[21] = 1
        if sp.get('roof'): r[6] = sp['roof']
        if sp.get('floors'): r[1] = round((r[17] or 3.6) + (sp['floors'] - 1)*(r[8] or 3.4) + .4, 1)
        if sp.get('base'): r[13] = sp['base']; r[24] = (r[17] or 4.0) + ((r[8] or 3.2) if sp.get('base2') else 0)
        if 'tarch' in sp: r[20] = sp['tarch']
        if 'shop' in sp: r[19] = sp['shop']
        if 'win' in sp: r[9] = sp['win']
        if 'cls' in sp: r[10] = sp['cls']
        feats = [f for f in (r[11] or '').split(',') if f]
        for t in (sp.get('add') or '').split(','):
            if t and t not in feats: feats.append(t)
        for t in (sp.get('drop') or '').split(','):
            feats = [f for f in feats if f.split(':')[0].split('@')[0] != t]
        r[11] = ','.join(feats); n += 1
    # the Town Hall: OpenStreetMap has it as five loose parts with wrong heights (a 3.6 m shed, a 1.4 m wide 32 m pole), drawn as a glass hall.
    # Rebuilt from the panorama of 2019: a white two-storey block, pale green hipped roof, a square clock tower over the middle
    # with its tiered cap and a spire. The columned porches are not drawn. Heights are estimates from that view.
    for r in D['b']:
        if D['bp'][r[3]].get('id') != 'w25387231': continue
        v = r[0][0]; m = len(v)//2; xs, ys = v[0::2], v[1::2]
        A = abs(sum(xs[i]*ys[(i + 1) % m] - xs[(i + 1) % m]*ys[i] for i in range(m)))/2
        r[10] = 'S'; r[5] = '#f4f2ea'; r[21] = 1; r[11] = 'nodormers'
        if A < 3:    r[1] = 19.0; r[9] = 0                                                      # OpenStreetMap's pole: hidden inside the tower, the spire is drawn on the tower instead
        elif A < 80: r[1] = 19.5; r[8] = 4.4; r[17] = 10.5; r[6] = '#4f5a55'; r[7] = -1; r[11] = 'nodormers,nochim,spire:7'      # the tower: blank up to the roof, then two tiers of windows
        elif r[1] <= 3.7: r[1] = 1.0; r[9] = 0; r[5] = '#cfcac0'; r[6] = '#cfcac0'             # the terrace on the south side
        else:
            r[1] = 9.6; r[8] = 4.3; r[17] = 4.9; r[6] = '#8fb39c'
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
