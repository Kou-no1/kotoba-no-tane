#!/usr/bin/env python3
"""Install only the five exact scene images in the reviewed asset ZIP; no network."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import zipfile

BASE=Path(__file__).resolve().parents[1]/"data/origins"
IDS=["sun","moon","mountain","river","fire"]

def require(ok,message):
    if not ok:
        raise ValueError(message)

def records():
    lock=json.loads((BASE/"scenes-lock.json").read_text(encoding="utf-8"))
    require(lock["schemaVersion"]==1 and lock["creation"]=="GPT Images","Unexpected scene lock")
    rows=lock["entries"]
    require([r["id"] for r in rows]==IDS and "".join(r["kanji"] for r in rows)=="日月山川火","Unexpected scene set")
    for r in rows:
        require(r["file"]==r["id"]+".webp" and r["width"]==508 and r["height"]==508,"Unexpected filename or dimensions")
    return rows

def validate(raw,r):
    require(len(raw)==r["bytes"] and hashlib.sha256(raw).hexdigest()==r["sha256"],"Image mismatch: "+r["file"])
    require(raw[:4]==b"RIFF" and raw[8:12]==b"WEBP","Not WebP: "+r["file"])

def main():
    p=argparse.ArgumentParser()
    p.add_argument("zip",type=Path,nargs="?",help="Reviewed ZIP containing only data/origins/scenes/*.webp")
    args=p.parse_args()
    rows=records()
    target=BASE/"scenes"
    if args.zip:
        expected={"data/origins/scenes/"+r["file"] for r in rows}
        blobs={}
        with zipfile.ZipFile(args.zip) as z:
            require(len(z.infolist())==5 and set(z.namelist())==expected,"Unexpected ZIP entries")
            for r in rows:
                name="data/origins/scenes/"+r["file"]
                require(z.getinfo(name).file_size==r["bytes"],"Unexpected archive size")
                raw=z.read(name)
                validate(raw,r)
                dest=target/r["file"]
                require(not dest.exists() or dest.read_bytes()==raw,"Refusing to overwrite different image")
                blobs[r["file"]]=raw
        target.mkdir(parents=True,exist_ok=True)
        require({p.name for p in target.iterdir()}.issubset(set(blobs)),"Unexpected existing scene files")
        for name,raw in blobs.items():
            dest=target/name
            if not dest.exists():
                with dest.open("xb") as f:
                    f.write(raw)
    require(target.is_dir(),"Scene images not installed; supply reviewed asset ZIP")
    require({p.name for p in target.iterdir()}=={r["file"] for r in rows},"Incomplete or unexpected scene set")
    for r in rows:
        validate((target/r["file"]).read_bytes(),r)
        print(r["kanji"],r["file"],"OK")
    print("Five learning scenes verified.")

if __name__=="__main__":
    main()
