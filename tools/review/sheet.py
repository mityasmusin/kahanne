"""Put the night's buildings on one picture: for each, the street panorama, the map before and the map after, side by side.

usage: python3 tools/review/sheet.py rows.json out.jpg
rows.json: [{"title": "No. 25, Palace of Culture", "note": "what changed, in a few words", "pano": "/abs/a.jpg", "before": "/abs/b.jpg", "after": "/abs/c.jpg"}, ...]
A missing or unreadable picture leaves a grey cell. More than 8 rows are split over several files: out.jpg, out-2.jpg, ..."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

W, H, PAD, HEAD = 560, 245, 6, 34
def font(size):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, size)
    return ImageFont.load_default()
def cell(path):
    try: im = Image.open(path).convert('RGB')
    except Exception: return Image.new('RGB', (W, H), (205, 205, 205))
    s = max(W/im.width, H/im.height); im = im.resize((round(im.width*s), round(im.height*s)), Image.LANCZOS)
    x, y = (im.width - W)//2, 0; return im.crop((x, y, x + W, y + H))

rows = json.load(open(sys.argv[1])); out = sys.argv[2]; per = 8; f1, f2 = font(17), font(13)
for page in range(0, len(rows), per):
    part = rows[page:page + per]; sheet = Image.new('RGB', (3*W + 4*PAD, len(part)*(H + HEAD + PAD) + PAD), (247, 245, 241)); d = ImageDraw.Draw(sheet)
    for k, r in enumerate(part):
        y = PAD + k*(H + HEAD + PAD)
        d.text((PAD + 2, y + 2), r.get('title', ''), font=f1, fill=(27, 29, 34))
        tw = d.textlength(r.get('title', ''), font=f1); d.text((PAD + 14 + tw, y + 6), (r.get('note') or '')[:150], font=f2, fill=(93, 96, 104))
        for i, (key, cap) in enumerate([('pano', 'Street panorama'), ('before', 'Map before'), ('after', 'Map after')]):
            x = PAD + i*(W + PAD); sheet.paste(cell(r.get(key) or ''), (x, y + HEAD - 8))
            cw = d.textlength(cap, font=f2); d.rectangle((x + 6, y + HEAD - 2, x + 16 + cw, y + HEAD + 18), fill=(20, 22, 28)); d.text((x + 11, y + HEAD), cap, font=f2, fill=(255, 255, 255))
    name = out if page == 0 else out.replace('.jpg', f'-{page//per + 1}.jpg'); sheet.save(name, quality=85); print('saved', name)
