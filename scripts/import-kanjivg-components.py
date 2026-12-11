#!/usr/bin/env python3
"""Extract structural stroke groups from the pinned KanjiVG SVGs, not etymology."""
import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

VERSION = "r20250816"
STROKE_SHA = "8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6"
ARCHIVE_SHA = "69a2944ec1183086fdee5ba9c1f48bc306b867480a95b2f337f3203bf50689a3"
SVG = "{http://www.w3.org/2000/svg}"
KVG = "{http://kanjivg.tagaini.net}"

def require(ok, message):
    if not ok:
        raise ValueError(message)

def extract(raw, k, record):
    require(len(raw) <= 250000 and not re.search(br"<!ENTITY",raw,re.I), "unsafe SVG: "+k)
    root = ET.fromstring(raw)
    hexid = f"{ord(k):05x}"
    prefix = "kvg:"+hexid
    require(root.tag == SVG+"svg" and root.get("viewBox") == "0 0 109 109", "viewBox: "+k)
    candidates = [g for g in root.iter(SVG+"g") if g.get("id")==prefix]
    require(len(candidates)==1 and candidates[0].get(KVG+"element")==k,"root character: "+k)
    main = candidates[0]
    paths = list(main.iter(SVG+"path"))
    require(len(paths)==record["strokeCount"],"stroke count: "+k)
    for i,p in enumerate(paths,1):
        require(p.get("id")==f"{prefix}-s{i}" and p.get("d")==record["strokes"][i-1]["d"],f"path mismatch: {k} {i}")
    def indices(el):
        return [int(p.get("id").split("-s")[-1]) for p in el.iter(SVG+"path")]
    def group(el, strokes):
        return {"element":el.get(KVG+"element",""),"position":el.get(KVG+"position",""),"strokes":strokes}
    groups=[]
    loose=[]
    for child in main:
        if child.tag==SVG+"path":
            loose.extend(indices(child))
        elif child.tag==SVG+"g":
            if loose:
                groups.append({"element":"","position":"","strokes":loose})
                loose=[]
            ix=indices(child)
            if ix:
                groups.append(group(child,ix))
        else:
            require(not indices(child),"unexpected child with stroke paths: "+k)
    if loose:
        groups.append({"element":"","position":"","strokes":loose})
    # A character with only individual paths is one group, not invented components.
    if len(groups)==1 and not groups[0]["element"]:
        groups[0]["element"]=k
    require(sorted(i for g in groups for i in g["strokes"])==list(range(1,len(paths)+1)), "partition: "+k)
    radicals=[]
    for el in main.iter(SVG+"g"):
        kind=el.get(KVG+"radical","")
        label=el.get(KVG+"element","")
        ix=indices(el)
        if kind in ("general","tradit") and label and ix:
            radicals.append({"element":label,"original":el.get(KVG+"original",""),"kind":kind,"strokes":ix})
    return {"grade":record["grade"],"groups":groups,"radicals":radicals}

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("source",type=Path)
    ap.add_argument("strokes",type=Path)
    ap.add_argument("output",type=Path)
    ap.add_argument("--pilot",action="store_true")
    a=ap.parse_args()
    raw=a.strokes.read_bytes()
    require(hashlib.sha256(raw).hexdigest()==STROKE_SHA,"stroke JSON hash mismatch")
    data=json.loads(raw)
    require(data["complete"] and len(data["characters"])==1026,"full stroke dataset required")
    files={}
    for p in a.source.rglob("*.svg"):
        if re.fullmatch(r"[0-9a-f]{5}\.svg",p.name):
            require(p.name not in files,"duplicate source file "+p.name)
            files[p.name]=p
    result={}
    for k,r in data["characters"].items():
        name=r["sourceFile"]
        if name not in files and a.pilot:
            continue
        require(name in files,"missing source "+name)
        result[k]=extract(files[name].read_bytes(),k,r)
    require(len(result)==(12 if a.pilot else 1026),"coverage")
    output={"schemaVersion":1,"complete":not a.pilot,"expectedCount":1026,
            "source":{"name":"KanjiVG","version":VERSION,"license":"CC BY-SA 3.0","strokeSha256":STROKE_SHA,
                      "archiveSha256":ARCHIVE_SHA,"method":"root-child-stroke-groups-v1"},
            "characters":result}
    payload=(json.dumps(output,ensure_ascii=False,separators=(",",":"))+"\n").encode()
    a.output.parent.mkdir(parents=True,exist_ok=True)
    require(not a.output.exists() or a.output.read_bytes()==payload,"refusing to replace different output")
    a.output.write_bytes(payload)
    print(json.dumps({"characters":len(result),"groups":sum(len(r["groups"]) for r in result.values()),
        "multiGroup":sum(len(r["groups"])>1 for r in result.values()),
        "strokes":sum(len(g["strokes"]) for r in result.values() for g in r["groups"]),
        "radicalGroups":sum(len(r["radicals"]) for r in result.values()),
        "sha256":hashlib.sha256(payload).hexdigest()},ensure_ascii=False))
if __name__=="__main__":
    main()
