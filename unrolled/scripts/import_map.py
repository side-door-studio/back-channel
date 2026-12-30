#!/usr/bin/env python3
"""Makes the coastline, water and terrain files. Needs: pip install numpy pillow shapely
Sources: Natural Earth 10m land, minor islands, lakes, rivers (public domain) and Terrain Tiles on AWS Open Data.
Run: python3 scripts/import_map.py folder/with/natural-earth-geojson"""
import concurrent.futures as cf, io, json, math, pathlib, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union
RAW = pathlib.Path(sys.argv[1]); DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
AREA = box(-12, 5, 75, 62)  # wider than the map can pan, so no edge shows
MODERN = {"Reservoir"}; MODERN_NAMES = ("Suez Canal", "Ismailiya Canal", "Gharraf Canal", "Lake Razazah")  # not there in Bible times
def load(name, keep=lambda p: True):
    return [shape(f["geometry"]).buffer(0) if "Polygon" in f["geometry"]["type"] else shape(f["geometry"]) for f in json.load(open(RAW / f"{name}.geojson"))["features"]
            if f["geometry"] and f["geometry"].get("coordinates") and keep(f["properties"])]
def save(name, geoms, tol):
    r = lambda c: [r(x) for x in c] if not isinstance(c[0], (int, float)) else [round(c[0], 3), round(c[1], 3)]
    feats = [{"type": "Feature", "properties": {}, "geometry": {"type": m["type"], "coordinates": r(m["coordinates"])}} for g in geoms if not g.is_empty for m in [mapping(g.simplify(tol))] if m.get("coordinates")]
    json.dump({"type": "FeatureCollection", "features": feats}, open(DATA / f"{name}.json", "w"), separators=(",", ":")); print(name, len(feats))
land = unary_union([g.intersection(AREA) for g in load("ne_10m_land") + load("ne_10m_minor_islands") if g.intersects(AREA)])
natural = lambda p: p.get("featurecla") not in MODERN and not str(p.get("name")).startswith(MODERN_NAMES)
parts = [g for g in getattr(land, "geoms", [land]) if g.area > 2e-5]
save("land", parts, .004)
save("lakes", [g.intersection(AREA) for g in load("ne_10m_lakes", natural) if g.intersects(AREA)], .003)
save("rivers", [g.intersection(AREA) for g in load("ne_10m_rivers_lake_centerlines", natural) if g.intersects(AREA)], .006)

SETS = {"wide": ((9, 21, 54, 44), (3, 4, 5, 6)), "near": ((32, 27.7, 36.9, 33.9), (7, 8))}
N = lambda lat, n: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
def get(z, x, y):
    for _ in range(4):
        try: return Image.open(io.BytesIO(urllib.request.urlopen(f"https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png", timeout=30).read())).convert("RGB")
        except Exception as e: err = e
    raise err
def tile(job):  # one 512 px tile from four 256 px ones; the sea floor is flattened so only land has relief
    name, z, x, y = job; im = Image.new("RGB", (512, 512))
    for a in (0, 1):
        for b in (0, 1): im.paste(get(z + 1, 2 * x + a, 2 * y + b), (256 * a, 256 * b))
    v = np.asarray(im).astype(float); h = v[..., 0] * 256 + v[..., 1] + v[..., 2] / 256 - 32768
    n = 2 ** z; px = lambda c: [((p[0] + 180) / 360 * n * 512 - x * 512, N(p[1], n) * 512 - y * 512) for p in c]
    mask = Image.new("L", (512, 512)); d = ImageDraw.Draw(mask)
    for g in parts:
        if len(g.exterior.coords) > 2:
            d.polygon(px(g.exterior.coords), fill=1)
            for hole in g.interiors: d.polygon(px(hole.coords), fill=0)
    h = np.where(np.asarray(mask) == 1, h.clip(-440, 6000), 0); h = np.round(h / 4) * 4 + 32768
    out = np.zeros((512, 512, 3), "uint8"); out[..., 0] = h // 256; out[..., 1] = h % 256
    p = DATA / f"terrain/{name}"; p.mkdir(parents=True, exist_ok=True); Image.fromarray(out).save(p / f"{z}-{x}-{y}.png", optimize=True)
jobs = []
for name, ((w, s, e, t), zs) in SETS.items():
    for z in zs:
        n = 2 ** z; X = lambda lon: int((lon + 180) / 360 * n)
        jobs += [(name, z, x, y) for x in range(X(w), X(e) + 1) for y in range(int(N(t, n)), int(N(s, n)) + 1)]
print(len(jobs), "terrain tiles")
with cf.ThreadPoolExecutor(12) as pool: list(pool.map(tile, jobs))
