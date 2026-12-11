#!/usr/bin/env python3
"""Fetch collection-02 glyphs for a separate review artifact. Never write production data."""
import hashlib
import json
import re
import struct
import subprocess
import sys
import time
import urllib.parse
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
UA="ManabitaneKanjiReview/0.66 (https://github.com/Kou-no1/kotoba-no-tane)"
EXPECTED="木水人目口"

def require(ok,message):
    if not ok:
        raise ValueError(message)

class SameHostRedirect(urllib.request.HTTPRedirectHandler):
    def __init__(self,host):
        self.host=host
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        p=urllib.parse.urlparse(newurl)
        require(p.scheme=="https" and p.hostname==self.host and not p.username and not p.password,"Cross-host or unsafe redirect")
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def get(url,host,limit):
    require(urllib.parse.urlparse(url).scheme=="https" and urllib.parse.urlparse(url).hostname==host,"Unexpected download URL")
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":UA,"Accept":"*/*"})
            with urllib.request.build_opener(SameHostRedirect(host)).open(req,timeout=30) as response:
                p=urllib.parse.urlparse(response.geturl())
                require(p.scheme=="https" and p.hostname==host,"Unexpected redirect")
                raw=response.read(limit+1)
            require(0<len(raw)<=limit,"Unexpected download size")
            return raw
        except (urllib.error.HTTPError,urllib.error.URLError,TimeoutError) as e:
            if attempt==2:
                raise
            time.sleep(2**attempt)

def sha1hex(value):
    value=value.lower()
    if re.fullmatch(r"[0-9a-f]{40}",value):
        return value
    require(re.fullmatch(r"[0-9a-z]{1,32}",value),"Bad SHA-1 field")
    return f"{int(value,36):040x}"

def verify_svg(raw):
    require(len(raw)<100000 and not re.search(br"<!DOCTYPE|<!ENTITY",raw,re.I),"Unsafe SVG declaration")
    root=ET.fromstring(raw)
    require(root.tag=="{http://www.w3.org/2000/svg}svg","Not SVG")
    for el in root.iter():
        tag=el.tag.rsplit("}",1)[-1].lower()
        require(tag not in ("script","foreignobject","image","iframe","object","embed","audio","video","style"),"Unexpected SVG element "+tag)
        for name,value in el.attrib.items():
            key=name.rsplit("}",1)[-1].lower()
            require(not key.startswith("on"),"Unexpected event attribute")
            if key=="href":
                require(value.startswith("#"),"External SVG reference")
            for target in re.findall(r"url\s*\(\s*([^)]*)\)",value,re.I):
                require(target.strip().strip("'\"").startswith("#"),"External CSS reference")

def main():
    out=Path(sys.argv[1] if len(sys.argv)>1 else ROOT/"artifacts/origins")
    out.mkdir(parents=True,exist_ok=True)
    originals=out/"originals"
    originals.mkdir(exist_ok=True)
    images=out/"images"
    images.mkdir(parents=True,exist_ok=True)
    catalogue=json.loads((ROOT/"data/origins/collection-02.json").read_text(encoding="utf-8"))
    rows=catalogue["entries"]
    require(catalogue.get("collectionId")=="02" and catalogue.get("status")=="review" and "".join(r["kanji"] for r in rows)==EXPECTED,"Unexpected catalogue")
    report=[]
    for row in rows:
        a=row["asset"]
        require(re.fullmatch(r"[a-z]+",row["id"]),"Unsafe ID")
        title="File:"+a["file"]
        query=urllib.parse.urlencode({"action":"query","titles":title,"prop":"imageinfo","iiprop":"url|timestamp|sha1|size|user","format":"json","formatversion":"2"})
        meta=json.loads(get("https://commons.wikimedia.org/w/api.php?"+query,"commons.wikimedia.org",250000))
        page=meta["query"]["pages"][0]
        require(page["title"]==title,"Unexpected file title")
        info=page["imageinfo"][0]
        require(info["timestamp"][:16]==a["revision"][:16],"Source revision changed: "+title)
        # Use only the original URL pinned from the reviewed Commons file page.
        # API URLs are advisory (they may name a storage route or a redirect);
        # verify the downloaded original against the API's revision and byte digest.
        source_url=a["url"]
        parsed=urllib.parse.urlparse(source_url)
        require(parsed.scheme=="https" and parsed.hostname=="upload.wikimedia.org" and parsed.port is None and not parsed.username and not parsed.password and not parsed.query and not parsed.fragment,"Unexpected pinned URL: "+title)
        parts=urllib.parse.unquote(parsed.path).split("/")
        require(parts[:3]==["","wikipedia","commons"] and parts[-1]==a["file"] and ".." not in parts,"Unexpected pinned file path: "+title)
        require(info.get("user")==a["author"],"Source uploader changed: "+title)
        print(title,"pinned original:",source_url,"API URL:",repr(info.get("url")),"revision:",info["timestamp"],flush=True)
        expected=sha1hex(info["sha1"])
        if "sha1" in a:
            require(expected==a["sha1"],"Pinned SHA-1 mismatch: "+title)
        raw=get(source_url,"upload.wikimedia.org",100000)
        require(len(raw)==info["size"] and hashlib.sha1(raw).hexdigest()==expected,"Source bytes mismatch: "+title)
        verify_svg(raw)
        original=originals/(row["id"]+".svg")
        original.write_bytes(raw)
        target=images/(row["id"]+".png")
        png=subprocess.check_output(["rsvg-convert","-w","600","-h","600",str(original)])
        require(len(png)<2000000 and png[:8]==b"\x89PNG\r\n\x1a\n" and png[12:16]==b"IHDR","Invalid raster")
        require(struct.unpack(">II",png[16:24])==(600,600),"Wrong raster dimensions")
        require(not target.exists() or target.read_bytes()==png,"Refusing to overwrite reviewed raster")
        target.write_bytes(png)
        report.append({"kanji":row["kanji"],"file":a["file"],"sourceRevision":info["timestamp"],"resolvedUrl":source_url,"apiUrl":info.get("url"),"sourceUploader":info["user"],"sourceSHA1":expected,"sourceSHA256":hashlib.sha256(raw).hexdigest(),"rasterSHA256":hashlib.sha256(png).hexdigest(),"license":a["license"],"sourcePage":a["page"]})
        print(row["kanji"],"source and raster checked (not approved for classroom display)")
        (out/"image-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Historical glyphs rasterized:",len(report))
if __name__=="__main__":
    main()
