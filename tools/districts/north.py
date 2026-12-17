"""The two districts north of the avenue that join Asmolovka, Victory Square and Independence Avenue into one detailed area:
  between: Kuibysheva to Victory Square, Kamunistychnaya to Kisialiova, with the Defence Ministry
  opera:   the opera on Trinity Hill, its park, the blocks between it and Asmolovka, and down past the Svislach to the avenue
(outlines in new_areas.py). Run from the repository root: python3 tools/districts/north.py. Safe to run again.
Method: README.md in this folder.

Sources (17 December 2026): Yandex panoramas of 2026 taken along every street (2023 and 2019 at the opera), and the Yandex satellite
picture for roof colours and trees. SPEC is keyed by OpenStreetMap way; 'pano' entries were seen from the street, 'sat' entries only
from above (their walls keep what the map already gave them)."""
import json, math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from new_areas import AREAS, P as ST
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); F = os.path.join(ROOT, 'minsk.json')
HERE = os.path.dirname(__file__)

RED, LIGHT, MID, DARK = '#b4553f', '#b7bdbf', '#8a9093', '#5f6569'      # roofs: red tiles or painted metal, new light metal, grey, dark flat
# wall, base (ground floor, with its height taken from the row), roof, tokens to add, floors (sets the eaves), src
SPEC = {
  # between Asmolovka and Victory Square
  'w609000303': dict(wall='#e6dabc', roof=LIGHT, add='pilasters', src='pano'),                       # Kamunistychnaya 18
  'w25431838':  dict(wall='#e6dabc', roof=LIGHT, add='pilasters', src='pano'),                       # Kamunistychnaya 16
  'w25431844':  dict(roof=LIGHT, src='pano'),                                                        # the tower house on the corner of Chyrvonaya (its salmon walls come from OpenStreetMap)
  'w25431835':  dict(wall='#d4b684', base='#c2a06c', roof=MID, add='rustic,balconies', tarch=1, src='pano'),  # Kamunistychnaya 10: arched top-floor windows
  'w25431855':  dict(wall='#e6b48e', roof=LIGHT, add='balconies', src='pano'),                       # Chyrvonaya 3
  'w25326632':  dict(wall='#e6dfc0', roof=DARK, add='pilasters', src='pano'),                        # Chyrvonaya 4, the state TV company
  'w25431846':  dict(wall='#e9e6dc', roof=LIGHT, add='balconies', src='pano'),                       # the corner of Chyrvonaya and Kisialiova
  'w25431847':  dict(wall='#cdbdb0', base='#8a4a44', roof=RED, add='rustic,balconies', src='pano'),  # Kisialiova 11
  'w607718461': dict(wall='#dc9f7a', base='#c98463', roof=RED, add='rustic,balconies', src='pano'),  # Kisialiova, the salmon house
  'w25431836':  dict(wall='#e4e2d7', roof=RED, add='balconies', src='pano'),                         # Kisialiova 10
  'w25326633':  dict(roof=RED, src='sat'),                                                           # Kisialiova 9, gymnasium No. 50
  'w25326637':  dict(wall='#e3e3df', roof=DARK, src='pano'),                                         # Kisialiova 17, new flats
  'w25326611':  dict(wall='#dedad0', roof=DARK, src='pano'),                                         # Kisialiova 21
  'w25326646':  dict(wall='#eadfb8', roof=DARK, src='pano'),                                         # Kisialiova 12, Horizont
  'w25326602':  dict(roof=MID, src='sat'),                                                           # Kuibysheva 12
  'r21588':     dict(wall='#efe9d2', roof=LIGHT, add='portico6,pilasters', src='pano'),              # the Defence Ministry: white columns on the Kamunistychnaya front
  # the opera's side
  'w25432464':  dict(wall='#dcae6e', base='#c2805c', roof=RED, add='rustic,balconies', src='pano'),  # the corner of Kamunistychnaya and Kuibysheva
  'w25432579':  dict(wall='#e0a660', base='#b5694a', roof=RED, add='rustic,balconies', src='pano'),  # Kamunistychnaya, south side
  'w25432598':  dict(wall='#e0a660', base='#b5694a', roof=RED, add='rustic,balconies', src='pano'),  # Chycheryna 4
  'w610765682': dict(wall='#e0a660', base='#b5694a', roof=RED, add='rustic,balconies', src='pano'),  # Chycheryna 2
  'w25432582':  dict(wall='#e8e4d8', roof=RED, add='balconies', src='pano'),                         # Pashkevich St, facing the opera
  'w25432603':  dict(wall='#e8e4d8', roof=RED, add='balconies', src='pano'),
  'w25432599':  dict(wall='#dcdcd4', roof=DARK, add='pilasters', src='pano'),                        # Chycheryna 5, the Academy of Music
  'w25327467':  dict(wall='#e6e6e0', roof=DARK, floors=5, add='rustic', src='pano'),                 # Kamunistychnaya 11
  'w25432595':  dict(wall='#ece8dc', roof=LIGHT, add='balconies,balustrade', shop=2, src='pano'),    # Bahdanovicha 8: arched shop windows, balconies in stacks
  'w25432565':  dict(wall='#ebe6d6', roof=LIGHT, add='balconies', src='pano'),                       # the corner of Bahdanovicha and Pashkevich
  'w35995647':  dict(wall='#e8dfb0', roof=LIGHT, add='balconies', src='pano'),                       # Pashkevich 5 (2019)
  'w25327461':  dict(wall='#d9d3bd', roof=LIGHT, src='pano'),                                        # Chycheryna 1
  'w25327450':  dict(wall='#e8dfb0', roof=LIGHT, add='balconies', src='pano'),                       # Pashkevich 3 (2019)
  'w25432596':  dict(wall='#ddd5bd', roof=LIGHT, add='balconies,pilasters', src='pano'),             # Chycheryna 3
  'w25327474':  dict(wall='#b5b1a3', roof=LIGHT, src='pano'),                                        # Kuibysheva 19, school
  'w25327476':  dict(wall='#a89f8c', base='#77705f', roof=LIGHT, add='rustic,pilasters', src='pano'),  # Bahdanovicha 29, college
  'w25432502':  dict(roof=LIGHT, src='sat'),
  'w536141671': dict(wall='#f1efe8', roof='#6b7074', src='pano'),                                    # Bahdanovicha 2, the hotel houses
  'w536141672': dict(wall='#f1efe8', roof='#6b7074', src='pano'),
  'w25327531':  dict(wall='#f1efe8', roof='#6b7074', src='pano'),
}
SPEC.update({
  'w1163667061': dict(wall='#d6c4a4', roof=DARK, src='pano'),                                        # Yanki Kupaly 27: the hotel's low podium (its tower is not in the data)
  'w25327551':   dict(wall='#d8c6a8', src='pano'),                                                   # Yanki Kupaly 25
  'w1452340533': dict(wall='#e6cf9a', roof=DARK, src='pano'),                                        # the cream house south of the river
})
OPERA = 'w25327478'; TOWER = 'w25431844'
OWN = ('pierporch', 'spire')

