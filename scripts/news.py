#!/usr/bin/env python3
"""Runs the news update safely. Nothing reaches the live site unless every check passes.
  python3 scripts/news.py start              What is due today: date, stories to retire, profiles to recheck
  python3 scripts/news.py check              Every safety check, compared with the live version
  python3 scripts/news.py propose            Check, then save to a review branch. The live site does not change
  python3 scripts/news.py publish --approved Check again, then update the live site after a person said yes
  python3 scripts/news.py publish            Same without approval. Works only when automation.json says "auto"
"""
import datetime, json, pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
MAY_CHANGE = re.compile(r"^data/(weekly-events|countries|hotspots|arcs|calendar|glossary|threads|meta)\.json$|^data/archive/(index|\d{4}/[a-z0-9-]+)\.json$")
PROFILE = {"headline", "verified", "leaders", "whoHoldsPower", "powerInPractice", "lastChange", "blocs", "nextElection", "priorities", "usRelations", "leverage", "caution", "terms", "government"}
LOADED = r"\b(brutal\w*|evil|barbaric|heroic\w*|shocking\w*|so-called|slam(?:s|med)|tyrants?|puppets?|thugs?|bloodthirsty|disgraceful|outrageous|cowardly|savage\w*|rogue)\b"
DAILY = {"new": 4, "dropped": 1, "leaders": 3}
def git(*a, ok=False):
    r = subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True)
    if r.returncode and not ok: sys.exit(f"git {a[0]} failed: {r.stderr.strip()}")
    return r.stdout.strip() if not r.returncode else ""
def script(name): return subprocess.run([sys.executable, str(ROOT / "scripts" / name)]).returncode
now = lambda n: json.loads((ROOT / "data" / n).read_text(encoding="utf-8"))
def live(n, base):
    t = git("show", f"{base}:data/{n}", ok=True); return json.loads(t) if t else None
today = datetime.date.today(); day = datetime.date.fromisoformat
site = lambda u: re.sub(r"^www\.", "", u.split("/")[2].lower())
def outlet(u, guide): d = site(u); return next((guide[k] for k in (d, d.split(".", 1)[-1]) if k in guide), None)
def text(v): return v if isinstance(v, str) else " ".join(map(text, v.values() if isinstance(v, dict) else v)) if isinstance(v, (dict, list)) else ""

def start():
    git("fetch", "-q", "origin", "main")
    if git("status", "--porcelain"): sys.exit("There are unsaved changes here. Deal with those first.")
    if git("rev-list", "HEAD..origin/main"): sys.exit("This copy is behind the live version. Run: git pull --ff-only origin main")
    w = now("weekly-events.json"); first = today - datetime.timedelta(days=7)
    print(f"Today is {today:%A %F}. {'Do the Sunday run.' if today.weekday() == 6 else 'Do the daily run.'} Window: {first} to {today}. Last updated {w['generated']}.")
    print("Retire unless there is a newer development:", ", ".join(e["id"] for e in w["events"] if day(e["date"]) < first) or "none")
    print("Recheck these profiles:", ", ".join(c["id"] for c in sorted(now("countries.json"), key=lambda c: (c["verified"], c["tier"], c["id"]))[:5]))

