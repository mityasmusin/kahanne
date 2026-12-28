# Independence Avenue, Minsk, in 3D

An interactive 3D map of central Minsk along Independence Avenue, built from OpenStreetMap data with Three.js.
Belarusian by default, with Russian and English; four seasons and several visual styles.

This is a plain static site: no build step. `index.html` is the entry point, the `*.js` files are ES modules
it imports, and `minsk.json` holds the map geometry. Three.js and the fonts load from public CDNs.

## Run locally

Opening the file directly will not work (browsers block module imports from `file://`). Serve the folder instead:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy (Cloudflare Workers, static assets)

Connected to Cloudflare through Git (Workers Builds). `wrangler.jsonc` tells Cloudflare to serve this
folder as static files; `.assetsignore` keeps the README and config files from being published.

- Build command: (empty)
- Deploy command: `npx wrangler deploy`

Every push to `main` redeploys the site.

Map data © OpenStreetMap contributors (ODbL).

## What is new, and what is being built

`news.js` is the map's diary: one entry per district, feature or big fix, newest first, with the view to fly to. The "New"
button over the map lists it, and a returning visitor is told what came since their last visit. Add a line there whenever
something opens. `BUILDING` in the same file is the district under construction: tower cranes stand on it until it is done.

## Transport, sounds, postcards

`routes.js` runs trolleybus 22 and bus 100 on their real routes to a timetable kept by Minsk's clock; any vehicle can be
boarded with a click. `sound.js` makes the sounds of the street with the browser's own synthesis (nothing to download).
The camera button makes a postcard of the current view.


## Whole-city test (branch `citywide-test` only)

`city.js` adds everything inside Minsk's boundary beyond the detailed centre, about 55,000 buildings from OpenStreetMap,
loaded a square kilometre at a time. All of it is plain grey massing except one building type made properly and applied
to every building of its kind: the 9-storey slab block (about 2,000 of them), with entrances where OpenStreetMap has them.
`const CITY_ON` at the top of the script in `index.html` switches the layer; with it off the page is the live map.

The tiles in `city/` are made by two scripts (they need `pip install osmium shapely`):

```sh
python3 -I tools/city/extract.py Minsk.osm.pbf work_dir     # the extract: download.bbbike.org/osm/bbbike/Minsk/
python3 -I tools/city/build.py work_dir                     # writes city/index.json and city/t_X_Y.json
```

Known limits of the test: outside the centre the ground is level (no elevation data yet), there are no trees, lamps,
traffic or people out there, city buildings cannot be clicked, and OpenStreetMap does not say which 9-storey blocks are
panel and which are brick. Colour schemes were checked on street panoramas for Serabranka, Uruchcha and Malinauka only.
