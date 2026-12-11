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
expected = {"sea-color.pdf", "sea-mono.pdf", "max-strokes-mono.pdf", "batch-mono.pdf", "staged-mono.pdf", "contrast-color.pdf", "contrast-mono.pdf", "contrast-batch-mono.pdf", "contrast-visual-color.pdf", "contrast-visual-mono.pdf", "contrast-course-mono.pdf", "contrast-review-color.pdf", "contrast-review-mono.pdf", "contrast-review-batch-mono.pdf"}
actual = {p.name for p in folder.glob("*.pdf")}
if actual != expected:
    raise SystemExit(f"Unexpected representative set: {actual!r}")
for pdf in sorted(folder.glob("*.pdf")):
    info = subprocess.check_output(["pdfinfo", str(pdf)], text=True)
    (pdf.with_suffix(".info.txt")).write_text(info, encoding="utf-8")
    page_count = 7 if pdf.name == "contrast-course-mono.pdf" else 8 if pdf.name == "staged-mono.pdf" else 4 if pdf.name in ("batch-mono.pdf", "contrast-batch-mono.pdf", "contrast-review-batch-mono.pdf") else 2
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
        stage = pdf.name == "staged-mono.pdf" and i in (2, 3, 6, 7)
        if pdf.name == "contrast-course-mono.pdf" and i == 3:
            if "B48-COURSE-" not in text or "内蔵教材" not in text:
                raise SystemExit(f"{pdf.name}: missing family course ID or source")
            cues = ("家庭学習", "理由", "見比べる")
        elif pdf.name.startswith("contrast-review-"):
            if "B48-REVIEW-" not in text or "内蔵教材" not in text:
                raise SystemExit(f"{pdf.name} page {i+1}: missing review ID or source")
            cues = ("復習ワーク", "理由", "読み") if i < page_count // 2 else ("復習解説", "答え", "理由")
            if i < page_count // 2 and "答え：" in text:
                raise SystemExit(f"{pdf.name}: answer on student page")
        elif pdf.name.startswith("contrast-"):
            if "B48-CONTRAST-" not in text or "内蔵教材" not in text:
                raise SystemExit(f"{pdf.name} page {i+1}: missing contrast source or ID")
            cues = ("選ぶことば", "理由") if i < page_count // 2 else ("解説", "答え", "意味")
            if i < page_count // 2 and "答え：" in text:
                raise SystemExit(f"{pdf.name}: answer on student page")
        elif stage:
            if "B48-STAGE-" not in text or "内蔵教材" not in text:
                raise SystemExit(f"{pdf.name} page {i+1}: missing vocabulary source or worksheet ID")
            cues = ("熟語", "読み") if i in (2, 6) else ("文章", "漢字")
            if i >= 4:
                cues += ("解説", "答え")
            elif "答え：" in text:
                raise SystemExit(f"{pdf.name} page {i+1}: answer on student page")
        else:
            if "KanjiVG" not in text or "B48-STROKE-" not in text:
                raise SystemExit(f"{pdf.name} page {i+1}: missing source or worksheet ID")
            cues = ("書き順", "なぞ", "自分") if i < page_count // 2 else ("解説", "確認", "言葉")
        for cue in cues:
            if cue not in text:
                raise SystemExit(f"{pdf.name} page {i+1}: missing {cue}")
    print(f"{pdf.name}: {page_count} A4 pages, required text and safe-area checks passed")
