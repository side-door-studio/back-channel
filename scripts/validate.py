#!/usr/bin/env python3
"""Checks every data file and scans the project for private details. Needs only Python 3. Run: python3 scripts/validate.py"""
import datetime, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
errors, warnings = [], []
load = lambda n: json.loads((ROOT / "data" / n).read_text(encoding="utf-8"))
def check(ok, msg, to=errors):
    if not ok: to.append(msg)
def day(s):
    try: return datetime.date.fromisoformat(s)
    except (TypeError, ValueError): return None

def schema(v, s, root, at):  # the subset of JSON Schema this project uses
    if "$ref" in s: schema(v, root["$defs"][s["$ref"].split("/")[-1]], root, at)
    kinds = {"object": dict, "array": list, "string": str, "integer": int, "number": (int, float), "boolean": bool, "null": type(None)}
    t = s.get("type")
    if t:
        ts = t if isinstance(t, list) else [t]
        if not any(isinstance(v, kinds[k]) and not (k in ("integer", "number") and isinstance(v, bool)) for k in ts): return errors.append(f"{at}: should be {t}")
    if "const" in s: check(v == s["const"], f"{at}: must be {s['const']}")
    if "enum" in s: check(v in s["enum"], f"{at}: {v!r} is not one of {s['enum']}")
    if isinstance(v, str):
        if "pattern" in s: check(re.search(s["pattern"], v), f"{at}: {v!r} has the wrong format")
        check(s.get("minLength", 0) <= len(v) <= s.get("maxLength", 10**9), f"{at}: length {len(v)} is out of range")
    if isinstance(v, (int, float)) and not isinstance(v, bool): check(s.get("minimum", -1e99) <= v <= s.get("maximum", 1e99), f"{at}: {v} is out of range")
    if isinstance(v, list):
        check(s.get("minItems", 0) <= len(v) <= s.get("maxItems", 10**9), f"{at}: has {len(v)} items")
        for i, x in enumerate(v):
            if "items" in s: schema(x, s["items"], root, f"{at}[{x.get('id', i) if isinstance(x, dict) else i}]")
    if isinstance(v, dict):
        for k in s.get("required", []): check(k in v, f"{at}: missing {k}")
        for k, x in v.items():
            if k in s.get("properties", {}): schema(x, s["properties"][k], root, f"{at}.{k}")
            elif s.get("additionalProperties") is False: errors.append(f"{at}: unexpected field {k}")

countries = load("countries.json"); ids = {c["id"] for c in countries}; terms = {i["term"] for g in load("glossary.json") for i in g["items"]}
check(len(countries) == 197 and len(ids) == 197, f"countries.json: expected 197 unique countries, found {len(ids)}")
FIELDS = set(countries[0])
for c in countries:
    at = f"countries.json {c.get('id')}"
    check(set(c) == FIELDS, f"{at}: fields differ from the other records: {set(c) ^ FIELDS}")
    check(c["alignment"] in {"reference", "ally", "partner", "hedger", "adversary", "at-war", "contested"}, f"{at}: unknown alignment {c['alignment']}")
    check(day(c["verified"]), f"{at}: bad verified date")
    check(c["tier"] == 2 or all(c[k] for k in ("whoHoldsPower", "leaders", "leverage", "priorities")), f"{at}: tier 1 profile is incomplete")
    for t in c["terms"]: check(t in terms, f"{at}: unknown term {t!r}")

week = load("weekly-events.json"); S = load("schema/weekly-events.schema.json"); schema(week, S, S, "weekly-events.json"); ev = week.get("events", [])
if not errors:
    a, b = day(week["window"]["from"]), day(week["window"]["to"])
    check((b - a).days <= 8, "weekly-events.json: window is longer than a week"); check(len({e["id"] for e in ev}) == len(ev), "weekly-events.json: duplicate event ids")
    check(sum(e["lead"] for e in ev) == 1, "weekly-events.json: exactly one event must be the lead")
    check((datetime.date.today() - b).days <= 10, f"The briefing is {(datetime.date.today() - b).days} days old. Run /update-briefing.", warnings)
    for key, need in (("region", 5), ("category", 4)): check(len({e[key] for e in ev}) == need, f"weekly-events.json: covers {len({e[key] for e in ev})} of {need} {key} values", warnings)
    for e in ev:
        at = f"event {e['id']}"; check(a <= day(e["date"]) <= b, f"{at}: {e['date']} is outside the window")
        for i in e["countries"] + [i for w in e["whatIf"] for x in w["waves"] for i in x]: check(i in ids, f"{at}: unknown country id {i!r}")
        for t in e["terms"]: check(t in terms, f"{at}: unknown term {t!r}")
        check(len({s["url"].split("/")[2] for s in e["sources"]}) >= 2, f"{at}: all sources are from one site", warnings)
