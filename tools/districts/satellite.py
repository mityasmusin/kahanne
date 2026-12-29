"""Read roofs and tree crowns off the Yandex satellite picture, lined up with the map.

How the pictures are taken (built-in browser on Mitya's Mac, see README.md): open
  https://yandex.com/maps/157/minsk/?l=sat&ll=<lon>%2C<lat>&z=18
wait 5 s, click the side-panel arrow at (343, 24) to collapse the panel, wait 2 s, take a full 800x600 screenshot.
The centre of that screenshot is the <lon>,<lat> asked for (collapsing the panel moves the address, not the picture).
At z=18 the picture holds 2.23 pixels per metre; the top 60 and right 60 pixels carry Yandex's buttons.
The fit was checked against the building outlines of Asmolovka (December 2026): within about 1 m.

  python3 satellite.py plan x0 y0 x1 y1                -> tile centres (lon, lat) that cover a box in map metres
  python3 satellite.py mosaic tiles.json out_dir        -> out_dir/mosaic.png + geo.json  (tiles.json: [[lon, lat, file], ...])
  python3 satellite.py overlay out_dir x0 y0 x1 y1 zoom out.png   -> the picture with the map's outlines and addresses
  python3 satellite.py sheet out_dir rows.json prefix   -> a roof close-up of every building in rows.json (indexes into D.b)
  python3 satellite.py trees out_dir area.json out.json [share [haze]] -> a point under every tree crown inside the polygons of area.json
                                                           (share: how much of the ground within 3 m must be crown, default 0.6; 0.35 for dark firs;
                                                           a fifth argument R,G,B is the haze to take off a blue, hazy picture: its darkest pixels),
                                                           off houses, roads and paths (loose 8 m grid)
  python3 satellite.py treesg out_dir area.json out.json [share]   -> the same by another rule, for a picture with a blue cast and long shadows

Another window (29 December 2026): the browser pane had grown to 1211 x 908 and drew the picture larger. Then the side-panel arrow is
at (520, 36), the screenshot is the whole pane, and the tool is run with SAT_PPM=3.14 SAT_VIEW=1211,908,622,458 (pixels per metre; the
pane's width and height and the pixel where the asked point lies), found by laying the market hall's outline over its roof.
Mind that roofs lean about 0.4 of their height to the north-west in these pictures: only the ground lines up with the map.
Map metres: x east, y north from lon 27.569740, lat 53.906078 (65579.8 m per degree of lon, 110574 per degree of lat)."""
import json, math, os, random, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PPM = float(os.environ.get('SAT_PPM', 2.23))
VIEW = [float(v) for v in os.environ.get('SAT_VIEW', '800,600,399,290').split(',')]   # the screenshot's width and height, and the pixel where the asked point lies
xy = lambda lon, lat: ((lon - 27.569740)*65579.8, (lat - 53.906078)*110574)
ll = lambda x, y: (27.569740 + x/65579.8, 53.906078 + y/110574)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def inside(x, y, poly):
    c = False
    for i in range(len(poly)):
        x1, y1 = poly[i]; x2, y2 = poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1)*(y - y1)/(y2 - y1) + x1: c = not c
    return c
