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
expected = {"sea-color.pdf", "sea-mono.pdf", "max-strokes-mono.pdf", "batch-mono.pdf"}
actual = {p.name for p in folder.glob("*.pdf")}
if actual != expected:
    raise SystemExit(f"Unexpected representative set: {actual!r}")
for pdf in sorted(folder.glob("*.pdf")):
    info = subprocess.check_output(["pdfinfo", str(pdf)], text=True)
    (pdf.with_suffix(".info.txt")).write_text(info, encoding="utf-8")
    page_count = 4 if pdf.name == "batch-mono.pdf" else 2
    if not re.search(r"^Pages:\s+" + str(page_count) + r"\s*$", info, re.M):
        raise SystemExit(f"{pdf.name}: expected {page_count} pages")
    bounds = subprocess.check_output(["pdftotext", "-bbox-layout", str(pdf), "-"])
    root = ET.fromstring(bounds)
    pages = root.findall(".//{*}page")
    if len(pages) != page_count:
        raise SystemExit(f"{pdf.name}: wrong rendered page count")
    for i, page in enumerate(pages):
        w, h = float(page.attrib["width"]), float(page.attrib["height"])
        if abs(w - 595.28) > 2 or abs(h - 841.89) > 2:
            raise SystemExit(f"{pdf.name} page {i+1}: not A4 portrait ({w}, {h})")
        words = page.findall(".//{*}word")
        if len(words) < 12:
            raise SystemExit(f"{pdf.name} page {i+1}: blank or missing content")
        # PDF text bounds include font ascent/descent rather than just visible ink.
        # Check gross text overflow, then independently inspect the rendered ink margin.
        for word in words:
            x0, y0, x1, y1 = (float(word.attrib[k]) for k in ("xMin", "yMin", "xMax", "yMax"))
            if x0 < 18 or y0 < 18 or x1 > w - 18 or y1 > h - 18:
                raise SystemExit(f"{pdf.name} page {i+1}: text outside safe area ({x0}, {y0}, {x1}, {y1})")
        # Render actual pixels in portable graymap (no image library dependency).
        pgm = subprocess.check_output(["pdftoppm", "-f", str(i+1), "-l", str(i+1), "-singlefile", "-r", "150", "-gray", str(pdf)])
        header = re.match(rb"P5\s+(\d+)\s+(\d+)\s+255\n", pgm)
        if not header:
            raise SystemExit(f"{pdf.name} page {i+1}: unexpected PGM header")
        pw, ph = (int(v) for v in header.groups())
        pixels = pgm[header.end():]
        if len(pixels) != pw * ph:
            raise SystemExit(f"{pdf.name} page {i+1}: incomplete raster")
        margin = int(11 * 150 / 25.4)
        # Accept small printer/raster rounding; all dark content must be inside 11 mm.
        for y in range(ph):
            row = pixels[y*pw:(y+1)*pw]
            border = row if y < margin or y >= ph-margin else row[:margin] + row[-margin:]
            if min(border, default=255) < 220:
                raise SystemExit(f"{pdf.name} page {i+1}: rendered ink outside 11 mm margin")
        text = "".join("".join(word.itertext()) for word in words)
        if "KanjiVG" not in text or "B48-STROKE-" not in text:
            raise SystemExit(f"{pdf.name} page {i+1}: missing source or worksheet ID")
        for cue in (("書き順", "なぞ", "自分") if i < page_count // 2 else ("解説", "確認", "言葉")):
            if cue not in text:
                raise SystemExit(f"{pdf.name} page {i+1}: missing {cue}")
    print(f"{pdf.name}: {page_count} A4 pages, required text and safe-area checks passed")
