"""List the buildings the nightly review should look at next, with everything needed to picture each one.

usage: python3 tools/review/pick.py done.json [count] > candidates.json
done.json  a JSON list of the ids already on the review page (the ids in its "buildings" collection)
count      how many candidates to list (default 40: the review needs 15 completed and may have to skip some)

Order: Independence Avenue by house number first, then the other streets of the detailed area, nearest to the avenue first.
Each candidate: id, address (as in the data), title (English), name, floors (as drawn), rows (indexes into D.b), landmark
(true when the building is hand-modelled in landmarks.js), length (of the facade, m), view (map view code), near (near clip
for the render), pano (three panorama links: the standard standpoint first, then two further along the street)."""
import json, math, os, re, sys
from lib import ROOT

D = json.load(open(os.path.join(ROOT, 'minsk.json'), encoding='utf-8'))
M = D['meta']; AX = M['axis']; AVENUE = 'праспект Незалежнасці'
STREETS = {AVENUE: 'Independence Ave', 'вуліца Карла Маркса': 'Karla Marksa St', 'вуліца Валадарскага': 'Valadarskaha St', 'вуліца Леніна': 'Lenina St',
  'Камсамольская вуліца': 'Kamsamolskaya St', 'Ленінградская вуліца': 'Leninhradskaya St', 'вуліца Кірава': 'Kirava St', 'Інтэрнацыянальная вуліца': 'Internatsyanalnaya St',
  'вуліца Румянцава': 'Rumiantsava St', 'вуліца Энгельса': 'Enhelsa St', 'вуліца Кісялёва': 'Kisialiova St', 'вуліца Гарадскі Вал': 'Haradski Val St', 'вуліца Фрунзэ': 'Frunze St',
  'вуліца Свярдлова': 'Sviardlova St', 'Савецкая вуліца': 'Savetskaya St', 'вуліца Захарава': 'Zakharava St', 'вуліца Янкі Купалы': 'Yanki Kupaly St', 'вуліца Берсана': 'Bersana St',
  'Камуністычная вуліца': 'Kamunistychnaya St', 'Чырвонаармейская вуліца': 'Chyrvonaarmeiskaya St', 'Міхайлаўскі завулак': 'Mikhailauski Lane', 'Кастрычніцкая плошча': 'Kastrychnitskaya Sq',
  'вуліца Мяснікова': 'Miasnikova St'}
LAT = {'а': 'a', 'б': 'b', 'в': 'v', 'г': 'h', 'д': 'd', 'к': 'k', 'a': 'a'}

def inpoly(x, y, poly):
    c = False
    for i in range(len(poly)):
        x1, y1 = poly[i]; x2, y2 = poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1)*(y - y1)/(y2 - y1) + x1: c = not c
    return c
# the Asmolovka quarter (OpenStreetMap place=quarter), reviewed straight after the avenue
ASMOLOVKA = [[-558,791],[-414,719],[-390,706],[-346,681],[-343,681],[-302,654],[-274,635],[-264,626],[-252,618],[-246,619],[-170,720],
             [-127,778],[-127,781],[-208,838],[-294,896],[-306,902],[-477,972],[-482,971],[-558,798]]
# the two districts added on 17 December 2026 (tools/districts/new_areas.py): reviewed after Asmolovka, before the other streets
NORTH = [[[-347.5, 337.3], [-54.4, 175.2], [196.4, 624.7], [-96.7, 786.9]], [[-945.5, 496.7], [-420.5, 206.3], [-216.0, 573.0], [-741.0, 863.4]],
         [[-855.4, 104.2], [-273.5, -217.7], [-54.4, 175.2], [-636.2, 497.0]]]
NORTH_NOTE = ('District added on 17 December 2026 (tools/districts/north.py): colours and roofs are set, balconies and entrances are not. '
              'These fronts are 50 to 100 m long and the panorama car drives close, so one view shows a third of the building: take two or '
              'three overlapping views along the front before counting balconies or bays, and set them with balat@x/y:floor:W (see '
              'tools/districts/README.md for the tokens and for the older panorama years and the satellite picture when trees hide a house). '
              'The wall colours in the SPEC table of north.py marked src pano were checked; change them in that table, then run the script.')
