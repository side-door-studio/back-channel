#!/usr/bin/env python3
"""Saves the current stories to data/archive so they outlive the weekly file. Safe to run any number of times. Run: python3 scripts/archive.py"""
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent / "data"; OUT = ROOT / "archive"
week = json.loads((ROOT / "weekly-events.json").read_text(encoding="utf-8")); path = OUT / "index.json"
index = {x["id"]: x for x in json.loads(path.read_text(encoding="utf-8"))} if path.exists() else {}
def save(p, v): p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
new = 0
for e in week["events"]:
    old = index.get(e["id"])
    if old and old["thread"] != e["thread"]: sys.exit(f"{e['id']} already names a story in {old['thread']}. Give the new story its own id.")
for e in week["events"]:
    old = index.get(e["id"]); new += not old; first = old["firstSeen"] if old else week["generated"]
    index[e["id"]] = {k: e[k] for k in ("id", "title", "date", "thread", "category", "region", "countries")} | {"file": f"{first[:4]}/{e['id']}.json", "firstSeen": first, "lastSeen": max(week["generated"], old["lastSeen"] if old else "")}
    save(OUT / index[e["id"]]["file"], e)
save(path, sorted(index.values(), key=lambda x: (x["date"], x["id"]), reverse=True))
print(f"{new} new, {len(week['events']) - new} updated, {len(index)} stories in the archive")
