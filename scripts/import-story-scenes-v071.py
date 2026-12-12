#!/usr/bin/env python3
"""Import only the six reviewed local story images, with no overwrite of other files."""
import argparse, hashlib, json, struct, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
LOCK=ROOT/"data/language/story-scenes-lock.json"
MARKER=ROOT/"kotoba-story-scenes-ready.js"
OFF=b'"use strict";\nwindow.KotobaStoryScenesReady=false;\n'
ON=b'"use strict";\nwindow.KotobaStoryScenesReady=true;\n'
LOCK_SHA="e2ab1296f47cfe2540c046bb164e03a3b103e504841f76fa598e17e804286072"
def require(x,msg):
    if not x: raise ValueError(msg)
def check_bytes(row,raw):
    require(len(raw)==row["bytes"],"byte count: "+row["file"])
    require(hashlib.sha256(raw).hexdigest()==row["sha256"],"SHA-256: "+row["file"])
    require(hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()==row["gitBlobSha1"],"Git blob: "+row["file"])
    require(raw[:4]==b"RIFF" and raw[8:16]==b"WEBPVP8 ","WebP format")
    require(tuple(x&0x3fff for x in struct.unpack("<HH",raw[26:30]))==(508,508),"WebP dimensions")
def locked():
    raw=LOCK.read_bytes()
    require(hashlib.sha256(raw).hexdigest()==LOCK_SHA,"Lock changed")
    d=json.loads(raw)
    require(d["schemaVersion"]==1 and d["collectionId"]=="story-scenes-01","Lock schema")
    rows=d["entries"]
    require([(r["storyId"],r["eventId"],r["file"]) for r in rows]==[(s,"e"+str(i),"data/language/story-scenes/"+s+"-e"+str(i)+".webp") for s in ("park","salad") for i in range(3)],"Lock coverage")
    return raw,rows
def state(rows):
    marker=MARKER.read_bytes();require(marker in (OFF,ON),"Unknown marker")
    folder=ROOT/"data/language/story-scenes"
    require(not folder.is_symlink(),"Refuse symbolic link")
    files=sorted(x.name for x in folder.iterdir()) if folder.exists() else []
    if marker==OFF:
        require(not files,"Partial unregistered files; inspect before retry")
        return 0
    require(files==sorted(Path(r["file"]).name for r in rows),"Incomplete set")
    for r in rows:
        p=ROOT/r["file"];require(p.is_file() and not p.is_symlink(),"Unexpected file");check_bytes(r,p.read_bytes())
    return len(rows)
def main():
    require(not (ROOT/"data/language/story-scenes-02-lock.json").exists(),"v0.71 importer is retired after v0.72; use check-story-scenes-v072.py")
    p=argparse.ArgumentParser()
    p.add_argument("archive",nargs="?",type=Path)
    p.add_argument("--check-state",action="store_true")
    a=p.parse_args();raw,rows=locked()
    if a.check_state:
        require(a.archive is None,"Choose one operation");print("Registered story scenes:",state(rows));return
    require(a.archive is not None,"Supply the reviewed asset ZIP")
    marker=MARKER.read_bytes();require(marker in (OFF,ON),"Unknown marker")
    expected={r["file"] for r in rows}|{"data/language/story-scenes-lock.json"}
    data={}
    with zipfile.ZipFile(a.archive) as z:
        require(set(z.namelist())==expected and len(z.namelist())==len(expected),"Unexpected archive paths")
        require(z.getinfo("data/language/story-scenes-lock.json").file_size==len(raw),"Lock size")
        require(z.read("data/language/story-scenes-lock.json")==raw,"Archive lock mismatch")
        for r in rows:
            require(z.getinfo(r["file"]).file_size==r["bytes"],"Archive size")
            b=z.read(r["file"]);check_bytes(r,b);data[r["file"]]=b
    folder=ROOT/"data/language/story-scenes"
    require(not folder.is_symlink(),"Refuse symbolic link")
    if folder.exists(): require(all(x.name in {Path(r["file"]).name for r in rows} and x.is_file() and not x.is_symlink() for x in folder.iterdir()),"Unexpected existing assets")
    for filename,b in data.items():
        dst=ROOT/filename
        require(not dst.is_symlink() and (not dst.exists() or dst.read_bytes()==b),"Refuse to overwrite different asset: "+filename)
    folder.mkdir(parents=True,exist_ok=True)
    for filename,b in data.items():
        dst=ROOT/filename
        if not dst.exists():
            with dst.open("xb") as f: f.write(b)
    # Check every written file before enabling the UI. Existing assets are never replaced.
    for r in rows: check_bytes(r,(ROOT/r["file"]).read_bytes())
    if marker==OFF: MARKER.write_bytes(ON)
    require(state(rows)==6,"Incomplete import")
    print("Six exact story illustrations verified. Review git diff before committing; no publication.")
if __name__=="__main__": main()
