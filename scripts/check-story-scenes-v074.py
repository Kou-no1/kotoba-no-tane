#!/usr/bin/env python3
"""Verify four independently locked illustration collections. Read-only."""
import hashlib,json,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def require(ok,msg):
    if not ok: raise ValueError(msg)
def main():
    sets=[
        ("story-scenes-lock.json","e2ab1296f47cfe2540c046bb164e03a3b103e504841f76fa598e17e804286072","story-scenes-01",["park","salad"]),
        ("story-scenes-02-lock.json","3fa51fd38261c178924e06ceda11ae7f83e54036bdded6ffe396e9c8bb14aaa2","story-scenes-02",["rainy","letter"]),
        ("story-scenes-03-lock.json","b7c795e09e3cde8ce33f88ece8bbad1d3190ffd96b389dad342ea87c948817e9","story-scenes-03",["train","moon"]),
        ("story-scenes-04-lock.json","33645ebd3f3718a5e28d455478d76c5d067f0949df0c54380eedc4926d96c251","story-scenes-04",["fish"]),
        ("story-scenes-05-lock.json","a3e001d142fa2884d599875c6f2cb4ddf15fb6cca5ccca7cf2a6408b47b1be59","story-scenes-05",["music"])
    ]
    paths=[]
    for filename,digest,collection,stories in sets:
        lock=(ROOT/"data/language"/filename).read_bytes()
        require(hashlib.sha256(lock).hexdigest()==digest,"Changed lock: "+filename)
        data=json.loads(lock)
        require(data["schemaVersion"]==1 and data["collectionId"]==collection,"Wrong lock schema")
        require([(r["storyId"],r["eventId"],r["file"]) for r in data["entries"]]==[(s,"e"+str(i),"data/language/story-scenes/"+s+"-e"+str(i)+".webp") for s in stories for i in range(3)],"Wrong coverage")
        for r in data["entries"]:
            p=ROOT/r["file"]
            require(p.is_file() and not p.is_symlink(),"Missing asset")
            raw=p.read_bytes()
            require(len(raw)==r["bytes"] and hashlib.sha256(raw).hexdigest()==r["sha256"],"Hash: "+r["file"])
            require(hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()==r["gitBlobSha1"],"Git hash: "+r["file"])
            require(raw[:4]==b"RIFF" and raw[8:16]==b"WEBPVP8 " and tuple(x&0x3fff for x in struct.unpack("<HH",raw[26:30]))==(508,508),"WebP dimensions")
            paths.append(p.name)
    folder=ROOT/"data/language/story-scenes"
    require(not folder.is_symlink(),"Unexpected folder")
    require(sorted(x.name for x in folder.iterdir())==sorted(paths),"Wrong asset set")
    require((ROOT/"kotoba-story-scenes-ready.js").read_text(encoding="utf8")=='"use strict";\nwindow.KotobaStoryScenesReady=true;\n',"Wrong marker")
    require((ROOT/"kotoba-story-scene-index.js").read_text(encoding="utf8")=='"use strict";\nwindow.KotobaStoryIllustratedIds=Object.freeze(["park","salad","rainy","letter","train","moon","fish","music"]);\n',"Wrong index")
    print("24 exact WebP illustrations / 8 complete stories verified")
if __name__=="__main__": main()
