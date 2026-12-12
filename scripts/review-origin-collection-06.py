#!/usr/bin/env python3
"""Fetch source-checked CC0/PD candidates into a separate review artifact.
Visual inspection is required before runtime inclusion. Existing collections are read-only.
"""
import argparse
import hashlib
import json
import re
import runpy
import struct
import subprocess
import urllib.parse
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
LEDGER=ROOT/"data/origins/collection-06-historical-review.json"
# Reuse the established bounded HTTPS, retry, SVG and digest checks.
helpers=runpy.run_path(str(ROOT/"scripts/review-origin-collection-02.py"))
require=helpers["require"]
get=helpers["get"]
sha1hex=helpers["sha1hex"]
verify_svg=helpers["verify_svg"]
EXPECTED=[("田","field","田-oracle.svg"),("雨","rain","雨-oracle.svg"),("魚","fish","魚-oracle.svg"),("鳥","bird","鳥-oracle.svg"),("馬","horse","馬-oracle-4.svg"),("牛","cow","牛-oracle.svg")]

def validate_ledger(data):
    require(data["schemaVersion"]==1 and data["collectionId"]=="06" and data["status"]=="review-only","Wrong review ledger")
    rows=data["entries"]
    require([(r["kanji"],r["id"],r["file"]) for r in rows]==EXPECTED,"Unexpected collection")
    for r in rows:
        require(r["page"]=="https://commons.wikimedia.org/wiki/File:"+urllib.parse.quote(r["file"],safe=""),"Wrong source page")
        require(re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}",r["revisionMinute"]),"Invalid revision")
        require(r["status"]=="candidate","Unexpected review state")
        require(isinstance(r["pageRevision"],int) and r["pageRevision"]>0,"Missing source page revision")
        if r["id"]=="bird":
            require(r["uploader"]=="Chanueting" and r["license"]=="Public domain (PD ancient script)" and r["databaseRef"]=="Richard Sears, Chinese Etymology, j09544","Unreviewed bird source")
            require(r["sourceSHA1"]=="a5cbd477f54f1eecd5b0b8d9e2eb7119415992d8" and r["sourceBytes"]==4774,"Bird source changed")
            require(r["permissionPage"]=="https://commons.wikimedia.org/w/index.php?title=Commons:Ancient_Chinese_characters/Richard_Sears_Agreement&oldid=560294416" and r["permissionTicket"]=="2007040410013753","Missing bird permission evidence")
        else:
            require(r["uploader"]=="Wargaz" and r["license"]=="CC0 1.0 / public domain" and r["databaseRef"].startswith("Sinica "),"Unreviewed permission")
        require(re.fullmatch(r"[0-9a-f]{40}",r["sourceSHA1"]),"Invalid digest")
        require(isinstance(r["sourceBytes"],int) and 0<r["sourceBytes"]<100000,"Invalid pinned size")
    return rows

def original_url(file,api_url):
    # Only allow the canonical original-file path, not arbitrary URLs from API data.
    digest=hashlib.md5(file.encode("utf8")).hexdigest()
    expected_path="/wikipedia/commons/"+digest[0]+"/"+digest[:2]+"/"+file
    p=urllib.parse.urlsplit(api_url)
    require(p.scheme=="https" and p.hostname=="upload.wikimedia.org" and p.port is None and not p.username and not p.password and not p.fragment,"Unexpected API URL")
    require(urllib.parse.unquote(p.path)==expected_path,"Unexpected original path")
    return "https://upload.wikimedia.org"+urllib.parse.quote(expected_path,safe="/")

def validate_info(row,info):
    title="File:"+row["file"]
    require(info["timestamp"][:16]==row["revisionMinute"],"Source revision changed: "+title)
    require(info.get("user")==row["uploader"],"Source uploader changed: "+title)
    require(info.get("mime")=="image/svg+xml" and 0<info["size"]<100000,"Invalid source size/type")
    expected=sha1hex(info["sha1"])
    if "sourceSHA1" in row: require(expected==row["sourceSHA1"],"Pinned SHA-1 mismatch")
    if "sourceBytes" in row: require(info["size"]==row["sourceBytes"],"Pinned byte count mismatch")
    # Five Sinica/Wargaz files are CC0/PD; bird is separately pinned PD with Sears credit.
    meta=info.get("extmetadata",{})
    lic=meta.get("LicenseShortName",{}).get("value","")
    url=meta.get("LicenseUrl",{}).get("value","")
    require(lic in ("CC0","CC0 1.0","Public domain","Public Domain") or url.startswith("https://creativecommons.org/publicdomain/zero/1.0/"),"Unexpected license metadata")
    return expected,lic,url,original_url(row["file"],info["url"])

