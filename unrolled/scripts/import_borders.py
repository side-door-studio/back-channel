#!/usr/bin/env python3
"""Makes data/modern.json: today's borders, country names, and the country each Bible place is in now. Needs: pip install shapely
Source: Natural Earth 10m countries and disputed areas (public domain). Run after changing places.
Run: python3 scripts/import_borders.py folder/with/natural-earth-geojson
Disputed areas are kept separate from every country and drawn with dotted lines, so the map takes no side."""
import collections, json, pathlib, sys
from shapely.geometry import Point, box, mapping, shape
from shapely.ops import linemerge, unary_union
RAW = pathlib.Path(sys.argv[1]); DATA = pathlib.Path(__file__).resolve().parent.parent / "data"; AREA = box(2, 12, 62, 50)
def load(n): return [(f["properties"], shape(f["geometry"]).buffer(0)) for f in json.load(open(RAW / f"{n}.geojson"))["features"]]
OPEN = {"West Bank": "West Bank", "East Jerusalem": "West Bank", "Gaza": "Gaza", "Golan Heights": "Golan Heights", "UNDOF Zone": "Golan Heights", "Crimea": "Crimea", "Halayib Triangle": "Halayib Triangle"}
JOIN = {"N. Cyprus": "Cyprus", "Cyprus U.N. Buffer Zone": "Cyprus", "Akrotiri": "Cyprus", "Dhekelia": "Cyprus", "Bosnia and Herz.": "Bosnia and Herzegovina", "S. Sudan": "South Sudan", "Bir Tawil": "Sudan"}
geo = collections.defaultdict(list)
for p, g in load("ne_10m_admin_0_disputed_areas"):
    if p["NAME"] in OPEN: geo[OPEN[p["NAME"]]].append(g)
areas = {k: unary_union(v) for k, v in geo.items()}; cut = unary_union(list(areas.values())).buffer(.0005); own = collections.defaultdict(list)
for p, g in load("ne_10m_admin_0_countries"):
    if p["NAME"] != "Palestine" and g.intersects(AREA): own[JOIN.get(p["NAME"], p["NAME"])].append(g.difference(cut))
countries = {k: unary_union(v).intersection(AREA) for k, v in own.items()} | areas
sea_edge = unary_union([g.buffer(.004) for g in countries.values()]).boundary.buffer(.012); dotted = set(areas) | {"Kosovo"}
lines = {0: [], 1: []}; names = list(countries)
for i, a in enumerate(names):
    for b in names[i + 1:]:
        if countries[a].distance(countries[b]) > .002: continue
        edge = countries[a].boundary.intersection(countries[b].buffer(.004)).difference(sea_edge)
        parts = [x for x in getattr(edge, "geoms", [edge]) if x.geom_type == "LineString" and x.length > .01]
        if parts: lines[int(a in dotted or b in dotted)].append(linemerge(parts) if len(parts) > 1 else parts[0])
r = lambda c: [r(x) for x in c] if not isinstance(c[0], (int, float)) else [round(c[0], 3), round(c[1], 3)]
borders = [{"type": "Feature", "properties": {"d": d}, "geometry": {"type": m["type"], "coordinates": r(m["coordinates"])}} for d, gs in lines.items() for g in gs for m in [mapping(g.simplify(.006))]]
labels = []
for n, g in countries.items():
    if n in ("Crimea", "Halayib Triangle") or g.area < .02: continue
    c = max(getattr(g, "geoms", [g]), key=lambda x: x.area).representative_point(); labels.append([n, round(c.x, 2), round(c.y, 2), round(g.area, 1)])
at = {}
for p in json.load(open(DATA / "studyData.json"))["places"] + json.load(open(DATA / "places.json")):
    q = Point(p["sites"][0][1:3]); d, n = min((g.distance(q), n) for n, g in countries.items())
    if d < .4: at[p["id"]] = "Jerusalem" if q.distance(Point(35.234, 31.777)) < .02 else n  # the city's status is disputed, so it has its own note
json.dump({"borders": {"type": "FeatureCollection", "features": borders}, "labels": labels, "at": at}, open(DATA / "modern.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(borders), "border lines,", len(labels), "names"); print(collections.Counter(at.values()))
