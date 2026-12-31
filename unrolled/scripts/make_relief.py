#!/usr/bin/env python3
"""Draws img/relief.jpg, the dark terrain behind the page headers, from data/terrain. Needs numpy and pillow. Run: python3 scripts/make_relief.py"""
import pathlib
import numpy as np
from PIL import Image, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parent.parent
X, Y = range(33, 42), range(23, 29)  # zoom 6 tiles; js/views/today.js uses the same edges to centre each day
def tile(x, y):
    a = np.asarray(Image.open(ROOT / f"data/terrain/wide/6-{x}-{y}.png").convert("RGB")).astype(np.float32)
    return a[..., 0] * 256 + a[..., 1] - 32768
z = np.vstack([np.hstack([tile(x, y) for x in X]) for y in Y]); h, w = z.shape; z = z.reshape(h // 2, 2, w // 2, 2).mean((1, 3))
gy, gx = np.gradient(z); light = np.clip((gx * -.7 + gy * -.7) / 160 + .42, 0, 1)
land = np.clip(np.abs(z) / 6, 0, 1); high = np.clip(z / 3000, 0, 1)
soft = np.asarray(Image.fromarray((land * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
coast = np.clip(soft * (1 - soft) * 4, 0, 1) * (1 - land)
base, sea, gold = np.array([27, 27, 31]), np.array([11, 14, 19]), np.array([212, 175, 55])
rgb = sea + (base - sea) * land[..., None] + (light * land * (.30 + .38 * high))[..., None] * (gold * .85 + np.array([42, 14, 40])) + (coast * .22)[..., None] * gold
Image.fromarray(np.clip(rgb[:-24], 0, 255).astype("uint8")).save(ROOT / "img/relief.jpg", quality=66, optimize=True, progressive=True)
