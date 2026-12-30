# Back Channel roadmap

**Goal:** someone with no background can open a story, understand why it matters, and remember it a week later.

Status: proposed Dec 28, 2026. Phase 0 started Dec 30, 2026.

## Rules that keep it useful
1. **Teach first.** Every feature must help someone understand, connect or remember. If it does none of these, it is cut.
2. **No new main buttons.** The bar stays This week, Explore, Play, More. New features live inside these.
3. **One deep thing at a time.** Only the lead story gets a long simulation. Others stay short.
4. **Facts, interpretation and fiction look different.** Real records link to sources. Judgments are marked Interpretation. Imagined choices are marked Simulation.
5. **Stay neutral.** No path is scored as the right policy. Players earn points for finishing and understanding, not for picking a side.

## The visitor's journey
| Step | The visitor asks | What answers it | Phase |
|---|---|---|---|
| Arrive | What changed? | Fresh news, "Since your last visit" | 2 |
| Understand | What is this, and why should I care? | Catch me up, primers | 1 |
| Go deeper | How did we get here? | Historical roots, Declassified | 3 |
| Think | What could happen, and who wants what? | Deeper What-If, Said / Unsaid | 4 |
| Return | How does this fit what I already know? | Storylines, Quick review | 5 |
| Master | Can I do this myself? | The Envoy, Read the Signal | 6 |

Phase 2 is built after phase 1, although visitors meet it first. The automation has to write the new story format, so that format must be settled before it runs unattended.

## Phase 0: Foundations
Visitors see no change. Later phases depend on this one.
- **Backup and history:** put the project on GitHub with a private commit email, so every version is kept.
- **Move news off Netlify publishing:** the site stays at its current address but reads its data files from GitHub. If GitHub cannot be reached, it uses the copy that shipped with the site.
- **Start the archive:** save each story to `data/archive/` with a permanent id and a `thread` name, such as `us-cuba`. Weekly updates currently overwrite the last week, so this should start early.
- **Extend saved progress once:** add primers, cases, endings and reviews together (`VERSION` 2). Existing scores carry over.

**Done when:** a data change on GitHub appears on the live site without a Netlify publish, and existing scores survive.

## Phase 1: Understand
- **Catch me up:** three plain lines at the top of every story: what this is, who wants what, and why people care.
- **Eight primers**, about two minutes each, reused every week: chips; oil and gas; critical minerals; shipping lanes; tariffs and trade deals; sanctions and export controls; alliances and deterrence; how governments gain and lose power.
- **Abbreviations explained:** the validator rejects a story that uses one, such as ECMA, without a definition.
- **Better story order:** Catch me up, What happened, How we got here, What if, Check yourself, Sources. History currently comes after What If, which is backwards for a newcomer.
- *Side features:* a **New here?** ten-minute path (one primer, one story, one round), and a **Share this story** button.

**Done when:** a friend with no background reads the chip law story and can say why it matters.

## Phase 2: Stay fresh
- **Daily run, early morning:** look for confirmed developments, update stories, add new ones and retire those older than seven days. Recheck about five country profiles, which covers all 197 in about 40 days.
- **Sunday run:** the full balance check across five regions and four topics, plus a new lead simulation.
- **"No major change" is a valid result.** The run never pads a quiet day.
- **Safety checks before anything goes live:** two independent sources per story, the validator passes, no more than four stories replaced and three leadership changes in one day, and neutral wording. If a check fails, yesterday's version stays up and the run reports why.
- **Trial first:** for seven days each run proposes changes for approval. It publishes by itself only after a clean week.
- *Side features:* **Since your last visit**, a visible **Last checked** time with a notice after 48 hours, and a **source guide** that marks state-run, public and independent outlets.

**Done when:** seven runs in a row are accurate, and a deliberately broken run does not reach the site.

## Phase 3: Declassified, case one
**Cuba, October 1962.** The secret messages between Washington and Moscow, played as three decisions.
- Each decision shows only what leaders knew at that moment. Then the case reveals what they did, what was said in public, and what was agreed in private.
- Sources come from official and archival records, such as the State Department's historical series and the JFK Library.
- It ends with **Then and now**: what is similar to this week's Cuba story, and what is not.
- This builds the shared **decision engine** (state, choices, responses, endings) as data, so later cases need writing rather than code.
- *Side feature:* a **case file** in Your progress that collects finished cases.

**Done when:** it takes about ten minutes, works by keyboard and on a phone, and every factual claim has a source.

## Phase 4: Think it through
- **Deeper What-If on the lead story:** choose, another country responds, choose again. Three rounds that merge into about four endings, with a recap of the trade-offs. Uses the phase 3 engine.
- **Said / Unsaid:** a public statement beside the likely private interest, with a source for the first and an Interpretation label on the second. No invented quotes.
- *Side feature:* **Switch seats**, to replay the same moment as the other country.

**Done when:** every ending is reachable, none is presented as the correct one, and the Sunday run can write a valid simulation.

## Phase 5: Connect and remember
- **Storylines:** follow Cuba, Taiwan or Hormuz across weeks, using the archive started in phase 0.
- **Quick review:** three questions from things read days ago, spaced out to help memory.
- *Side features:* **What this connects to** (links between stories that share a primer, country or thread), and a **Sunday recap** of the week in five lines.

## Phase 6: Back Channel play
- **The Envoy:** carry messages between two rivals with different priorities and find terms both could accept.
- **Read the Signal:** decode real diplomatic phrases.
- **More cases:** Kissinger's secret trip to China (1971), the Oslo talks (1993), and the US and Iran in Oman (2012–13).

## Pauses to listen
Stop after phases 1, 3 and 5. Ask friends what they clicked first, where they got lost, and whether they can explain one story. Change the order if the answers say so.

## How the daily run works
1. A scheduled Claude task starts in the cloud, so the Mac can be off.
2. It copies the project from GitHub, researches, edits the data files and runs `scripts/validate.py`.
3. If every check passes, it saves the change to GitHub. The site reads the new files on the next visit.

| Option | Verdict |
|---|---|
| Publish to Netlify every day | **No.** 15 credits a day is about 450 a month. The free plan has 300, and the site pauses when they run out |
| Scheduled task on the Mac | **Backup.** Needs the Mac awake and the app open |
| Scheduled task in the cloud, with data on GitHub | **Recommended.** Netlify credits are spent only when features change |

Check before building: that the site can read the GitHub files directly, how much of the Claude plan one run uses, and how the run starts, because `/update-briefing` is set so that only a person can start it. If daily runs use too much, run three times a week.

Limits checked Dec 28, 2026: [Netlify credits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/), [Claude cloud tasks](https://code.claude.com/docs/en/routines), [Claude desktop tasks](https://code.claude.com/docs/en/desktop-scheduled-tasks), [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## Not planned
Accounts, comments, leaderboards, live news feeds and a chatbot. Each adds upkeep or risk without helping someone understand more.
