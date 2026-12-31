#!/usr/bin/env python3
"""Checks the content before it goes out. Run: python3 scripts/validate.py"""
import json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent; DATA = ROOT / "data"; bad = []
load = lambda p: json.load(open(DATA / p, encoding="utf-8"))
plan, index, places, visuals, news = load("plans/shred.json"), load("bible/index.json"), {p["id"]: p for p in load("places.json")}, load("visuals.json"), load("then-now.json")
routes = {p.stem: load(f"routes/{p.name}") for p in (DATA / "routes").glob("*.json")}
order = [f"{b['id']}.{i + 1}" for b in index for i in range(len(b["words"]))]; at = {c: i for i, c in enumerate(order)}
verses = {}
for b in index:
    for i, ch in enumerate(load(f"bible/{b['id']}.json")["chapters"]):
        for x in ch:
            if isinstance(x[0], int): verses[f"{b['id']}.{i + 1}.{x[0]}"] = x[1]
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
for d in plan["days"]:
    w = f"day {d['day']}"; chapters = order[at[d["frm"]]:at[d["to"]] + 1]; covered += chapters
    if "idea" not in d: continue
    words = len(" ".join([d["where"], d["idea"], *d["watch"]]).split())
    if words > 200: err(w, f"Before part has {words} words, the limit is 200")
    if len(d["watch"]) != 3: err(w, "needs three things to watch for")
    if len(d["places"]) > 7: err(w, "more than seven places")
    for p in d["places"]:
        if p not in places: err(w, f"unknown place {p}")
        elif not any(v.replace(" ", ".").split(":")[0] in chapters for v in places[p]["verses"]): err(w, f"{places[p]['name']} is not named in this reading")
    for v in [d["visual"], *d.get("extra", [])]:
        if v not in visuals: err(w, f"unknown visual {v}")
    seg = [c for s in d["segments"] for c in order[at[s["frm"]]:at[s["to"]] + 1]]
    if seg != chapters: err(w, "the outline does not cover the reading exactly once, in order")
    for s in d["segments"]:
        for c in s["core"]:
            if c not in order[at[s["frm"]]:at[s["to"]] + 1]: err(w, f"{c} is listed under the wrong section")
    for q in d["quiz"]:
        ref(w, q["ref"])
        if not 0 <= q["answer"] < len(q["choices"]): err(w, f"bad answer for: {q['q']}")
        if q["ref"].split(".")[0] + "." + q["ref"].split(".")[1] not in chapters: err(w, f"question points outside the reading: {q['q']}")
    for n in d["notes"]:
        if not n["src"] and "Sinai" not in n["title"]: err(w, f"note needs a source: {n['title']}")
    text = norm(" ".join(t for v, t in verses.items() if v.rsplit(".", 1)[0] in chapters)) + " " + norm("Pisgah")
    for t in walk({k: v for k, v in d.items() if k != "notes"}):
        for q in re.findall("“([^”]+)”", t):
            if norm(q) not in text: err(w, f"quote not in today's reading: “{q}”")
if covered != order: err("plan", "chapters are skipped, repeated or out of order")
allverses = norm(" ".join(verses.values()))
for k, v in visuals.items():
    for t in walk(v):
        if re.fullmatch(r"[1-4A-Z]{3}\.\d+(\.\d+)?", t): ref(f"visual {k}", t)
        for q in re.findall("“([^”]+)”", t):
            if norm(q) not in allverses: err(f"visual {k}", f"quote not in the Bible text: “{q}”")
for k, r in routes.items():
    for s in r["stops"]:
        ref(f"route {k}", s["ref"])
        if s["place"] not in places: err(f"route {k}", f"unknown place {s['place']}")
        if s["label"] not in ("named", "proposed", "tradition"): err(f"route {k}", f"bad label {s['label']}")
        if s["label"] != "named" and not s.get("alt"): err(f"route {k}", f"{s['ref']} is disputed but gives no alternative")
waiting = [n for n in news if not n["approved"]]
for n in news:
    ref("then-now", n["ref"]); d = plan["days"][n["day"] - 1]
    if n["place"] not in d.get("places", []): err("then-now", f"day {n['day']} news is not at one of that day's places")
    if not at[d["frm"]] <= at[n["ref"].rsplit(".", 1)[0]] <= at[d["to"]]: err("then-now", f"day {n['day']} verse is outside the reading")
    if not n["src"][1].startswith("https://"): err("then-now", f"day {n['day']} needs a source")
    if re.search(r"prophe|fulfil|end times|sign of", " ".join(walk({k: v for k, v in n.items() if k != "kind"})), re.I): err("then-now", f"day {n['day']} reads like prophecy")
for p in [*ROOT.glob("*.*"), *(ROOT / "js").glob("*.js"), *(ROOT / "scripts").glob("*.py")]:
    if re.search(r"/(home|Users)/\w|sb_secret_|service_role|[\w.]+@(gmail|icloud|yahoo)", p.read_text(encoding="utf-8")) and p.name != "validate.py": err(p.name, "contains a private path, address or key")
print("\n".join(bad)); written = sum("idea" in d for d in plan["days"])
print(f"{len(bad)} errors. {written} of 30 days written, {len(verses)} verses, {len(places)} places, {len(waiting)} news cards waiting for approval")
sys.exit(bool(bad))
