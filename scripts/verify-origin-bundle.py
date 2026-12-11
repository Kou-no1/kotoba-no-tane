#!/usr/bin/env python3
"""Verify the five reviewed historical glyphs without fetching any external data."""
import hashlib
import json
import struct
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/"data/origins"
def require(ok,msg):
    if not ok:
        raise ValueError(msg)
def sha(raw):
    return hashlib.sha256(raw).hexdigest()
def main():
    lock=json.loads((BASE/"assets-lock.json").read_text(encoding="utf-8"))
    require(lock["schemaVersion"]==1,"Unexpected lock version")
    catalogue=(BASE/"catalogue.json").read_bytes()
    require(sha(catalogue)==lock["catalogueSha256"],"Catalogue changed")
    rows=json.loads(catalogue)["entries"]
    entries=lock["entries"]
    require([r["id"] for r in entries]==["sun","moon","mountain","river","fire"],"Unexpected asset set")
    require([(r["id"],r["kanji"]) for r in rows]==[(r["id"],r["kanji"]) for r in entries],"Catalogue mismatch")
    if len(sys.argv)>1:
        source=Path(sys.argv[1])
        report_raw=(source/"image-report.json").read_bytes()
        require(sha(report_raw)==lock["reportSha256"],"Review report changed")
        report=json.loads(report_raw)
        require(len(report)==len(entries),"Review report incomplete")
        for item,meta,rec in zip(entries,report,rows):
            raw=(source/"originals"/(item["id"]+".svg")).read_bytes()
            require(meta["kanji"]==item["kanji"] and meta["sourceRevision"]==item["revision"],"Source revision mismatch")
            require(meta["sourceSHA1"]==hashlib.sha1(raw).hexdigest()==item["sourceSHA1"],"Original SHA-1 mismatch")
            require(meta["sourceSHA256"]==sha(raw)==item["sourceSHA256"],"Original SHA-256 mismatch")
            require(meta["rasterSHA256"]==item["rasterSHA256"],"Raster report mismatch")
            require(meta["sourcePage"]==rec["asset"]["page"] and meta["license"]==rec["asset"]["license"],"Attribution mismatch")
        folder=source/"images"
    else:
        folder=BASE/"images"
    require({p.name for p in folder.iterdir()}=={e["id"]+".png" for e in entries},"Unexpected image directory contents")
    for e in entries:
        raw=(folder/(e["id"]+".png")).read_bytes()
        require(sha(raw)==e["rasterSHA256"],"Raster hash mismatch: "+e["id"])
        require(raw[:8]==b"\x89PNG\r\n\x1a\n" and raw[12:16]==b"IHDR","Not PNG")
        require(struct.unpack(">II",raw[16:24])==(600,600),"Wrong raster dimensions")
        print(e["kanji"],"verified")
    print("Five pinned historical glyphs verified.")
if __name__=="__main__":
    main()
