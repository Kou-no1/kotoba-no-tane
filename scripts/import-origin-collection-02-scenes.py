#!/usr/bin/env python3
"""Install the exact five reviewed collection-02 WebP files from the asset ZIP.
No network, no git or deployment. Write activation marker only after validation.
"""
import argparse
import hashlib
import json
import struct
import zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/"data/origins"
LOCK=BASE/"collection-02-scenes-lock.json"
STATE=BASE/"collection-02-scenes-ready.json"
TARGET=BASE/"collection-02/scenes"
LOCK_SHA="b4e69997976c051c1519902511abcb90f2ed3702a50305cabc6d09e700c047e2"
IDS=["tree","water","person","eye","mouth"]
PENDING={"schemaVersion":1,"collectionId":"02","ready":False}
READY={"schemaVersion":1,"collectionId":"02","lockSha256":LOCK_SHA,"ids":IDS}
def require(ok,msg):
    if not ok:
        raise ValueError(msg)
def sha(b):
    return hashlib.sha256(b).hexdigest()
def validate(raw,row):
    require(len(raw)==row["bytes"] and sha(raw)==row["sha256"],"Wrong image bytes: "+row["file"])
    require(len(raw)>=30 and raw[:4]==b"RIFF" and raw[8:16]==b"WEBPVP8 " and raw[23:26]==b"\x9d\x01\x2a","Invalid WebP: "+row["file"])
    require(struct.unpack_from("<I",raw,4)[0]+8==len(raw),"RIFF size mismatch")
    w,h=struct.unpack_from("<HH",raw,26)
    require((w&0x3fff,h&0x3fff)==(508,508),"Wrong image dimensions")
def main():
    p=argparse.ArgumentParser()
    p.add_argument("zip",type=Path,nargs="?",help="Reviewed collection-02 scene asset ZIP")
    args=p.parse_args()
    raw_lock=LOCK.read_bytes()
    require(sha(raw_lock)==LOCK_SHA,"Unexpected review lock")
    rows=json.loads(raw_lock)["entries"]
    require([r["id"] for r in rows]==IDS and "".join(r["kanji"] for r in rows)=="木水人目口","Unexpected scene IDs")
    state=json.loads(STATE.read_bytes())
    require(state in (PENDING,READY),"Unexpected current activation marker")
    expected={r["file"] for r in rows}
    if args.zip:
        names={"data/origins/collection-02-scenes-lock.json","data/origins/collection-02-scenes-ready.json"}|{"data/origins/collection-02/scenes/"+f for f in expected}
        blobs={}
        with zipfile.ZipFile(args.zip) as z:
            require(len(z.infolist())==len(names) and set(z.namelist())==names,"Unexpected archive entries")
            require(z.getinfo("data/origins/collection-02-scenes-lock.json").file_size==len(raw_lock),"Wrong archive lock size")
            require(z.read("data/origins/collection-02-scenes-lock.json")==raw_lock,"Wrong archive lock")
            marker_name="data/origins/collection-02-scenes-ready.json"
            require(z.getinfo(marker_name).file_size<=1024,"Oversized activation marker")
            require(json.loads(z.read(marker_name))==READY,"Wrong activation marker")
            for r in rows:
                name="data/origins/collection-02/scenes/"+r["file"]
                require(z.getinfo(name).file_size==r["bytes"],"Wrong archive image size")
                raw=z.read(name);validate(raw,r)
                dest=TARGET/r["file"]
                require(not dest.exists() or dest.read_bytes()==raw,"Refusing to overwrite a different image")
                blobs[r["file"]]=raw
        TARGET.mkdir(parents=True,exist_ok=True)
        require({p.name for p in TARGET.iterdir()}.issubset(expected),"Unexpected scene directory content")
        for name,raw in blobs.items():
            dest=TARGET/name
            if not dest.exists():
                with dest.open("xb") as f:
                    f.write(raw)
        for r in rows:
            validate((TARGET/r["file"]).read_bytes(),r)
        tmp=STATE.with_suffix(".tmp")
        with tmp.open("x",encoding="utf8") as f:
            f.write(json.dumps(READY,ensure_ascii=False,indent=2)+"\n")
        tmp.replace(STATE)
        state=READY
    if state==PENDING:
        require(not TARGET.exists() or not list(TARGET.iterdir()),"Pending marker with partial scene files")
        print("Collection 02 scenes: staged lock only; not activated.")
        return
    require(TARGET.is_dir() and {p.name for p in TARGET.iterdir()}==expected,"Incomplete scene set")
    for r in rows:
        validate((TARGET/r["file"]).read_bytes(),r)
    print("Collection 02 scenes: five exact WebP files verified.")
if __name__=="__main__":
    main()