def check():
    problems = []; bad = problems.append
    if script("archive.py") or script("validate.py"): return ["The data files did not pass validate.py."]
    git("fetch", "-q", "origin", "main"); base = git("merge-base", "HEAD", "origin/main")
    files = set(git("diff", "--name-only", base).splitlines()) | set(git("ls-files", "--others", "--exclude-standard").splitlines())
    for f in sorted(files):
        if not MAY_CHANGE.match(f): bad(f"{f}: a news update may not change this file.")
    w, old = now("weekly-events.json"), live("weekly-events.json", base); ev, was = {e["id"]: e for e in w["events"]}, {e["id"]: e for e in old["events"]}
    guide = now("outlets.json")["outlets"]; days = min(3, max(1, (day(w["generated"]) - day(old["generated"])).days))
    dated = w["generated"]  # a proposal may be approved the next day
    if not 0 <= (today - day(dated)).days <= 1 or w["window"]["to"] != dated: bad("The briefing is not dated today.")
    new = [i for i in ev if i not in was]; dropped = [i for i in was if i not in ev and day(was[i]["date"]) >= day(w["window"]["from"])]
    if len(new) > DAILY["new"] * days: bad(f"{len(new)} new stories, more than the limit of {DAILY['new'] * days}: {', '.join(new)}")
    if len(dropped) > DAILY["dropped"] * days: bad(f"{len(dropped)} stories removed while still recent: {', '.join(dropped)}")
    for i, e in ev.items():
        if was.get(i) == e: continue
        kinds = {}
        for s in e["sources"]: o = outlet(s["url"], guide); kinds[o["name"] if o else site(s["url"])] = o["kind"] if o else "unlisted"
        real = {k: v for k, v in kinds.items() if v != "reference"}
        if len(real) < 2: bad(f"{i}: needs two different news outlets. It has {', '.join(real) or 'none'}.")
        if not any(v in ("public", "private") for v in real.values()): bad(f"{i}: needs at least one public or private outlet from the source guide.")
        m = re.search(LOADED, text({k: v for k, v in e.items() if k != "sources"}), re.I)
        if m: bad(f"{i}: loaded word {m[0]!r}.")
        if re.search(r"\bwill\b", text([[b[k]["text"] for k in ("domestic", "regional", "global")] for b in e["whatIf"]])): bad(f"{i}: a what-if says \"will\". Use \"could\".")
        if i in was and (e.get("update") or {}).get("date") != dated: bad(f"{i}: changed without an `update` note dated {dated}.")
        if i in new and e.get("update"): bad(f"{i}: a new story should not have an `update` note.")
    c, oc = {x["id"]: x for x in now("countries.json")}, {x["id"]: x for x in live("countries.json", base)}
    for i in c:
        diff = {k for k in c[i] if c[i][k] != oc.get(i, {}).get(k)}
        if diff - PROFILE: bad(f"{i}: a person has to approve changes to {', '.join(sorted(diff - PROFILE))}.")
        if diff and c[i]["verified"] != dated: bad(f"{i}: changed, so `verified` should be {dated}.")
    led = [i for i in c if c[i]["leaders"] != oc[i]["leaders"]]
    if len(led) > DAILY["leaders"] * days: bad(f"{len(led)} leadership changes, more than the limit of {DAILY['leaders'] * days}: {', '.join(led)}")
    for f, room in (("hotspots.json", 1), ("arcs.json", 0), ("calendar.json", 10), ("glossary.json", 0), ("threads.json", 0)):
        n = lambda v: sum(len(g["items"]) for g in v) if f == "glossary.json" else len(v)
        if n(now(f)) < n(live(f, base)) - room: bad(f"{f}: entries disappeared.")
    changed = [i for i in ev if i in was and ev[i] != was[i]]
    print(f"\nNew: {', '.join(new) or 'none'}\nUpdated: {', '.join(changed) or 'none'}\nRetired: {', '.join(i for i in was if i not in ev) or 'none'}\nLeadership changes: {', '.join(led) or 'none'}\nProfiles checked: {sum(c[i] != oc[i] for i in c)}")
    return problems

def passed():
    p = check()
    for x in p: print("BLOCKED:", x)
    print("\nAll safety checks passed." if not p else f"\n{len(p)} problems. Nothing was published and the live site is unchanged."); return not p

def commit():
    if not passed(): sys.exit(1)
    if git("status", "--porcelain", "data"):  # new work, not an approval of saved work, so note when it was checked
        m = now("meta.json"); m["lastChecked"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
        (ROOT / "data/meta.json").write_text(json.dumps(m, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"); git("add", "data")
    if git("diff", "--cached", "--name-only"): git("-c", "user.name=Back Channel", "-c", "user.email=back-channel@users.invalid", "commit", "-qm", f"News for {today}")
    git("fetch", "-q", "origin", "main"); r = subprocess.run(["git", "rebase", "-q", "origin/main"], cwd=ROOT)
    if r.returncode: git("rebase", "--abort", ok=True); sys.exit("The live version changed in the meantime. Start again from the live version.")

def propose():
    commit(); b = f"claude/news-{today}"; git("push", "-qf", "origin", f"HEAD:refs/heads/{b}")
    print(f"Saved for review as {b}. The live site has not changed.")

def publish():
    mode = json.loads(git("show", "origin/main:automation.json"))["mode"]  # the live copy, so a run cannot switch itself on
    if mode != "auto" and "--approved" not in sys.argv: sys.exit("Trial mode: a person has to approve this first. Use propose.")
    commit()
    if not passed(): sys.exit(1)
    git("push", "-q", "origin", "HEAD:main"); print("Published. The live site shows it within about five minutes.")

if __name__ == "__main__":
    run = {"start": start, "check": lambda: sys.exit(not passed()), "propose": propose, "publish": publish}.get(sys.argv[1] if len(sys.argv) > 1 else "")
    if not run: sys.exit(__doc__)
    run()
