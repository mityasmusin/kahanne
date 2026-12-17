# Nightly building review

Every night a scheduled Claude task compares the next buildings of the map with street panoramas, corrects the map
and shows the result, before and after, on the private "Minsk map building review" page. These scripts are its tools.
They are not part of the site (`.assetsignore` keeps the folder out of the deploy).

| Script | What it does |
| --- | --- |
| `pick.py done.json [count]` | Lists the next buildings to review, each with its map view code, near clip and panorama links |
| `shots.py shots.json [site_dir]` | Renders map views to 960 x 420 JPEGs: the before and after pictures |
| `check.py [site_dir]` | Loads the page and runs every style, season, mode and layer; must print `CHECK OK` before anything is published |
| `sheet.py rows.json out.jpg` | Puts panorama, before and after of every building on one picture |
| `INSPECTOR.md` | Instructions for the inspector agent that must pass every building before it counts as done |

They need Python with Playwright and Pillow, Chrome or Chromium, and npm (three.js is fetched once into `.vendor`).

## Order

`pick.py` lists Independence Avenue first, then the Asmolovka quarter, then the two districts added on 17 December 2026
(between Asmolovka and Victory Square; the opera's side), then every other street of the detailed area, nearest the
avenue first. Its output starts with a `method` note, and candidates in the new districts carry a `hint`: read both. Asmolovka's two-storey houses were given one shared design by `tools/districts/asmolovka.py`
(ochre stucco, rusticated corners, gabled grey roofs with a half-round moulding in each gable, lawns, courtyard trees);
their candidates carry `asmolovka: true` and an `ensemble` note: review them as an ensemble, solve a shared feature once,
and correct each house's own differences from its panoramas.