METHOD = ('When summer leaves hide a house in the 2026 panorama, open the year button at the top right of the panorama (about 648, 27) and try '
          '2019 or 2010. For roofs and trees that no street shows, use tools/districts/satellite.py. Both are described in tools/districts/README.md.')
ASM_NOTE = ('Asmolovka ensemble (post-war two-storey houses, 1946-1950s): all share one design set by tools/districts/asmolovka.py '
            '(ochre stucco, quoins, gabled grey roof, lunette in each gable). Treat them as an ensemble: solve a shared feature once and apply it '
            'to every house it fits; correct what differs per house (colour, balconies, porches, roof shape) from its own panoramas.')
infocus = lambda x, y: any(inpoly(x, y, p) for p in M['focus'])
pts = lambda r: list(zip(r[0][0][0::2], r[0][0][1::2]))
along = lambda x, y: x*AX[0] + y*AX[1]
across = lambda x, y: -x*AX[1] + y*AX[0]
back = lambda al, ac: (al*AX[0] - ac*AX[1], al*AX[1] + ac*AX[0])
def pano(x, y, bearing):
    lon, lat = M['origin'][0] + x/M['kx'], M['origin'][1] + y/M['ky']
    return (f"https://yandex.com/maps/157/minsk/?panorama%5Bpoint%5D={lon:.6f}%2C{lat:.6f}&panorama%5Bdirection%5D={bearing % 360:.0f}%2C8"
            f"&panorama%5Bspan%5D=120%2C60&ll={lon:.6f}%2C{lat:.6f}&z=18")
towards = lambda sx, sy, tx, ty: math.degrees(math.atan2(tx - sx, ty - sy))

def clear_ahead(mx, my, nx, ny, own, limit=60):
    """How far the street runs in front of a facade: the distance from (mx, my) along the outward normal to the nearest other house."""
    best = limit
    for bi, r in enumerate(D['b']):
        if bi in own or (r[2] or 0) > 3: continue
        P = pts(r)
        if not P or abs(P[0][0] - mx) > 200 or abs(P[0][1] - my) > 200: continue
        for i in range(len(P)):
            (x1, y1), (x2, y2) = P[i], P[(i + 1) % len(P)]
            ex, ey = x2 - x1, y2 - y1; den = nx*ey - ny*ex
            if abs(den) < 1e-9: continue
            t = ((x1 - mx)*ey - (y1 - my)*ex)/den; s = ((x1 - mx)*ny - (y1 - my)*nx)/den
            if 0 <= s <= 1 and .5 < t < best: best = t
    return best

groups = {}
for bi, r in enumerate(D['b']):
    bp = D['bp'][r[3]]; a = bp.get('a')
    if a and ', ' in a: groups.setdefault(a, []).append(bi)
land = set(re.findall(r"id:\s*'([wrn]\d+)'", open(os.path.join(ROOT, 'landmarks.js'), encoding='utf-8').read()))

