# Open Scroll

The folder keeps the working name, `unrolled`. Readers never see it.
Static site: HTML, CSS, ES modules and JSON. No build step, no package manager, no framework. It sits in the Back Channel repository only until it has its own.

- Preview: `python3 -m http.server 8000`
- Check content: `python3 scripts/validate.py --quotes` (after any data change; `--quotes` needs internet)
- Package: `python3 scripts/package.py` writes `dist/`, leaving out news cards that are not approved

## Files
| Path | Purpose |
|---|---|
| `index.html` | The shell: one header (Today, Atlas, Codex, version menu) and three view containers |
| `data/studyData.json` | All written content: `plan`, `versions`, `days`, `terms`, `visuals`, `tracks`, `routes`, `modern`, `places`, `books` |
| `data/places.json` | The other places on the map, loaded after the page. No place is in both files |
| `data/land`, `lakes`, `rivers`, `terrain/` | Map drawing data, made by `scripts/import_map.py` |
| `data/modern.json` | Today's borders, country names and the country each place is in, made by `scripts/import_borders.py`. Loaded only when the switch is on |
| `js/main.js` | Startup and view switching. Links: `#today`, `#day-3`, `#atlas`, `#codex`. `window.openScroll` for the console |
| `js/bible.js` | Every Bible.com link and the version menu. Use `bibleLink(ref)`, never build the address elsewhere |
| `js/data.js`, `js/store.js`, `js/util.js` | Loading and lookups, progress on the device, DOM helper |
| `js/visuals.js` | One function per kind of chart |
| `js/terms.js` | Underlines defined words and shows the `.term-tooltip` card. Wrap written text in `rich(text, seen)` |
| `js/pins.js` | Pins and names on the map, laid out so none overlap |
| `img/relief.jpg` | Terrain behind the page headers, drawn by `scripts/make_relief.py` |
| `js/views/` | `today.js`, `atlas.js`, `codex.js`: one file per view, no content inside |
| `js/vendor/` | MapLibre GL 6.22.0, unchanged except for its source-map line. Bundled so the map works offline |

## Rules for structure
- No Bible text in this project. Scripture opens at `https://www.bible.com/bible/{VERSION_ID}/{BOOK}.{CHAPTER}`. Short quotations in the notes are fine.
- Content goes in `studyData.json`, never in a view. Every view uses the shell header and `.wrap` for its width.
- To add a version, add its Bible.com number to `versions` after opening a link to check it.
- The storage names in `store.js` must not change, or people lose their progress.

## Look
Chosen by the owner: a historical atlas at night, like Civilization VI's Civilopedia. Dark only. Colors are the variables at the top of `css/app.css`; the map repeats them in `js/views/atlas.js`.
- Obsidian page, charcoal cards with a 1px gold edge, parchment text, stone secondary text. Gold means active or tappable. No bright red or royal blue.
- Cinzel for headings, Cormorant Garamond for the day's main idea, Inter for everything else.
- Everything clickable has a 150ms ease transition, a hover state and `scale(.98)` when pressed. Hover styles stay inside `@media(hover:hover)` so they do not stick on phones.

## Atlas
- The map opens on the day's `region` (a name and a box of west, south, east, north), not on every place at once. A button offers the rest.
- One track shows at a time: the day's places, or a track from `tracks`, whose parts are in `routes`. Everything else stays off until a switch or a search asks for it.
- `modern` holds one neutral note per present-day country, at most 35 words, only facts that change slowly. Disputed areas stay separate from every country and get dotted lines.
- Pins are placed with the CSS `translate` property, because `scale` on hover would otherwise move them.

## Rules for content
- Context never competes with the reading: under 200 words before, one main visual, at most seven places.
- Quotations in “curly quotes” must match the Berean Standard Bible exactly. `validate.py --quotes` checks them against that day's reading.
- Present the main views fairly where Christians or scholars disagree. Historical claims need a source in `notes`.
- Say how we know: named in the text, proposed, or tradition. Anything not named needs its alternative.
- News cards (`news` inside a day) must be about the same place as the reading, not just a similar theme. If Back Channel has no story from that place, use another reliable source. They never suggest prophecy, never equate modern nations with ancient ones, never take sides. Only the owner sets `approved` to true.
- Definitions (`terms`) are at most 32 words, neutral, and say when a site is debated. `match` lists the exact words to underline. Each one must appear in the content.
- Do not copy Nathan Finochio's notes. Use the name "Whole Bible in 30 days" until he agrees to "Shred".
- To add a day, fill in the same fields as days 1–7. A day without them still shows its reading links and map.
- No personal details, home folder paths or keys in any file. Build DOM with `h()`, never `innerHTML`.
- When a file in the app shell changes name, update `SHELL` in `sw.js`.
