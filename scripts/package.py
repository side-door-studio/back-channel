#!/usr/bin/env python3
"""Makes dist/atlas-site.zip and dist/atlas-site/ with only the files visitors need. Run: python3 scripts/package.py"""
import pathlib, shutil, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "dist"; SITE = OUT / "atlas-site"
if subprocess.run([sys.executable, str(ROOT / "scripts/validate.py")]).returncode: sys.exit("Fix the errors above first.")
if OUT.exists(): shutil.rmtree(OUT)
SITE.mkdir(parents=True)
for n in ("index.html", "icon.svg", "manifest.webmanifest", "sw.js"): shutil.copyfile(ROOT / n, SITE / n)
for n in ("css", "js", "data"): shutil.copytree(ROOT / n, SITE / n, copy_function=shutil.copyfile, ignore=shutil.ignore_patterns(".*", "schema", "archive"))
shutil.make_archive(str(OUT / "atlas-site"), "zip", SITE)
print("Ready:", "dist/atlas-site.zip", round((OUT / "atlas-site.zip").stat().st_size / 1024), "KB")
