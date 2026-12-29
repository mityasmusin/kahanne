# Bringing a new district into the detailed map

How Asmolovka was done (17 December 2026), written down so the next district follows the same steps whichever model or
session does it. `asmolovka.py` is the worked example; `satellite.py` holds the satellite tools.

## 1. Scope

- Draw the district as one or more rectangles on its own street grid and add them to `D.meta.focus` (four corners each:
  A, the corner next to it along one axis, the opposite corner, the corner next to A along the other axis). Inside a
  rectangle every building gets full detail and can be walked; outside it buildings are grey massing and trees are dropped.
- Make the rectangles touch the detailed areas already there, so there is no grey gap to cross.
- Count what falls inside: building parts by type, landmarks (`her`, `wp`, a name), mapped trees. This decides the work.
- The district's script rewrites `minsk.json` and must be safe to run again (it is run again after every correction).

## 2. Look at every building, and say where each fact came from

Three sources, in this order. Every fact in the per-building table records which one it rests on.

1. **Street panoramas of 2026** (Yandex, built-in browser on Mitya's Mac):
   `https://yandex.com/maps/157/minsk/?l=stv%2Csta&ll=LON%2CLAT&panorama%5Bdirection%5D=AZ%2C8&panorama%5Bfull%5D=true&panorama%5Bpoint%5D=LON%2CLAT&panorama%5Bspan%5D=120%2C60&z=18`
   Wait 5 s, then capture with the computer tool's `zoom` on region [0, 0, 800, 420]. Walk every street of the district
   with standpoints every 30 to 40 m, both directions, and photograph every building that faces a street. Note colour,
   floors, roof shape, balconies (kind and position), entrances, ground-floor shops, anything that makes the house itself.
2. **Older panoramas** when summer leaves hide a house in 2026. The year button is at the top right (about (648, 27) in
   an 800x600 pane); it lists the years held for that spot (for Asmolovka 2026, 2023, 2019, 2014, 2010). Spring 2019 and
   autumn 2010 often show what 2026 hides. Read the list each time: its rows move with the number of years.
   A house can have changed since: prefer the newest year that shows it, and say which year.
3. **The satellite picture** for whatever no street reaches (courtyards): roof shape (hipped or gabled, cross gables,
   dormers), and where the trees are. See `satellite.py` for how to take the pictures; `plan` lists the tile centres,
   `mosaic` stitches them in map metres, `overlay` draws the map's outlines over them, `sheet` makes a roof close-up
   of every building, `trees` puts a point under every crown. The satellite shows roofs only: wall colours and balconies
   of houses seen only from above are not known, and the report must say so.

Never fill a gap with an invented detail. Where nothing shows a house, it keeps the district's shared look and the
report lists it.

## 3. Draw it

- Houses built as a set (Asmolovka's post-war two-storey houses) share one design in the district script; a table keyed
  by OpenStreetMap way (`SPEC` in `asmolovka.py`) gives each house what differs: colours, roof (gabled or hipped), cross
  gable, dormers, balconies, street door, window spacing, and `cam` (where its panorama stands) so features go on the
  wall the panorama shows.
- Bigger or one-off buildings are corrected one by one the way the nightly review does (`tools/review/README.md`):
  row values first, then existing feature tokens, then a new general token in `details.js`.
- Tokens made for Asmolovka, usable anywhere: `quoins`, `lunette`, `fronton@x/y:W:w|p`, `walldormer@x/y`,
  `balat@x/y:floor:W:b|s` (white balusters, solid panel; none = iron), `housedoor@x/y`, `nodormers`.
  A new token must be general, drawn through the shared builder `B` with the right role, and its name must not clash
  with an existing one (`grep "all('name')" details.js` first: `porch` was already taken).
- Trees: OpenStreetMap often maps none in residential courtyards. Use `satellite.py trees`, plus the street rows the
  panoramas show. Keep the open lawns open.

## 4. Check, publish, report

- Render every street-facing building from its panorama's standpoint (`/tmp/perf/life.py`, view `[x, y, h, dist,
  bearing, elev]`) and put panorama and render side by side. Fix what differs, render again.
- `python3 tools/review/check.py` must print CHECK OK.
- Publish `minsk.json` and `details.js` to the map artifact, commit and push (Cloudflare redeploys kahanne.one), wait
  for the deploy check.
- Report: what changed, a before/after picture, and plainly which buildings rest on a guess and why.
- Writing style: never the long dash (U+2014), anywhere.

## 5. Things built by hand: say where every number comes from (Kamarouka, 23 December 2026)

When a landmark or a monument is modelled by hand, keep a list of its facts beside the district script
(`kamarouka_facts.json`): every named measure, every colour, every placement and every fact written in a card, each with
its source and its kind (`osm`, `pano`, `photo`, `text`, or `estimate` for what was only read off a picture by
proportion). `check_facts.py` compares that list with the code and with the map data and fails on anything that is in
one and not in the other, on a model that does not stand on the OpenStreetMap geometry it claims, and on any use of
chance. Run it with `check.py` before publishing. Then give the pictures to an inspector agent (`tools/review/INSPECTOR.md`)
together with the list, and let it grade both the models and the list against the reference pictures.
Reference pictures are looked at, never stored in the repository: the list keeps the panorama points and the searches.

## 6. A second pass over a new area (Kamarouka, 29 December 2026)

A new area that only has the map's automatic detail looks like a sketch: houses in the default colours, no trees, grass
running straight up to the walls. Before calling it done:

- Walk every street in the panoramas and give each house its line in `SPEC` (wall, ground floor, roof, style class,
  features), marking `pano` or `sat`. A house whose walls were seen from no street keeps a plain pale wall and says so.
- A free-standing block (a car park, a tower, a pavilion) needs `face='all'`: band windows, balconies and shop fronts
  are drawn on street fronts only, and the map knows a street front only where a road runs by.
- Open structures have their own features: the market rows are `vaults:N` over a low line of glazed stalls.
- Modern blocks are bands, not window grids: `floorband:A-B:d` (open decks of a car park, the balcony rings of a tower),
  `:g` and `:k` (one sheet of blue or black glass). Sheet-fronted balconies are `balfront[:r]` with `balfloors:A+B`.
- After the first render give ten of the houses to the inspector; what it fails goes back into `SPEC` the same night.
- Ground: pavement round every house, the lanes and yards the satellite picture shows, lawn only where there is lawn.
- Trees: `satellite.py treesg` over the areas (see the tool for the settings of the larger browser pane), then look at
  the points laid over the picture and name the lawns it took for crowns in the script. Street rows that stand in
  shadow in the picture are planted along the kerbs from what the panoramas show.
- Render each street from where the panoramas were taken, compare, and give the pictures to the inspector.