out = []
for a, rows in groups.items():
    street, num = a.rsplit(', ', 1) if a.startswith(AVENUE) else a.split(', ', 1)
    P = [p for bi in rows for p in pts(D['b'][bi])]
    if not any(infocus(sum(x for x, _ in pts(D['b'][bi]))/len(pts(D['b'][bi])), sum(y for _, y in pts(D['b'][bi]))/len(pts(D['b'][bi]))) for bi in rows): continue
    main = max(rows, key=lambda bi: D['b'][bi][16] or 0); r = D['b'][main]; bp = D['bp'][r[3]]
    n0 = int(re.match(r'\d+', num).group()) if re.match(r'\d+', num) else 0
    slug = ''.join(LAT.get(ch, ch) for ch in num.lower() if ch.isalnum()); slug = re.sub(r'[^0-9a-z]', '', slug)
    if street == AVENUE:
        cid = 'ni' + slug; als = [along(*p) for p in P]; acs = [across(*p) for p in P]; mid = (min(als) + max(als))/2
        odd = n0 % 2 == 1; fac = min(acs) if odd else max(acs); bearing = 318 if odd else 138; L = max(als) - min(als)
        tx, ty = back(mid, fac); dist = max(70, .95*L); near = dist - 38; st = 25 if odd else 55
        stand = [back(mid, st), back(mid + 35, st), back(mid - 35, st)]; key = (0, n0, slug)
    else:
        cid = bp.get('id') or ('row' + str(main)); V = pts(r); i = r[15] if isinstance(r[15], int) and 0 <= r[15] < len(V) else None
        if i is None: i = max(range(len(V)), key=lambda k: math.dist(V[k], V[(k + 1) % len(V)]))
        (x1, y1), (x2, y2) = V[i], V[(i + 1) % len(V)]; L = math.dist((x1, y1), (x2, y2)) or 1
        ux, uy = (x2 - x1)/L, (y2 - y1)/L; nx, ny = uy, -ux; cx, cy = sum(x for x, _ in V)/len(V), sum(y for _, y in V)/len(V)
        ts = [(x - x1)*ux + (y - y1)*uy for x, y in V]; tm = (min(ts) + max(ts))/2; L = max(ts) - min(ts)      # the whole front, not just the one wall segment
        tx, ty = x1 + ux*tm, y1 + uy*tm
        if (tx - cx)*nx + (ty - cy)*ny < 0: nx, ny = -nx, -ny
        clear = clear_ahead(tx, ty, nx, ny, set(rows)); bearing = math.degrees(math.atan2(-nx, -ny)) % 360
        dist = max(45, min(140, .95*L)); near = dist - max(8, min(38, clear - 2)); off = max(8, min(40, clear*.75))
        s0 = (tx + nx*off, ty + ny*off); stand = [s0, (s0[0] + ux*32, s0[1] + uy*32), (s0[0] - ux*32, s0[1] - uy*32)]
        # after the avenue comes Asmolovka, house by house along its streets, then every other street, nearest the avenue first
        asm = inpoly(cx, cy, ASMOLOVKA)
        north = any(inpoly(cx, cy, q) for q in NORTH)
        key = (1, 0, STREETS.get(street, street), n0, slug) if asm else (2, 0, STREETS.get(street, street), n0, slug) if north else (3, round(abs(across(tx, ty) - 41)/40), STREETS.get(street, street), n0, slug)
    eave, mh, fl = r[1] or 0, max(r[2] or 0, 0), r[8] or 3.3
    out.append((key, {'id': cid, 'address': a, 'title': (('No. ' + num.upper().replace(' К', ' k')) if street == AVENUE else STREETS.get(street, street) + ' ' + num), 'name': bp.get('n') or '',
        'north': street != AVENUE and any(inpoly(sum(x for x, _ in pts(r))/len(pts(r)), sum(y for _, y in pts(r))/len(pts(r)), q) for q in NORTH), 'hint': NORTH_NOTE if street != AVENUE and any(inpoly(sum(x for x, _ in pts(r))/len(pts(r)), sum(y for _, y in pts(r))/len(pts(r)), q) for q in NORTH) else '', 'asmolovka': street != AVENUE and inpoly(sum(x for x, _ in pts(r))/len(pts(r)), sum(y for _, y in pts(r))/len(pts(r)), ASMOLOVKA), 'ensemble': ASM_NOTE if street != AVENUE and inpoly(sum(x for x, _ in pts(r))/len(pts(r)), sum(y for _, y in pts(r))/len(pts(r)), ASMOLOVKA) else '', 'floors': max(1, round((eave - mh)/fl)), 'rows': rows, 'landmark': (bp.get('id') in land), 'length': round(L, 1),
        'view': f"v:{tx:.1f},{ty:.1f},{dist:.0f},{bearing:.0f},9", 'near': round(max(3, near), 1),
        'pano': [pano(x, y, bearing if k == 0 else towards(x, y, tx, ty)) for k, (x, y) in enumerate(stand)]}))

done = set(json.load(open(sys.argv[1]))) if len(sys.argv) > 1 else set()
count = int(sys.argv[2]) if len(sys.argv) > 2 else 40
todo = [c for _, c in sorted(out, key=lambda t: t[0]) if c['id'] not in done]
print(json.dumps({'method': METHOD, 'remaining': len(todo), 'remaining_in_the_new_districts': sum(1 for c in todo if c.get('north')), 'remaining_on_the_avenue': sum(1 for c in todo if c['id'].startswith('ni')), 'remaining_in_asmolovka': sum(1 for c in todo if c.get('asmolovka')), 'candidates': todo[:count]}, ensure_ascii=False, indent=1))
