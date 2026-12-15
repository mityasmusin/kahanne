"""The check that must pass before the map is published: the page loads from the repo's files, and every style in
every season, the colouring modes and the layer switches all run without a single error.

usage: python3 tools/review/check.py [site_dir]      prints CHECK OK (exit 0) or the errors (exit 1)"""
import asyncio, sys
from playwright.async_api import async_playwright
from lib import open_map, ROOT

CYCLE = """(async () => { const M = window.MinskMap, wait = ms => new Promise(r => setTimeout(r, ms)); let n = 0;
  for (const st of ['cartoon','paint','real','map','night','paper']) for (const se of ['winter','spring','summer','autumn']){ M.setStyle(st); M.setSeason(se); await wait(400); n++; }
  M.setMode('height'); await wait(300); M.setMode('year'); M.setMode('style');
  for (const k of ['trees','traffic','snowfall','pins','streets','shadows']){ M.setLayer(k, false); await wait(150); M.setLayer(k, true); }
  M.setStyle('cartoon'); M.setSeason('winter'); M.goCode('v:-940,-822,300,48,30'); await wait(2500);
  return n; })()"""

async def main():
    site = sys.argv[1] if len(sys.argv) > 1 else ROOT
    async with async_playwright() as p:
        try: b, pg, logs = await open_map(p, site)
        except Exception as e: print('CHECK FAILED: the page did not start:', str(e)[:300]); sys.exit(1)
        n = await pg.evaluate(CYCLE); await b.close()
        if logs or n != 24: print('CHECK FAILED\n' + '\n'.join(logs[:30])); sys.exit(1)
        print('CHECK OK')
asyncio.run(main())