def inside(x, y, poly):
    c = False
    for i in range(len(poly)):
        x1, y1 = poly[i]; x2, y2 = poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1)*(y - y1)/(y2 - y1) + x1: c = not c
    return c

def main():
    D = json.load(open(F, encoding='utf-8'))
    first = [f for f in D['meta']['focus'] if not any(f == q for rs in AREAS.values() for q in rs)]
    for rs in AREAS.values():
        for q in rs:
            if q not in D['meta']['focus']: D['meta']['focus'].append(q)
    new = lambda x, y: any(inside(x, y, q) for rs in AREAS.values() for q in rs) and not any(inside(x, y, f) for f in first)
    n = 0
    for r in D['b']:
        bp = D['bp'][r[3]]; sp = SPEC.get(bp.get('id'))
        if not sp: continue
        if sp.get('wall'): r[5] = sp['wall']; r[21] = 1
        if sp.get('roof'): r[6] = sp['roof']
        if sp.get('floors'): r[1] = round((r[17] or 3.6) + (sp['floors'] - 1)*(r[8] or 3.4) + .4, 1)
        if sp.get('base'): r[13] = sp['base']; r[24] = r[17] or 4.0
        if 'tarch' in sp: r[20] = sp['tarch']
        if 'shop' in sp: r[19] = sp['shop']
        feats = [f for f in (r[11] or '').split(',') if f]
        for t in (sp.get('add') or '').split(','):
            if t and t not in feats: feats.append(t)
        r[11] = ','.join(feats); n += 1
    for r in D['b']:                                              # the tower house: its top part is a cream turret that ends in a spire
        if D['bp'][r[3]].get('id') == TOWER and 22 <= r[1] < 26:        # the octagonal stage of the turret carries the lantern and the spire
            r[5] = '#efe6d2'; r[6] = '#8a9093'; feats = [f for f in (r[11] or '').split(',') if f and f.split(':')[0] not in OWN]; r[11] = ','.join(feats + ['spire:12'])
    # The opera (1935-38, Langbard): OpenStreetMap already gives its stepped drum. From the panoramas of 2023 and 2019: light grey-white
    # stone, dark roofs, flat pilasters between tall windows on every tier, and a porch on square piers at the front (south-west, with
    # four bronze figures over it and broad steps down to the square) and at the stage end.
    parts = [(bi, r) for bi, r in enumerate(D['b']) if D['bp'][r[3]].get('id') == OPERA]
    if parts:
        pts = [(x, y) for bi, r in parts for x, y in zip(r[0][0][0::2], r[0][0][1::2])]
        cx = sum(p[0] for p in pts)/len(pts); cy = sum(p[1] for p in pts)/len(pts)
        ax, ay = -0.55, -0.835                                   # the building's axis, stage to front
        for bi, r in parts:
            r[5] = '#e6e5e0'; r[6] = '#6f757a'; r[21] = 1; r[10] = 'S'
            if r[1] - max(r[2], 0) >= 14: n_ = max(1, round((r[1] - max(r[2], 0))/7.5)); r[8] = round((r[1] - max(r[2], 0) - .6)/n_, 2); r[17] = r[8]   # tall windows: two storeys to a tier
            feats = [f for f in (r[11] or '').split(',') if f and f.split('@')[0] not in OWN]
            if 'pilasters' not in feats and r[1] >= 9: feats.append('pilasters')
            if r[1] >= 38: r[9] = 0; r[18] = 2.6                    # the top drum, the stage box and its towers are blank fluted walls: no windows, close-set pilasters
            if 'nodormers' not in feats: feats.append('nodormers')
            if 'nochim' not in feats: feats.append('nochim')
            r[11] = ','.join(feats)
        def far(sign, among):
            best = None
            for bi, r in among:
                v = r[0][0]
                for i in range(0, len(v), 2):
                    j = (i + 2) % len(v); mx, my = (v[i] + v[j])/2, (v[i + 1] + v[j + 1])/2
                    L = math.hypot(v[j] - v[i], v[j + 1] - v[i + 1]); d = sign*((mx - cx)*ax + (my - cy)*ay)
                    across = abs((v[j] - v[i])*ax + (v[j + 1] - v[i + 1])*ay)/max(L, .1)      # 0 = the edge lies square to the axis
                    if L > 8 and across < .35 and (best is None or d > best[0]): best = (d, bi, mx, my, L)
            return best
        front = far(1, parts); back = far(-1, parts)
        for tag, e, spec in (('front', front, ':{:.0f}:9:6:gfs'), ('back', back, ':{:.0f}:11:4')):
            if e:
                r = D['b'][e[1]]; W = min(e[4] - 1, 26)
                r[11] = (r[11] + ',' if r[11] else '') + f"pierporch@{e[2]:.1f}/{e[3]:.1f}" + spec.format(W)
    # lawns: the courtyards and embassy gardens are grass under trees; roads, yards and pavements draw over it
    for q in ([ST(5, 40), ST(330, 40), ST(330, 240), ST(5, 240)], [ST(-450, -200), ST(0, -200), ST(0, 35), ST(-450, 35)],
              [ST(-600, -150), ST(-450, -150), ST(-450, 290), ST(-600, 290)],
              [ST(-600, -420), ST(0, -420), ST(0, -200), ST(-600, -200)]):       # Trinity Hill round the opera: a park (its square and paths draw over it)
        lawn = [c for p in q for c in p]
        if [lawn] not in D['flat']['green']: D['flat']['green'].append([lawn])
    # the square in front of the opera: paved from the steps out to the fountain (panoramas of 2019 and 2023)
    if parts and front:
        fx, fy = front[2], front[3]; px, py = -ay, ax
        sq = [c for d, w in ((6, 40), (72, 40), (72, -40), (6, -40)) for c in (round(fx + ax*d + px*w, 1), round(fy + ay*d + py*w, 1))]
        if [sq] not in D['flat']['plaza']: D['flat']['plaza'].append([sq])
    # trees the satellite picture shows and OpenStreetMap lacks (north_trees.json, made with satellite.py trees)
    T = [tuple(p) for p in json.load(open(os.path.join(HERE, 'north_trees.json')))]; S = set(T)
    D['trees'] = [t for t in D['trees'] if (t[0], t[1]) not in S]
    rnd = random.Random(1935)
    for x, y in T: D['trees'].append([x, y, 0, 2 if rnd.random() < .08 else 0, 0])
    open(F, 'w', encoding='utf-8').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))
    print('buildings', n, 'opera parts', len(parts), 'trees', len(T), 'front', front and front[1:4], 'back', back and back[1:4])

if __name__ == '__main__': main()