# Every abbreviation must be a glossary entry or be spelled out in the same text, as in "Rapid Support Forces (RSF)".
def words(v): return v if isinstance(v, str) else " ".join(words(x) for k, x in (v.items() if isinstance(v, dict) else enumerate(v)) if k not in ("sources", "terms", "id", "places")) if isinstance(v, (dict, list)) else ""
def abbreviations(v, at):
    text = words(v)
    for a in sorted(set(re.findall(r"(?<![\w-])[A-Z][A-Z&]*[A-Z]\+?(?![\w-])", text)) - {"US", "UK", "UN"}): check(a in terms or re.search(r"[a-z] \(" + re.escape(a) + r"\)", text), f"{at}: {a} is not explained. Spell it out in the text or add it to glossary.json.")
primers = load("primers.json"); primer_ids = {p["id"] for p in primers}; places = {"country": ids, "hotspot": {x["id"] for x in load("hotspots.json")}, "route": {x["id"] for x in load("arcs.json")}}
check(len(primer_ids) == len(primers), "primers.json: duplicate ids")
for p in primers:
    at = f"primer {p['id']}"; abbreviations(p, at); n = sum(len(x["text"].split()) for x in p["parts"])
    check(len(p["parts"]) == 4 and 150 <= n <= 330, f"{at}: needs four parts and 150 to 330 words, has {len(p['parts'])} and {n}")
    check(len(p["quiz"]["choices"]) == 4 and 0 <= p["quiz"]["answer"] <= 3 and p["quiz"]["explain"], f"{at}: the question is incomplete")
    check(len(p["sources"]) >= 2 and all(s["url"].startswith("https://") for s in p["sources"]), f"{at}: needs two https sources")
    for x in p["places"]: check(x["id"] in places.get(x["kind"], ()), f"{at}: unknown {x['kind']} {x['id']!r}")
for e in ev:
    abbreviations(e, f"event {e.get('id')}")
    for i in e.get("primers", []): check(i in primer_ids, f"event {e.get('id')}: unknown primer {i!r}")
guide = load("outlets.json")
for d, o in guide["outlets"].items(): check(o["kind"] in guide["kinds"] and o["name"], f"outlets.json {d}: unknown kind {o['kind']!r}")
threads = {t["id"] for t in load("threads.json")}; index = load("archive/index.json"); archived = {x["id"]: x for x in index}
check(len(archived) == len(index), "archive/index.json: duplicate story ids")
for e in ev:
    check(e.get("thread") in threads, f"event {e.get('id')}: thread {e.get('thread')!r} is not in threads.json"); x = archived.get(e.get("id"))
    check(x and (ROOT / "data/archive" / x["file"]).exists() and load("archive/" + x["file"]) == e, f"event {e.get('id')}: archive copy is missing or out of date. Run python3 scripts/archive.py")
for x in index: check(x["thread"] in threads and (ROOT / "data/archive" / x["file"]).exists(), f"archive {x['id']}: unknown thread or missing file")
for f in ("calendar.json", "hotspots.json", "arcs.json", "disputes.json"):
    for x in load(f):
        for i in x["countries"]: check(i in ids, f"{f} {x['id']}: unknown country id {i!r}")
for f in ("challenges.json", "meta.json", "map2d.json", "world-110m.json", "world-50m.json"): load(f)
for t in load("challenges.json")["matchPool"]: check(t in terms, f"challenges.json: unknown term {t!r}")

PRIVATE = {"a home folder path": r"/(?:Users|home)/[A-Za-z]|[A-Z]:\\\\Users", "an email address": r"[\w.+-]+@[\w-]+\.(?:com|org|net|edu|io|me)\b", "a secret key": r"sb_secret_[A-Za-z0-9]|eyJ[\w-]{20,}\.|sk-[A-Za-z0-9-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}"}
for p in ROOT.rglob("*"):
    if p.is_file() and ".git" not in p.parts and p.suffix in {".html", ".css", ".js", ".json", ".md", ".sql", ".svg", ".py", ".webmanifest"} and p != pathlib.Path(__file__).resolve():
        for what, rx in PRIVATE.items():
            m = re.search(rx, p.read_text(encoding="utf-8", errors="ignore")); check(not m, f"{p.relative_to(ROOT)}: may contain {what}")
for w in warnings: print("warning:", w)
for e in errors: print("error:", e)
print(f"{len(errors)} errors, {len(warnings)} warnings, {len(ev)} events, {len(countries)} countries"); sys.exit(bool(errors))
