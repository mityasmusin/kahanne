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
