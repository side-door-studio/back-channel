# Updating the weekly briefing

1. Open this folder in Claude Code.
2. Type `/update-briefing`. To steer it, add a note: `/update-briefing focus on Africa`.
3. Read the short report at the end. It lists new events, changed profiles and anything that could not be confirmed.
4. Reload the atlas in your browser.

It runs only when you type it. Once a week is about right.

## Send the update to your online copy
The online copy does not change by itself.
1. Run `python3 scripts/package.py`. It checks the files and makes a fresh copy, `dist/atlas-site.zip`.
2. Sign in to Netlify, open the **back-channel** project and find **Activity**.
3. Drag `dist/atlas-site.zip` onto that page, then choose **Publish new version**. The address stays https://back-channel.netlify.app.

## If something looks wrong
- Ask Claude to fix it in plain words, such as "the Canada event has the wrong date".
- To check the files yourself, run `python3 scripts/validate.py`. It lists errors, or says there are none.

## What it changes
| File | What changes |
|---|---|
| `data/weekly-events.json` | Replaced every week |
| `data/archive/`, `data/threads.json` | Every story is saved here, so past weeks are kept |
| `data/countries.json` | Headlines, check dates and confirmed leadership changes |
| `data/hotspots.json`, `data/arcs.json`, `data/calendar.json`, `data/meta.json` | Notes, route status, dates |

Your scores and streaks are kept in your browser, so an update never touches them.
