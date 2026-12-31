#!/usr/bin/env python3
"""Trims the OpenBible.info geocoding data (CC BY 4.0) to what the map needs. Places already in studyData.json are left out.
Get the source once: https://github.com/openbibleinfo/Bible-Geocoding-Data (data/ancient.jsonl)
Run: python3 scripts/import_places.py path/to/ancient.jsonl"""
import json, pathlib, re, sys
OUT = pathlib.Path(__file__).resolve().parent.parent / "data/places.json"
strip = lambda s: re.sub("<[^>]*>", "", s)
STUDY = {p["id"] for p in json.load(open(OUT.parent / "studyData.json", encoding="utf-8"))["places"]}
out = []
for line in open(sys.argv[1], encoding="utf-8"):
    r = json.loads(line); sites = []
    for i in r["identifications"]:
        score = min(100, round(((i.get("score") or {}).get("time_total") or 0) / 10))  # their 0-1000 confidence, shown as 0-100
        at = next((x["lonlat"] for x in i.get("resolutions", []) if x.get("lonlat")), None)
        if at and score > 0:
            lon, lat = (round(float(v), 4) for v in at.split(","))
            if not any(s[1:3] == [lon, lat] for s in sites): sites.append([re.sub(r"^another name for (.+?)( \d+)?$", r"Same place as \1", strip(i["description"])), lon, lat, score])
    verses = [v["usx"] for v in r.get("verses", []) if v.get("usx")]
    if not sites or not verses or r["id"] in STUDY: continue
    sites.sort(key=lambda s: -s[3])
    names = [n for n, _ in sorted(r.get("translation_name_counts", {}).items(), key=lambda x: -x[1])][:6]
    out.append({"id": r["id"], "name": re.sub(r" \d+$", "", r["friendly_id"]), "names": names, "type": r["types"][0], "sites": sites[:6], "verses": verses})
OUT.write_text("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in out) + "\n]\n", encoding="utf-8")
print(len(out), "places,", sum(len(p["sites"]) > 1 for p in out), "with more than one proposed site")
