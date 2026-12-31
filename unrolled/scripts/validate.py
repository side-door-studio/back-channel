#!/usr/bin/env python3
"""Checks the content before it goes out. Run: python3 scripts/validate.py --quotes"""
import json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent; DATA = ROOT / "data"; bad = []
load = lambda p: json.load(open(DATA / p, encoding="utf-8"))
study, counts = load("studyData.json"), json.load(open(ROOT / "scripts/verse_counts.json")); days, visuals, routes = study["days"], study["visuals"], study["routes"]
near = {p["id"]: p for p in study["places"]}; rest = {p["id"]: p for p in load("places.json")}; places = {**rest, **near}
order = [f"{b['id']}.{i + 1}" for b in study["books"] for i in range(len(b["words"]))]; at = {c: i for i, c in enumerate(order)}
verses = {f"{b}.{c + 1}.{v + 1}": "" for b, ch in counts.items() for c, n in enumerate(ch) for v in range(n)}
QUOTES = "--quotes" in sys.argv
if QUOTES:  # the text is fetched for this check only and never saved here
    import urllib.request
    with urllib.request.urlopen("https://bible.helloao.org/api/BSB/complete.simple.json", timeout=60) as r: books = json.load(r)["books"]
    if len(books) != len(study["books"]): sys.exit("The Berean text came back incomplete. Try again.")
    for b, m in zip(books, study["books"]):
        for i, c in enumerate(b["chapters"]):
            for x in c["chapter"]["content"]:
                if "number" in x: verses[f"{m['id']}.{i + 1}.{x['number']}"] = x["text"]
def err(where, msg): bad.append(f"{where}: {msg}")
def ref(where, r):
    b, _, v = r.rpartition(".")
    if "-" in v:
        lo, hi = v.split("-"); return ref(where, f"{b}.{lo}") or ref(where, f"{b}.{hi}")
    if r not in verses and r not in at: err(where, f"no such verse {r}")
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", re.sub(r"\s+", " ", s.lower())).strip()
def walk(x):
    if isinstance(x, str): yield x
    elif isinstance(x, dict):
        for v in x.values(): yield from walk(v)
    elif isinstance(x, list):
        for v in x: yield from walk(v)
covered = []
for d in days:
    w = f"day {d['day']}"; chapters = order[at[d["frm"]]:at[d["to"]] + 1]; covered += chapters
    words = len(" ".join([d.get("where", ""), d.get("idea", ""), *d.get("watch", [])]).split())
    if words > 200: err(w, f"Before part has {words} words, the limit is 200")
    if "idea" in d and len(d["watch"]) != 3: err(w, "needs three things to watch for")
    if len(d["places"]) > 7: err(w, "more than seven places")
    for p in d["places"]:
        if p not in near: err(w, f"place {p} is missing from studyData.json")
        elif not any(v.replace(" ", ".").split(":")[0] in chapters for v in places[p]["verses"]): err(w, f"{places[p]['name']} is not named in this reading")
    for v in d.get("cards", []):
        if v not in visuals: err(w, f"unknown card {v}")
    scan = " ".join([d.get("where", ""), d.get("idea", ""), *d.get("watch", []), d.get("hard", ""), d.get("carry", ""), *[f"{x['title']} {x.get('line') or ''}" for x in d["segments"]], *[f"{n['then']} {n['now']} {n['think']}" for n in d.get("news", [])]])
    if len(scan.split()) > 440: err(w, f"{len(scan.split())} words to scan, the limit is 440 (two minutes)")
    seg = [c for s in d["segments"] for c in order[at[s["frm"]]:at[s["to"]] + 1]]
    if seg != chapters: err(w, "the outline does not cover the reading exactly once, in order")
    for s in d["segments"]:
        for c in s.get("core", []):
            if c not in order[at[s["frm"]]:at[s["to"]] + 1]: err(w, f"{c} is listed under the wrong section")
    for q in d.get("quiz", []):
        ref(w, q["ref"])
        if not 0 <= q["answer"] < len(q["choices"]): err(w, f"bad answer for: {q['q']}")
        if q["ref"].split(".")[0] + "." + q["ref"].split(".")[1] not in chapters: err(w, f"question points outside the reading: {q['q']}")
    for n in d.get("notes", []):
        if not n["src"] and "Sinai" not in n["title"]: err(w, f"note needs a source: {n['title']}")
    text = norm(" ".join(t for v, t in verses.items() if v.rsplit(".", 1)[0] in chapters)) + " " + norm("Pisgah")
    for t in walk({k: v for k, v in d.items() if k not in ("notes", "news")}):
        for q in re.findall("“([^”]+)”", t):
            if QUOTES and norm(q) not in text: err(w, f"quote not in today's reading: “{q}”")