def seg_d(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay; L2 = dx*dx + dy*dy or 1; t = max(0, min(1, ((px - ax)*dx + (py - ay)*dy)/L2))
    return math.hypot(px - ax - dx*t, py - ay - dy*t)
def load(): return json.load(open(os.path.join(ROOT, 'minsk.json'), encoding='utf-8'))

def plan(x0, y0, x1, y1):
    out = []; y = y1 - 100
    while y > y0 - 100:
        x = x0 + 140
        while x < x1 + 140: out.append([round(v, 6) for v in ll(x, y)]); x += 280
        y -= 200
    print(json.dumps(out))

def mosaic(tiles, od):
    os.makedirs(od, exist_ok=True)
    VW, VH, CX, CY = VIEW
    cs = [xy(lon, lat) for lon, lat, f in tiles]
    X0 = min(c[0] for c in cs) - CX/PPM; Y1 = max(c[1] for c in cs) + CY/PPM
    W = int((max(c[0] for c in cs) + (VW - CX)/PPM - X0)*PPM); H = int((Y1 - min(c[1] for c in cs) + (VH - CY)/PPM)*PPM)
    M = Image.new('RGB', (W, H))
    for (lon, lat, f), (cx, cy) in zip(tiles, cs):
        im = Image.open(f if os.path.isabs(f) else os.path.join(od, f)).convert('RGB').crop((0, 70, int(VW) - 70, int(VH) - 18))   # without Yandex's buttons and the scale bar
        M.paste(im, (round((cx - X0)*PPM - CX), round((Y1 - cy)*PPM - CY + 70)))
    M.save(os.path.join(od, 'mosaic.png')); json.dump({'X0': X0, 'Y1': Y1, 'PPM': PPM}, open(os.path.join(od, 'geo.json'), 'w'))
    print('mosaic', M.size)

def overlay(od, x0, y0, x1, y1, zoom, out):
    g = json.load(open(os.path.join(od, 'geo.json'))); X0, Y1 = g['X0'], g['Y1']; D = load()
    M = Image.open(os.path.join(od, 'mosaic.png'))
    im = M.crop(tuple(round(v) for v in ((x0 - X0)*PPM, (Y1 - y1)*PPM, (x1 - X0)*PPM, (Y1 - y0)*PPM)))
    im = im.resize((round(im.width*zoom), round(im.height*zoom)), Image.LANCZOS); d = ImageDraw.Draw(im); F = ImageFont.truetype(FONT, 13)
    T = lambda x, y: ((x - x0)*PPM*zoom, (y1 - y)*PPM*zoom)
    for bi, r in enumerate(D['b']):
        v = r[0][0]; m = len(v)//2; cx, cy = sum(v[0::2])/m, sum(v[1::2])/m
        if not (x0 - 20 < cx < x1 + 20 and y0 - 20 < cy < y1 + 20): continue
        d.line([T(x, y) for x, y in zip(v[0::2], v[1::2])] + [T(v[0], v[1])], fill=(255, 60, 60), width=1)
        a = (D['bp'][r[3]].get('a') or '').split(', ')[-1]
        d.text(T(cx - 6, cy + 2), f"{a} {bi}", fill=(255, 255, 0), font=F, stroke_width=2, stroke_fill=(0, 0, 0))
    im.save(out); print(out, im.size)

def sheet(od, rows, prefix):
    g = json.load(open(os.path.join(od, 'geo.json'))); X0, Y1 = g['X0'], g['Y1']; D = load(); M = Image.open(os.path.join(od, 'mosaic.png'))
    F = ImageFont.truetype(FONT, 15); C = 340
    for s in range(0, len(rows), 12):
        sh = Image.new('RGB', (4*C, 3*C))
        for k, bi in enumerate(rows[s:s + 12]):
            r = D['b'][bi]; v = r[0][0]; m = len(v)//2; cx, cy = sum(v[0::2])/m, sum(v[1::2])/m
            half = max(24, max(math.hypot(x - cx, y - cy) for x, y in zip(v[0::2], v[1::2])) + 6)
            im = M.crop(tuple(round(q) for q in ((cx - half - X0)*PPM, (Y1 - cy - half)*PPM, (cx + half - X0)*PPM, (Y1 - cy + half)*PPM)))
            im = ImageEnhance.Contrast(im.resize((C, C), Image.BICUBIC)).enhance(1.25); d = ImageDraw.Draw(im); z = C/(2*half)
            for x, y in zip(v[0::2], v[1::2]): px, py = (x - cx + half)*z, (cy + half - y)*z; d.ellipse((px - 3, py - 3, px + 3, py + 3), outline=(255, 50, 50))
            a = (D['bp'][r[3]].get('a') or '?'); d.text((5, 4), f"{a} [{bi}]", fill=(255, 255, 0), font=F, stroke_width=2, stroke_fill=(0, 0, 0))
            sh.paste(im, ((k % 4)*C, (k//4)*C))
        sh.save(f'{prefix}{s//12}.png'); print(f'{prefix}{s//12}.png')

def trees(od, polys, out, grid=8.2, share=.6, haze=None):
    """A point under every tree crown. Crowns are told from lawn, roofs and asphalt by colour (green clearly above red, at least
    as green as blue, not bright); a point is kept where 60 % of the ground within about 3 m is crown."""
    import numpy as np
    g = json.load(open(os.path.join(od, 'geo.json'))); X0, Y1 = g['X0'], g['Y1']; D = load()
    a = np.asarray(Image.open(os.path.join(od, 'mosaic.png')).convert('RGB').filter(ImageFilter.GaussianBlur(1.2))).astype(np.int16)
    R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    if haze:                                                   # a hazy picture (blue cast): take the haze off first, then crowns are the dark pixels that are not blue shadow
        R, G, B = R - haze[0], G - haze[1], B - haze[2]
        can = (G - R >= 3) & (G - B >= -6) & (G < 62) & (G > 6)
    else: can = (G - R >= 6) & (G - B >= 0) & (G < 124)
    can = np.asarray(Image.fromarray((can*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    frac = np.asarray(Image.fromarray((can*255).astype(np.uint8)).filter(ImageFilter.BoxBlur(6))).astype(np.float32)/255
    xs = [p[0] for q in polys for p in q]; ys = [p[1] for q in polys for p in q]
    bx0, bx1, by0, by1 = min(xs) - 60, max(xs) + 60, min(ys) - 60, max(ys) + 60
    foot = [list(zip(r[0][0][0::2], r[0][0][1::2])) for r in D['b'] if bx0 < r[0][0][0] < bx1 and by0 < r[0][0][1] < by1]
    hard = [p for k in ('road_service', 'road_major', 'road_minor', 'plaza', 'road_path', 'water') for p in D['flat'].get(k, [])
            if any(bx0 < x < bx1 and by0 < y < by1 for x, y in zip(p[0][0::2], p[0][1::2]))]
    flat = lambda x, y, rg: inside(x, y, list(zip(rg[0::2], rg[1::2])))
    on_hard = lambda x, y: any(flat(x, y, p[0]) and not any(flat(x, y, h) for h in p[1:]) for p in hard)
    rnd = random.Random(1947); T = []; cx0, cy0 = (bx0 + bx1)/2, (by0 + by1)/2
    n = int(max(bx1 - bx0, by1 - by0)/grid) + 2
    for j in range(-n, n):
        for i in range(-n, n):
            x = cx0 + (i + (.5 if j % 2 else 0))*grid + rnd.uniform(-2, 2); y = cy0 + j*grid*.87 + rnd.uniform(-2, 2)
            if not any(inside(x, y, q) for q in polys): continue
            px, py = int((x - X0)*PPM), int((Y1 - y)*PPM)
            if not (0 <= px < frac.shape[1] and 0 <= py < frac.shape[0]) or frac[py, px] < share: continue
            if any(abs(f[0][0] - x) < 80 and abs(f[0][1] - y) < 80 and (inside(x, y, f) or min(seg_d(x, y, *f[k], *f[(k + 1) % len(f)]) for k in range(len(f))) < 3.2) for f in foot): continue
            if any(on_hard(x + dx, y + dy) for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))): continue
            T.append([round(x, 1), round(y, 1)])
    json.dump(T, open(out, 'w')); print('trees', len(T))

def trees_g(od, polys, out, grid=8.2, share=.6, T=4.5, gmax=140, gmin=62):
    """The same for a picture with a blue cast and long shadows (the pictures of December 2026 over Kamarouka): a crown is where green
    stands T above the mean of red and blue and 9 above red, and is neither bright (lawn in the sun) nor near black. Points on hard
    ground, within 3.2 m of a house or within 5.5 m of a tree already in the data are left out. Lawn in shade still passes: look at
    the result over the picture and name the lawns to leave out in the district's script."""
    import numpy as np
    from shapely.geometry import Polygon, Point
    from shapely.ops import unary_union
    from shapely.prepared import prep
    g = json.load(open(os.path.join(od, 'geo.json'))); X0, Y1, ppm = g['X0'], g['Y1'], g['PPM']; D = load()
    a = np.asarray(Image.open(os.path.join(od, 'mosaic.png')).convert('RGB').filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)
    R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    can = (G - (R + B)/2 >= T) & (G - R >= 9) & (G < gmax) & (G > gmin)
    can = np.asarray(Image.fromarray((can*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7))) > 127
    frac = np.asarray(Image.fromarray((can*255).astype(np.uint8)).filter(ImageFilter.BoxBlur(8))).astype(np.float32)/255
    xs = [p[0] for q in polys for p in q]; ys = [p[1] for q in polys for p in q]
    bx0, bx1, by0, by1 = min(xs) - 60, max(xs) + 60, min(ys) - 60, max(ys) + 60
    foot = [list(zip(r[0][0][0::2], r[0][0][1::2])) for r in D['b'] if bx0 < r[0][0][0] < bx1 and by0 < r[0][0][1] < by1]
    hard = [p for k in ('road_service', 'road_major', 'road_minor', 'plaza', 'road_path', 'water') for p in D['flat'].get(k, [])
            if any(bx0 < x < bx1 and by0 < y < by1 for x, y in zip(p[0][0::2], p[0][1::2]))]
    def poly(p):
        try: return Polygon(list(zip(p[0][0::2], p[0][1::2])), [list(zip(h[0::2], h[1::2])) for h in p[1:]]).buffer(0)
        except Exception: return None
    Hd = prep(unary_union([q for q in map(poly, hard) if q is not None and not q.is_empty]).buffer(.8))
    Fp = prep(unary_union([Polygon(f).buffer(0) for f in foot if len(f) >= 3]).buffer(3.2))
    A = prep(unary_union([Polygon(q).buffer(0) for q in polys]))
    cell = {}
    for t in D['trees']:
        if bx0 < t[0] < bx1 and by0 < t[1] < by1: cell.setdefault((int(t[0]//6), int(t[1]//6)), []).append((t[0], t[1]))
    near = lambda x, y: any(math.dist((x, y), o) < 5.5 for i in (-1, 0, 1) for j in (-1, 0, 1) for o in cell.get((int(x//6) + i, int(y//6) + j), []))
    rnd = random.Random(1947); T_ = []; cx0, cy0 = (bx0 + bx1)/2, (by0 + by1)/2
    n = int(max(bx1 - bx0, by1 - by0)/grid) + 2
    for j in range(-n, n):
        for i in range(-n, n):
            x = cx0 + (i + (.5 if j % 2 else 0))*grid + rnd.uniform(-2, 2); y = cy0 + j*grid*.87 + rnd.uniform(-2, 2); pt = Point(x, y)
            if not A.contains(pt): continue
            px, py = int((x - X0)*ppm), int((Y1 - y)*ppm)
            if not (0 <= px < frac.shape[1] and 0 <= py < frac.shape[0]) or frac[py, px] < share: continue
            if Fp.contains(pt) or Hd.contains(pt) or near(x, y): continue
            T_.append([round(x, 1), round(y, 1)])
    json.dump(T_, open(out, 'w')); print('trees', len(T_))

if __name__ == '__main__':
    c, a = sys.argv[1], sys.argv[2:]
    if c == 'plan': plan(*map(float, a))
    elif c == 'mosaic': mosaic(json.load(open(a[0])), a[1])
    elif c == 'overlay': overlay(a[0], *map(float, a[1:6]), a[6])
    elif c == 'sheet': sheet(a[0], json.load(open(a[1])), a[2])
    elif c == 'treesg': trees_g(a[0], json.load(open(a[1])), a[2], share=float(a[3]) if len(a) > 3 else .6)
    elif c == 'trees': trees(a[0], json.load(open(a[1])), a[2], share=float(a[3]) if len(a) > 3 else .6, haze=[float(v) for v in a[4].split(',')] if len(a) > 4 else None)
