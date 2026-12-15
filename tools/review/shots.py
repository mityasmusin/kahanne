"""Render map views to JPEG files: the "before" and "after" pictures of the nightly building review.

usage: python3 tools/review/shots.py shots.json [site_dir]
shots.json: [{"out": "/abs/ni25-before.jpg", "view": "v:X,Y,DIST,BEARING,9", "near": 34}, ...]
  view  a view code as the map's own share links use (centre x, y in metres, distance, compass bearing the camera looks along, tilt)
  near  optional near clipping distance in metres: everything closer to the camera is cut away, which removes the houses
        standing between the camera and the facade
Every picture is a summer day with the interface, trees, traffic and people hidden, 960 x 420 px. The same view code
gives the same framing every time, so a before and an after picture line up exactly."""
import asyncio, io, json, sys
from playwright.async_api import async_playwright
from PIL import Image
from lib import open_map, ROOT, UI_OFF

async def main():
    shots = json.load(open(sys.argv[1])); site = sys.argv[2] if len(sys.argv) > 2 else ROOT
    async with async_playwright() as p:
        b, pg, logs = await open_map(p, site)
        await pg.add_style_tag(content=UI_OFF)
        await pg.evaluate("""() => { const M = MinskMap; M.setStyle('cartoon'); M.setSeason('summer');
            for (const k of ['trees','traffic','figures','residents','cafes','snowfall','pins','streets']) M.setLayer(k, false); }""")
        await pg.wait_for_timeout(1500)
        for s in shots:
            await pg.evaluate("v => { MinskMap.camera.near = 3; MinskMap.camera.updateProjectionMatrix(); MinskMap.goCode(v); }", s['view'])
            await pg.wait_for_timeout(4000)
            if s.get('near'):
                await pg.evaluate("n => { MinskMap.camera.near = Math.max(3, n); MinskMap.camera.updateProjectionMatrix(); }", s['near'])
            await pg.wait_for_timeout(3000)
            im = Image.open(io.BytesIO(await pg.screenshot(type='jpeg', quality=92))).convert('RGB')
            im = im.resize((960, round(im.height*960/im.width)), Image.LANCZOS).crop((0, 0, 960, 420))
            im.save(s['out'], quality=86); print('saved', s['out'])
        await pg.evaluate("() => { MinskMap.camera.near = 3; MinskMap.camera.updateProjectionMatrix(); }")
        if logs: print('PAGE ERRORS:\n' + '\n'.join(logs[:20])); await b.close(); sys.exit(1)
        await b.close()
asyncio.run(main())
