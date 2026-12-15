"""Shared helpers for the nightly building review: open the map from the repo's own files in a headless browser.

The page asks for three.js from a CDN that the workspace cannot reach, so those requests are answered from a copy
fetched once with npm (kept in tools/review/.vendor, which git ignores). Web fonts are simply skipped."""
import glob, os, subprocess, tarfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))          # the site is the repository root
VEN = os.path.join(HERE, '.vendor')
UI_OFF = '#top,#nav,#places,#help,#attr,#card,#toast,#labels,#now,#tm{display:none!important}'
MIME = {'.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png'}

def three():
    p = os.path.join(VEN, 'package')
    if not os.path.exists(os.path.join(p, 'build', 'three.module.min.js')):
        os.makedirs(VEN, exist_ok=True)
        subprocess.run(['npm', 'pack', 'three@0.170.0', '--silent'], cwd=VEN, check=True)
        with tarfile.open(os.path.join(VEN, 'three-0.170.0.tgz')) as t: t.extractall(VEN)
    return p

def chrome():
    for c in [os.environ.get('CHROME'), '/usr/bin/google-chrome', *sorted(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'))]:
        if c and os.path.exists(c): return c
    return None                                                   # let Playwright use its own

async def open_map(p, site=ROOT, w=1280, h=720):
    """Returns (browser, page, logs). logs collects console errors and uncaught page errors."""
    ven = three()
    b = await p.chromium.launch(executable_path=chrome(), args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = await b.new_page(viewport={'width': w, 'height': h}); logs = []
    pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and logs.append('console: ' + m.text))
    pg.on('pageerror', lambda e: logs.append('uncaught: ' + str(e)))
    async def lib(route): await route.fulfill(path=os.path.join(ven, route.request.url.split('three@0.170.0/')[1]), content_type='application/javascript')
    async def local(route):
        fp = os.path.join(site, (route.request.url.split('local.test/')[1] or 'index.html').split('?')[0].split('#')[0])
        if not os.path.isfile(fp): return await route.fulfill(status=404, body='')
        await route.fulfill(path=fp, content_type=MIME.get(os.path.splitext(fp)[1], 'application/octet-stream'))
    await pg.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', lib)
    await pg.route('https://local.test/**', local)
    await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort()); await pg.route('https://fonts.gstatic.com/**', lambda r: r.abort())
    # no opening flyover, no "right now" mode (it would render the middle of the night), no first-use hints
    await pg.add_init_script("try{for(const [k,v] of [['tourSeen1','1'],['live','0'],['pinHint','1'],['walkHint2','9']])localStorage.setItem(k,v)}catch(e){}")
    await pg.goto('https://local.test/index.html')
    await pg.wait_for_function('window.MinskMap', timeout=240000)
    return b, pg, logs
