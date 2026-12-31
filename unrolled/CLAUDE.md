# Open Scroll

The folder and `window.unrolled` keep the working name, Unrolled. Readers never see it.
Static site: HTML, CSS, ES modules and JSON. No build step, no package manager, no framework. It sits in the Back Channel repository only until it has its own.

- Preview: `python3 -m http.server 8000`
- Check content: `python3 scripts/validate.py` (after any data change)
- Package: `python3 scripts/package.py` writes `dist/`, leaving out news cards that are not approved

## Files
| Path | Purpose |
|---|---|
| `js/main.js` | Startup, tabs, links (`#day-3`, `#read-GEN-12`, `#map`, `#more`), and `window.unrolled` for the console |
| `js/today.js` | The day page (before, during, after), plan list, settings |
| `js/reader.js` | Continuous reading and the place strip |
| `js/map.js` | Map, places, alleged locations, routes, search |
| `js/visuals.js` | One function per kind of visual |
| `js/store.js` | Progress on the device. The storage name must not change |
| `js/vendor/` | MapLibre GL 6.22.0, unchanged except for its source-map line. Bundled so the map works offline |
| `data/plans/shred.json` | All 30 readings, and the written background for each day |
| `data/visuals.json`, `data/routes/`, `data/then-now.json` | Visuals, routes, Back Channel cards |
| `data/bible/`, `data/places.json`, `data/terrain/`, `land`, `lakes`, `rivers` | Made by `scripts/import_*.py`. Do not edit by hand |

## Rules for content
- Context never competes with the reading: under 200 words before, one main visual, at most seven places.
- Quotations in “curly quotes” must match the Berean Standard Bible exactly. The validator checks them against that day's reading.
- Present the main views fairly where Christians or scholars disagree. Historical claims need a source in `notes`.
- Say how we know: named in the text, proposed, or tradition. Anything not named needs its alternative.
- News cards (`then-now.json`) must be about the same place as the reading, not just a similar theme. If Back Channel has no story from that place, use another reliable source. They never suggest prophecy, never equate modern nations with ancient ones, never take sides. Only the owner sets `approved` to true.
- Do not copy Nathan Finochio's notes. Use the name "Whole Bible in 30 days" until he agrees to "Shred".
- To add a day, fill in the same fields as days 1–7. A day without them still shows its reading and map.
- No personal details, home folder paths or keys in any file. Build DOM with `h()`, never `innerHTML`.
- When a file in the app shell changes name, update `SHELL` in `sw.js`.