if covered != order: err("plan", "chapters are skipped, repeated or out of order")
allverses = norm(" ".join(verses.values()))
for k, v in visuals.items():
    for t in walk(v):
        if re.fullmatch(r"[1-4A-Z]{3}\.\d+(\.\d+)?", t): ref(f"visual {k}", t)
        for q in re.findall("“([^”]+)”", t):
            if QUOTES and norm(q) not in allverses: err(f"visual {k}", f"quote not in the Bible text: “{q}”")
for k, r in routes.items():
    for s in r["stops"]:
        ref(f"route {k}", s["ref"])
        if s["place"] not in near: err(f"route {k}", f"unknown place {s['place']}")
        if s["label"] not in ("named", "proposed", "tradition"): err(f"route {k}", f"bad label {s['label']}")
        if s["label"] != "named" and not s.get("alt"): err(f"route {k}", f"{s['ref']} is disputed but gives no alternative")
for t in study["tracks"]:
    for r in t["routes"]:
        if r not in routes: err("tracks", f"unknown route {r}")
if {r for t in study["tracks"] for r in t["routes"]} != set(routes): err("tracks", "a route belongs to no track")
now = load("modern.json")["at"]
for i in near:
    if i in now and now[i] not in study["modern"]: err("modern", f"no note for {now[i]}")
for i in now:
    if i not in places: err("modern", "out of date, run import_borders.py"); break
for k, m in study["modern"].items():
    if len(m["text"].split()) > 35: err("modern", f"{k} is too long, keep it to 35 words")
for d in days:
    x = d["region"]["box"]
    if not (x[0] < x[2] and x[1] < x[3]): err(f"day {d['day']}", "region box is the wrong way round")
    if not any(x[0] <= near[p]["sites"][0][1] <= x[2] and x[1] <= near[p]["sites"][0][2] <= x[3] for p in d["places"] if p in near): err(f"day {d['day']}", "no place falls inside its map region")
news = [{**n, "day": d["day"]} for d in days for n in d.get("news", [])]
if set(near) & set(rest): err("places", "the same place is in both files")
if [d["day"] for d in days] != list(range(1, 31)): err("plan", "needs days 1 to 30 in order")
if any(not isinstance(v["id"], int) for v in study["versions"]): err("versions", "each needs a Bible.com number")
prose = " ".join(walk({"d": days, "v": visuals, "r": routes})); names = [m for t in study["terms"] for m in t["match"]]
if len(set(names)) != len(names): err("terms", "two definitions share a word")
for t in study["terms"]:
    if not any(re.search(r"\b" + re.escape(m) + r"\b", prose, re.I) for m in t["match"]): err("terms", f"{t['term']} is never used")
    if len(t["text"].split()) > 32: err("terms", f"{t['term']} is too long, keep it to 32 words")
kinds = set(re.findall(r"^  (\w+)(?:\(v\)|: )", open(ROOT / "js/visuals.js").read(), re.M))
for k, v in visuals.items():
    if v["type"] not in kinds: err("cards", f"{k} has an unknown type")
    if len(v.get("hook", "").split()) not in range(2, 16): err("cards", f"{k} needs a one-line hook")
waiting = [n for n in news if not n["approved"]]
for t in walk({"d": days, "v": visuals, "r": routes, "m": study["modern"], "t": study["terms"]}):
    if re.search(r"not a prophecy|not approved|being written|this app|as an AI", t, re.I): err("tone", f"talks about itself: {t[:70]}")
for n in news:
    ref("then-now", n["ref"]); d = days[n["day"] - 1]
    if n["place"] not in d.get("places", []): err("then-now", f"day {n['day']} news is not at one of that day's places")
    if not at[d["frm"]] <= at[n["ref"].rsplit(".", 1)[0]] <= at[d["to"]]: err("then-now", f"day {n['day']} verse is outside the reading")
    if not n["src"][1].startswith("https://"): err("then-now", f"day {n['day']} needs a source")
    if re.search(r"prophe|fulfil|end times|sign of", " ".join(walk({k: v for k, v in n.items() if k != "kind"})), re.I): err("then-now", f"day {n['day']} reads like prophecy")
for p in [*ROOT.glob("*.*"), ROOT / "data/studyData.json", *(ROOT / "js").glob("*.js"), *(ROOT / "js/views").glob("*.js"), *(ROOT / "scripts").glob("*.py")]:
    if re.search(r"/(home|Users)/\w|sb_secret_|service_role|[\w.]+@(gmail|icloud|yahoo)", p.read_text(encoding="utf-8")) and p.name != "validate.py": err(p.name, "contains a private path, address or key")
print("\n".join(bad)); written = sum("idea" in d for d in days)
print("Quotations checked against the Berean text." if QUOTES else "Quotations not checked. Add --quotes to check them (needs internet).")
print(f"{len(bad)} errors. {written} of 30 days written, {len(places)} places, {len(waiting)} news cards waiting for approval")
sys.exit(bool(bad))
