#!/usr/bin/env python3
"""Check representative PDF page geometry, text placement and semantic page order.
Run after Chromium export. Poppler supplies text bounding boxes; visual review remains separate.
"""
import pathlib
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

folder = pathlib.Path(sys.argv[1])
expected = {"sea-color.pdf", "sea-mono.pdf", "max-strokes-mono.pdf"}
actual = {p.name for p in folder.glob("*.pdf")}
if actual != expected:
    raise SystemExit(f"Unexpected representative set: {actual!r}")
for pdf in sorted(folder.glob("*.pdf")):
    info = subprocess.check_output(["pdfinfo", str(pdf)], text=True)
    (pdf.with_suffix(".info.txt")).write_text(info, encoding="utf-8")
    if not re.search(r"^Pages:\s+2\s*$", info, re.M):
        raise SystemExit(f"{pdf.name}: expected two pages")
    bounds = subprocess.check_output(["pdftotext", "-bbox-layout", str(pdf), "-"])
    root = ET.fromstring(bounds)
    pages = root.findall(".//{*}page")
    if len(pages) != 2:
        raise SystemExit(f"{pdf.name}: wrong rendered page count")
    for i, page in enumerate(pages):
        w, h = float(page.attrib["width"]), float(page.attrib["height"])
        if abs(w - 595.28) > 2 or abs(h - 841.89) > 2:
            raise SystemExit(f"{pdf.name} page {i+1}: not A4 portrait ({w}, {h})")
        words = page.findall(".//{*}word")
        if len(words) < 12:
            raise SystemExit(f"{pdf.name} page {i+1}: blank or missing content")
        # 12 mm margins = 34 pt; allow small browser rounding, not edge clipping.
        for word in words:
            x0, y0, x1, y1 = (float(word.attrib[k]) for k in ("xMin", "yMin", "xMax", "yMax"))
            if x0 < 28 or y0 < 28 or x1 > w - 28 or y1 > h - 28:
                raise SystemExit(f"{pdf.name} page {i+1}: text outside safe area ({x0}, {y0}, {x1}, {y1})")
        text = "".join("".join(word.itertext()) for word in words)
        if "KanjiVG" not in text or "B48-STROKE-" not in text:
            raise SystemExit(f"{pdf.name} page {i+1}: missing source or worksheet ID")
        for cue in (("書き順", "なぞ", "自分") if i == 0 else ("解説", "確認", "言葉")):
            if cue not in text:
                raise SystemExit(f"{pdf.name} page {i+1}: missing {cue}")
    print(f"{pdf.name}: 2 A4 pages, required text and safe-area checks passed")
