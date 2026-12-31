#!/usr/bin/env python3
"""Makes dist/red-letter-codex/ and dist/red-letter-codex.zip with only what readers need. Run: python3 scripts/package.py"""
import json, pathlib, shutil, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "dist"; SITE = OUT / "red-letter-codex"
if subprocess.run([sys.executable, str(ROOT / "scripts/validate.py")]).returncode: sys.exit("Fix the errors above first.")
if OUT.exists(): shutil.rmtree(OUT)
SITE.mkdir(parents=True)
for n in ("index.html", "icon.svg", "manifest.webmanifest", "sw.js"): shutil.copyfile(ROOT / n, SITE / n)
for n in ("css", "js", "data", "img"): shutil.copytree(ROOT / n, SITE / n, copy_function=shutil.copyfile, ignore=shutil.ignore_patterns(".*"))
p = SITE / "data/studyData.json"; study = json.loads(p.read_text(encoding="utf-8"))
for d in study["days"]: d["news"] = [n for n in d.get("news", []) if n["approved"]]  # drafts stay home
p.write_text(json.dumps(study, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
shutil.make_archive(str(OUT / "red-letter-codex"), "zip", SITE)
print("Ready: dist/red-letter-codex.zip", round((OUT / "red-letter-codex.zip").stat().st_size / 1e6, 1), "MB")
