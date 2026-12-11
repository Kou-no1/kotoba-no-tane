#!/usr/bin/env python3
"""Extract the official Joyo table's readings, not guessed readings or school stages."""
import argparse
import hashlib
import json
import re
import unicodedata
from html.parser import HTMLParser
from pathlib import Path

SOURCE = "https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/index.html"
TERMS = "https://www.mext.go.jp/b_menu/1351168.htm"
STAGES = "https://www.mext.go.jp/a_menu/shotou/new-cs/1385768.htm"
COUNTS = [80, 160, 200, 202, 193, 191]
ON = re.compile(r"^[ァ-ヺー]+$")
KUN = re.compile(r"^[ぁ-ゖー]+$")

class Tables(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.tables = []

    def finish_cell(self, t):
        if t["cell"] is not None:
            t["row"].append("".join(t["cell"]))
            t["cell"] = None

    def finish_row(self, t):
        if t["row"] is not None:
            self.finish_cell(t)
            if t["row"]:
                t["rows"].append(t["row"])
            t["row"] = None

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.stack.append({"rows": [], "row": None, "cell": None})
            return
        if not self.stack:
            return
        t = self.stack[-1]
        if tag == "tr":
            self.finish_row(t)
            t["row"] = []
        elif tag in ("td", "th") and t["row"] is not None:
            self.finish_cell(t)
            t["cell"] = []
        elif tag in ("br", "p", "div", "li") and t["cell"] is not None:
            t["cell"].append("\n")

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in ("br", "img", "input", "hr", "meta", "link"):
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if not self.stack:
            return
        t = self.stack[-1]
        if tag in ("td", "th"):
            self.finish_cell(t)
        elif tag == "tr":
            self.finish_row(t)
        elif tag == "table":
            self.finish_row(t)
            self.tables.append(self.stack.pop()["rows"])
        elif tag in ("p", "div", "li") and t["cell"] is not None:
            t["cell"].append("\n")

    def handle_data(self, data):
        if self.stack and self.stack[-1]["cell"] is not None:
            self.stack[-1]["cell"].append(data)

def decode(raw):
    for enc in ("utf-8-sig", "cp932", "euc_jp"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    raise ValueError("unknown source encoding")

def extract(raw, curriculum, expected_source=2136):
    p = Tables()
    p.feed(decode(raw))
    p.close()
    tables = [rows for rows in p.tables if any(
        len(r) >= 2 and re.sub(r"\s+", "", r[0]) == "漢字"
        and re.sub(r"\s+", "", r[1]) == "音訓" for r in rows)]
    if not tables:
        raise ValueError("official table header missing")
    seen, selected = set(), {}
    for rows in tables:
        for row in rows:
            if len(row) < 2:
                continue
            literal = row[0].strip()
            if not literal or not unicodedata.name(literal[0], "").startswith(
                ("CJK UNIFIED IDEOGRAPH", "CJK COMPATIBILITY IDEOGRAPH")
            ):
                continue
            if re.sub(r"\s+", "", literal) == "漢字":
                continue
            k = literal[0]
            if k in seen:
                raise ValueError("duplicate source character: " + k)
            seen.add(k)
            if k not in curriculum:
                continue
            # Do not normalize the character or infer missing readings from examples.
            # Whitespace separates entries; ignore layout indentation, not reading text.
            readings = re.split(r"\s+", row[1].strip())
            if not readings or any(not (ON.fullmatch(v) or KUN.fullmatch(v)) for v in readings):
                raise ValueError("unexpected reading syntax for " + k + ": " + repr(row[1]))
            if len(set(readings)) != len(readings):
                raise ValueError("duplicate readings for " + k)
            selected[k] = {"grade": curriculum[k],
                           "on": [v for v in readings if ON.fullmatch(v)],
                           "kun": [v for v in readings if KUN.fullmatch(v)]}
    if len(seen) != expected_source:
        raise ValueError(f"source row count {len(seen)} != {expected_source}")
    if set(selected) != set(curriculum):
        raise ValueError("missing characters: " + "".join(k for k in curriculum if k not in selected))
    return {"schemaVersion": 1, "expectedCount": len(curriculum),
            "source": {"name": "文化庁 常用漢字表の音訓索引",
                       "edition": "2010-11-30", "url": SOURCE, "terms": TERMS,
                       "stageGuide": STAGES, "stage": "not-assigned",
                       "sourceCount": len(seen), "sha256": hashlib.sha256(raw).hexdigest(),
                       "changes": "本表の音訓列を教育漢字に絞り、音・訓に分けて再構成。学校段階、用法の限定、付表、備考、送り仮名の区切りは未収録。"},
            "characters": {k: selected[k] for k in curriculum}}

def grades(file):
    m = re.search(r"const GRADES=(\[[^\n]*\]);", file.read_text(encoding="utf-8"))
    if not m:
        raise ValueError("GRADES missing")
    rows = json.loads(m.group(1))
    result = {k: i+1 for i, row in enumerate(rows) for k in row}
    if [len(r) for r in rows] != COUNTS or len(result) != 1026:
        raise ValueError("curriculum mismatch")
    return result

def self_test():
    sample = """<table><tr><th>漢字</th><th>音訓</th><th>例</th><th>備考</th></tr>
    <tr><td>海（海）</td><td><span>カイ</span><br />うみ</td><td>海岸</td><td></td></tr>
    <tr><td>学（學）</td><td><p>ガク</p><p>まなぶ</p></td><td>学習</td><td></td></tr>
    <tr><td>茨</td><td>　いばら</td><td></td><td>茨城県</td></tr></table>"""
    data = extract(sample.encode(), {"海": 2, "学": 1, "茨": 4}, 3)
    assert data["characters"]["海"] == {"grade": 2, "on": ["カイ"], "kun": ["うみ"]}
    assert data["characters"]["学"]["kun"] == ["まなぶ"]
    assert data["characters"]["茨"]["on"] == []
    for broken in (sample.replace("カイ", "invalid"), sample.replace("茨</td>", "海</td>"),
                   sample.replace("音訓", "other"), sample.replace("まなぶ", "ガク")):
        try:
            extract(broken.encode(), {"海": 2, "学": 1, "茨": 4}, 3)
        except ValueError:
            continue
        raise AssertionError("accepted malformed source")
    print("Joyo importer fixture tests passed")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source", nargs="?", type=Path)
    parser.add_argument("output", nargs="?", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    if not args.source or not args.output:
        parser.error("source and output are required")
    curriculum = grades(Path(__file__).resolve().parents[1] / "kotoba-core.js")
    raw = args.source.read_bytes()
    if not 10000 < len(raw) < 20_000_000:
        raise ValueError("unexpected source size")
    data = extract(raw, curriculum)
    for k, on, kun in (("海", ["カイ"], ["うみ"]), ("学", ["ガク"], ["まなぶ"]),
                       ("一", ["イチ", "イツ"], ["ひと", "ひとつ"])):
        if data["characters"][k]["on"] != on or data["characters"][k]["kun"] != kun:
            raise ValueError("reference anchor differs: " + k)
    payload = (json.dumps(data, ensure_ascii=False, separators=(",", ":"))+"\n").encode()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    # Do not overwrite a reviewed data file silently.
    if args.output.exists() and args.output.read_bytes() != payload:
        raise ValueError("output already exists with different content")
    args.output.write_bytes(payload)
    print(json.dumps({"characters": len(curriculum), "sourceCount": data["source"]["sourceCount"],
                      "on": sum(len(v["on"]) for v in data["characters"].values()),
                      "kun": sum(len(v["kun"]) for v in data["characters"].values()),
                      "sourceSha256": data["source"]["sha256"],
                      "dataSha256": hashlib.sha256(payload).hexdigest()}, ensure_ascii=False))
if __name__ == "__main__":
    main()
