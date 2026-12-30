# Back Channel

Static site: HTML, CSS, ES modules and JSON. No build step, no package manager, no framework. Keep it that way.

- Preview: `python3 -m http.server 8000`, then http://localhost:8000
- Check data and scan for private details: `python3 scripts/validate.py` (run after any data change)
- Refresh the news: the user types `/update-briefing`
- Package for hosting: `python3 scripts/package.py` writes only public files to `dist/`. The site is on Netlify by drag and drop; its news comes straight from the `main` branch on GitHub, about five minutes after a push

## Structure
| Path | Purpose |
|---|---|
| `index.html` | Page shell and the import map, the only place CDN versions are set |
| `js/main.js` | Startup and the `app` object (`country`, `event`, `spot`, `route`, `lens`, `setView`), also `window.atlas` in the console |
| `js/globe/` | `scene.js` look and shaders, `layers.js` globe.gl setup, `quality.js` device tiers, `fallback.js` flat map |
| `js/ui/` | `panel.js` slide-over and bottom sheet, `dossier.js`, `event.js` (story page, What-If), `primers.js`, `start.js` (New here? path), `hud.js`, `glossary.js` |
| `js/game/` | `challenges.js` builds rounds from data, `pulse.js` runs them, `feedback.js` sound and effects |
| `js/state/` | `store.js` localStorage, `merge.js` merging, XP, streaks, ranks |
| `js/sync/` | `adapter.js` sync contract, `supabase.js` one implementation |
| `data/` | All content. `schema/weekly-events.schema.json` is the event contract |

`fallback.js` exposes the same methods as `layers.js`. Add a method to one and add it to the other and to `idle` in `main.js`.

## Rules
- No personal details, home folder paths or secret keys in any file.
- Build DOM with `h()` from `util.js`. Never put data into `innerHTML`.
- Content is neutral. Mark judgments Interpretation and disputed facts Contested. What-If text says "could" and never favors a path.
- Write for someone with no background. Every story has `catchUp`, and `validate.py` rejects unexplained abbreviations in stories and primers.
- Story order: Catch me up, What happened, How we got here, What if, Check yourself, Sources. A shared link to an older story opens it from the online archive.
- Respect `prefers-reduced-motion`. Everything on the globe must also be reachable from search, a list or a panel.

## Data
- **countries.json**: 197 records with identical fields. `tier` 1 has a full profile. `alignment` is relative to the US. `verified` is when a person or Claude last checked it. `small` marks states drawn as dots. Missing figures are `null` and show as "No data".
- **weekly-events.json**: 6–12 events. See the schema. `countries` and `waves` use country ids, `terms` uses exact glossary terms.
- **primers.json**: eight evergreen explainers, four parts each, about 230 words. Stories link to them through `primers`. Avoid facts that change weekly.
- **outlets.json**: who is behind each news outlet, shown beside sources. State-influenced and Public follow the State Media Monitor lists. Only a person changes it.
- **threads.json**: names of long-running stories. Every event has a `thread` id from here.
- **archive/**: one file per story plus `index.json`, written by `scripts/archive.py`. Never reuse an event id. Not included in the packaged site.
- **arcs.json**: `kind` is `trade`, `disrupted` or `diplomatic`. **hotspots.json**: `kind` is `conflict` or `chokepoint`.
- **calendar.json**: `date` can be `YYYY`, `YYYY-MM` or `YYYY-MM-DD`. Elections are added from `nextElection`.
- **challenges.json**: daily round order, XP, match terms and decision scenarios.
- **world-50m.json / world-110m.json / map2d.json**: country outlines for desktop, phones and the flat map.

## Where news comes from
The live site reads the eleven data files in `js/data.js` from `NEWS_URL` in `js/config.js` (the raw files on `main`), as one complete set. GitHub Pages was tried first, but its builds sat in a queue. If any file is missing, slow (over 7 seconds) or does not match this version, it uses the set that shipped with the site. Previews on localhost always use the local files. If the event format changes in a way old code cannot read, raise `schemaVersion` in the schema, the data and `SCHEMA` in `js/data.js`, and publish the site before the data.

`scripts/news.py` is the only way news goes live: `start`, `check`, `propose` (saves to a `claude/news-DATE` branch) and `publish`. It compares with `main` and blocks a run that touches anything but news data, replaces too many stories, uses weak sources or loaded words, or changes figures or `alignment`. `automation.json` holds `trial` or `auto`; only the user decides to switch it. Daily steps are in `.claude/skills/update-briefing/daily.md`.

## 3D tweaks
- `LOOK` in `scene.js`: colors, rim glow, terrain relief, night brightness, and bloom as `[strength, radius, threshold]`.
- `ARC` in `layers.js`: route color, thickness, dash, gap and speed.
- `quality.js`: pixel ratio cap (2 desktop, 1.5 phone), outline detail, stars, clouds, bloom. The page drops to the light tier if frames stay slow.
- Countries are picked with point-in-outline math, not library raycasting, which was very slow. Keep `enablePointerInteraction(false)`.
- Shader values are clamped because one invalid pixel blanks the frame through bloom. Keep new `pow()` inputs at zero or above.

## Progress and sync
Progress is in localStorage under `fpa:v1:progress` (from the old name, Foreign Powers Atlas; renaming it would lose saved scores). Settings are in `fpa:v1:prefs` and never leave the device. Progress holds only sets, best scores and per-device counters, so merging in any order is safe. XP and streaks are always calculated. If the format changes, raise `VERSION` in `merge.js` and convert old data in `clean()`. Version 2 has `primers`, `cases`, `endings` and `reviews` ready for later phases of `ROADMAP.md`.

Sync is off until `js/config.js` has values:
1. Create a free Supabase project and run `supabase/schema.sql` in its SQL editor.
2. In the sign-in email template, include `{{ .Token }}` so the email shows a code.
3. Put the project URL and **publishable** key in `js/config.js`. Never use the secret key.

Free projects pause after a week without use, and progress keeps saving locally. The built-in email service reaches only members of your own Supabase team. For another backend, write a module with the methods listed in `adapter.js` and import it there.
