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
