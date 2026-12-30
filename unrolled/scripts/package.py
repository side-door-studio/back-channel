#!/usr/bin/env python3
"""Makes dist/unrolled/ and dist/unrolled.zip with only what readers need. Run: python3 scripts/package.py"""
import json, pathlib, shutil, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "dist"; SITE = OUT / "unrolled"
if subprocess.run([sys.executable, str(ROOT / "scripts/validate.py")]).returncode: sys.exit("Fix the errors above first.")
if OUT.exists(): shutil.rmtree(OUT)
SITE.mkdir(parents=True)
for n in ("index.html", "icon.svg", "manifest.webmanifest", "sw.js"): shutil.copyfile(ROOT / n, SITE / n)
for n in ("css", "js", "data"): shutil.copytree(ROOT / n, SITE / n, copy_function=shutil.copyfile, ignore=shutil.ignore_patterns(".*"))
p = SITE / "data/then-now.json"; p.write_text(json.dumps([x for x in json.loads(p.read_text(encoding="utf-8")) if x["approved"]], ensure_ascii=False), encoding="utf-8")  # drafts stay home
shutil.make_archive(str(OUT / "unrolled"), "zip", SITE)
print("Ready: dist/unrolled.zip", round((OUT / "unrolled.zip").stat().st_size / 1e6, 1), "MB")
