# Updating the weekly briefing

1. Open this folder in Claude Code.
2. Type `/update-briefing`. To steer it, add a note: `/update-briefing focus on Africa`.
3. Read the short report at the end. It lists new events, changed profiles and anything that could not be confirmed.
4. Reload the atlas in your browser.

It runs only when you type it. Once a week is about right.

## Send the update to the live site
**News and country updates:** tell Claude "publish the news". Claude saves the data files to GitHub, and the live site shows them within about five minutes. Netlify is not involved, so this costs nothing there.

**Changes to the site itself** (new features, design): these still go through Netlify, and each one uses 15 of the 300 free monthly credits.
1. Run `python3 scripts/package.py`. It checks the files and makes `dist/atlas-site.zip`.
2. Sign in to Netlify, open the **back-channel** project and find **Activity**.
3. Drag `dist/atlas-site.zip` onto that page, then choose **Publish new version**.

## The daily update
Once it is switched on, Claude checks the news every morning in the cloud, so your Mac can be off.
- **Trial (first seven days):** each morning's changes wait for you. Open the run in the Claude app, read the short report, and reply **approve** or say what to change. The live site stays as it was until you approve.
- **After a clean week:** you decide whether it may publish by itself. Say "switch the news to automatic", or "switch it back to trial" at any time.
- **If a safety check fails**, nothing is published and the report says why.
- **To pause it**, open the scheduled task in the Claude app and turn it off.

## If something looks wrong
- Ask Claude to fix it in plain words, such as "the Canada event has the wrong date".
- To check the files yourself, run `python3 scripts/validate.py`. It lists errors, or says there are none.

## What it changes
| File | What changes |
|---|---|
| `data/weekly-events.json` | Replaced every week |
| `data/primers.json` | The eight two-minute primers. They rarely need changing |
| `data/archive/`, `data/threads.json` | Every story is saved here, so past weeks are kept |
| `data/countries.json` | Headlines, check dates and confirmed leadership changes |
| `data/hotspots.json`, `data/arcs.json`, `data/calendar.json`, `data/meta.json` | Notes, route status, dates |

Your scores and streaks are kept in your browser, so an update never touches them.