def review(row,out):
    title="File:"+row["file"]
    query=urllib.parse.urlencode({"action":"query","titles":title,"prop":"imageinfo","iiprop":"url|timestamp|sha1|size|user|mime|extmetadata","iiextmetadatafilter":"LicenseShortName|LicenseUrl|UsageTerms","format":"json","formatversion":"2"})
    data=json.loads(get("https://commons.wikimedia.org/w/api.php?"+query,"commons.wikimedia.org",500000))
    page=data["query"]["pages"][0]
    require(page["title"]==title,"Unexpected file title")
    info=page["imageinfo"][0]
    expected,lic,license_url,url=validate_info(row,info)
    raw=get(url,"upload.wikimedia.org",100000)
    require(len(raw)==info["size"] and hashlib.sha1(raw).hexdigest()==expected,"Source bytes mismatch")
    verify_svg(raw)
    # Additional check: disallow style imports and external CSS.
    require(not re.search(br"@import|javascript:|data:",raw,re.I),"Unexpected SVG external style or data")
    original=out/"originals"/(row["id"]+".svg")
    original.write_bytes(raw)
    png=subprocess.check_output(["rsvg-convert","-w","600","-h","600",str(original)],timeout=30)
    require(0<len(png)<2000000 and png[:8]==b"\x89PNG\r\n\x1a\n" and png[12:16]==b"IHDR","Invalid raster")
    require(struct.unpack(">II",png[16:24])==(600,600),"Wrong raster dimensions")
    (out/"images"/(row["id"]+".png")).write_bytes(png)
    source_page="https://commons.wikimedia.org/w/index.php?title=File:"+urllib.parse.quote(row["file"],safe="")+"&oldid="+str(row["pageRevision"])
    return {"kanji":row["kanji"],"id":row["id"],"state":"fetched-awaiting-visual-review","sourcePage":source_page,"sourceFile":row["file"],"sourceRevision":info["timestamp"],"sourceUploader":info["user"],"databaseRef":row["databaseRef"],"license":row["license"],"sourceSHA1":expected,"sourceSHA256":hashlib.sha256(raw).hexdigest(),"sourceBytes":len(raw),"rasterSHA256":hashlib.sha256(png).hexdigest(),"rasterBytes":len(png),"rasterWidth":600,"rasterHeight":600,"licenseMetadata":lic,"licenseUrl":license_url,"resolvedUrl":url}

def self_test(rows):
    assert len(rows)==6 and sum(r["status"]=="candidate" for r in rows)==6
    r=rows[1]
    good="https://upload.wikimedia.org/wikipedia/commons/d/d0/%E9%9B%A8-oracle.svg"
    assert original_url(r["file"],good+"?utm_source=commons.wikimedia.org")==good
    info={"timestamp":"2018-06-05T18:49:01Z","user":"Wargaz","mime":"image/svg+xml","size":2128,"sha1":r["sourceSHA1"],"url":good,"extmetadata":{"LicenseShortName":{"value":"CC0"}}}
    assert validate_info(r,info)[0]==r["sourceSHA1"]
    for key,value in [("timestamp","2020-01-01T00:00:00Z"),("user","other"),("size",1),("sha1","0"*40),("url","https://example.com/雨-oracle.svg"),("extmetadata",{})]:
        bad=dict(info,**{key:value})
        try: validate_info(r,bad)
        except ValueError: pass
        else: raise AssertionError("Accepted changed "+key)
    bird=rows[3]
    bird_info={"timestamp":"2007-05-19T09:44:00Z","user":"Chanueting","mime":"image/svg+xml","size":4774,"sha1":bird["sourceSHA1"],"url":"https://upload.wikimedia.org/wikipedia/commons/a/a6/%E9%B3%A5-oracle.svg","extmetadata":{"LicenseShortName":{"value":"Public domain"}}}
    assert validate_info(bird,bird_info)[0]==bird["sourceSHA1"]
    changed=json.loads(LEDGER.read_text(encoding="utf8"));changed["entries"][3]["permissionTicket"]="missing"
    try: validate_ledger(changed)
    except ValueError: pass
    else: raise AssertionError("Accepted missing bird permission record")
    print("Review ledger and fail-closed metadata checks passed.")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--self-test",action="store_true")
    p.add_argument("--out",type=Path,default=ROOT/"artifacts/collection-06-historical-review")
    args=p.parse_args()
    rows=validate_ledger(json.loads(LEDGER.read_text(encoding="utf8")))
    self_test(rows)
    if args.self_test:return
    out=args.out.resolve()
    require(out!=ROOT and ROOT/"artifacts" in out.parents,"Review output must be inside artifacts/")
    require(not out.exists() or not any(out.iterdir()),"Refusing to overwrite previous review output")
    (out/"originals").mkdir(parents=True)
    (out/"images").mkdir()
    report=[]
    for r in rows:
        try: report.append(review(r,out))
        except Exception as e: report.append({"kanji":r["kanji"],"id":r["id"],"state":"fetch-failed","error":str(e),"sourcePage":r["page"]})
        (out/"review-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
        print(r["kanji"],report[-1]["state"],flush=True)
    require(sum(r["state"]=="fetched-awaiting-visual-review" for r in report)==6,"Some candidates were not fetched; inspect review-report.json")
    print("Six candidate images fetched. Inspect the rendered glyphs before runtime inclusion.")

if __name__=="__main__":
    main()
