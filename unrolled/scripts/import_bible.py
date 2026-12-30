#!/usr/bin/env python3
"""Turns the Berean Standard Bible (public domain) into one small file per book.
Get the source once: https://bible.helloao.org/api/BSB/complete.simple.json
Run: python3 scripts/import_bible.py path/to/complete.simple.json"""
import json, pathlib, sys
OUT = pathlib.Path(__file__).resolve().parent.parent / "data/bible"
OUT.mkdir(parents=True, exist_ok=True)
index = []
for b in json.load(open(sys.argv[1], encoding="utf-8"))["books"]:
    chapters, words = [], []
    for c in b["chapters"]:
        rows, n = [], 0  # "¶" starts a paragraph, ["h", text] is a heading, [number, text] is a verse, a third item 1 marks poetry
        for x in c["chapter"]["content"]:
            t = x["type"]
            if t == "line_break":
                if rows and rows[-1] != "¶": rows.append("¶")
            elif t == "heading": rows.append(["h", x["text"]])
            elif t == "hebrew_subtitle": rows.append(["s", x["text"]])
            else:
                rows.append([x["number"], x["text"], 1] if "poem" in x else [x["number"], x["text"]]); n += len(x["text"].split())
        chapters.append(rows); words.append(n)
    json.dump({"id": b["id"], "name": b["commonName"], "chapters": chapters}, open(OUT / f"{b['id']}.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    index.append({"id": b["id"], "name": b["commonName"], "words": words})
json.dump(index, open(OUT / "index.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(index), "books,", sum(len(b["words"]) for b in index), "chapters,", sum(map(lambda b: sum(b["words"]), index)), "words")
