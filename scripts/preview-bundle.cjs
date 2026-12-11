"use strict";
// Build an explicit static candidate; no upload, deployment, network, or repository writes.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const STROKE_SHA="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
const staticFiles=[
 "README.md","favicon.svg","guide.css","guide.html","index.html",
 "kanji-home.html","kanji-home.css","kanji-home.js",
 "kanji-study.html","kanji-study.css","kanji-study.js","kanji-study-core.js",
 "kanji-contrast.html","kanji-contrast.css","kanji-contrast.js","kanji-contrast-core.js","kanji-contrast-data.js","kanji-contrast-visuals.js",
 "kotoba-core.js","test-engine.js","test-pdf.js","test-studio.css","test-studio.js","test.html","data/kanjivg/NOTICE.md"
];
const generated=["data/kanjivg/strokes.json","START.txt"];
const entryPages=["kanji-home.html","kanji-study.html","kanji-contrast.html","index.html","test.html","guide.html"];
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const walk=(dir,prefix="")=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 const rel=prefix+e.name,absolute=path.join(dir,e.name);
 if(e.isSymbolicLink())throw Error("unexpected symbolic link: "+rel);
 if(e.isDirectory())return walk(absolute,rel+"/");
 if(!e.isFile())throw Error("unexpected file type: "+rel);
 return [rel];
});
function counts(dir){
 const strokes=fs.readFileSync(path.join(dir,"data/kanjivg/strokes.json"));
 assert.equal(sha(strokes),STROKE_SHA,"unexpected stroke dataset");
 const ctx=vm.runInNewContext(fs.readFileSync(path.join(dir,"kotoba-core.js"),"utf8")+"\n({gradeMap,gradeOf,builtins})");
 const data=JSON.parse(strokes);
 require(path.join(dir,"kanji-study-core.js")).validate(data,ctx.gradeMap);
 assert.equal(data.complete,true);assert.equal(ctx.gradeMap.size,1026);assert.equal(Object.keys(data.characters).length,1026);
 const core=require(path.join(dir,"kanji-contrast-core.js")),groups=core.prepare(require(path.join(dir,"kanji-contrast-data.js")),ctx.builtins,ctx.gradeOf);
 const visual=require(path.join(dir,"kanji-contrast-visuals.js")).validate(groups,ctx.gradeOf);
 const result={educationKanji:ctx.gradeMap.size,strokeCharacters:Object.keys(data.characters).length,
  words:ctx.builtins.length,sentences:ctx.builtins.filter(w=>w.sentence).length,
  contrastGroups:groups.length,contrastWords:groups.flatMap(g=>g.entries).length,
  contrastContexts:groups.flatMap(g=>g.entries).reduce((n,e)=>n+1+Number(!!e.alternateTemplate),0),
  visualWords:visual.words,courses:[1,2,3,4,5,6].reduce((n,g)=>n+core.courses(groups,g).length,0)};
 assert.deepEqual(result,{educationKanji:1026,strokeCharacters:1026,words:4812,sentences:4807,contrastGroups:24,contrastWords:52,contrastContexts:104,visualWords:52,courses:10});
 return result;
}
function checkLinks(dir){
 const known=new Set([...staticFiles,...generated]);
 let n=0;
 for(const file of entryPages){
  const html=fs.readFileSync(path.join(dir,file),"utf8");
  for(const m of html.matchAll(/<(?:a|link|script|img|source)\b[^>]*>/gi)){
   for(const attr of m[0].matchAll(/\b(href|src)\s*=\s*(["'])(.*?)\2/gi)){
    const value=attr[3];if(!value||value.startsWith("#"))continue;
    if(/^https?:\/\//i.test(value)){assert.match(m[0],/^<a\b/i,"external resource: "+file+" "+value);continue;}
    if(/^[a-z]+:|^\/\//i.test(value))throw Error("unexpected URL: "+file+" "+value);
    const rel=path.posix.normalize(path.posix.join(path.posix.dirname(file),value.split(/[?#]/)[0]));
    assert.ok(known.has(rel)&&fs.statSync(path.join(dir,rel)).isFile(),"broken link: "+file+" "+value);
    n++;
   }
  }
 }
 assert.ok(n>=25,"unexpectedly few static links");
 return n;
}
function verify(dir){
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,"preview-manifest.json"),"utf8"));
 assert.equal(manifest.schemaVersion,1);assert.equal(manifest.release,"v0.61");assert.equal(manifest.previewOnly,true);
 assert.match(manifest.sourceCommit,/^[0-9a-f]{40}$/);
 assert.deepEqual(manifest.entryPages,entryPages);
 const expected=[...staticFiles,...generated].sort();
 assert.deepEqual(walk(dir).sort(),[...expected,"preview-manifest.json"].sort(),"unexpected or missing preview files");
 assert.deepEqual(manifest.files.map(f=>f.path),expected);
 for(const f of manifest.files){const bytes=fs.readFileSync(path.join(dir,f.path));assert.equal(bytes.length,f.bytes,"byte length "+f.path);assert.equal(sha(bytes),f.sha256,"SHA-256 "+f.path);}
 assert.deepEqual(manifest.content,counts(dir));assert.equal(manifest.staticLinks,checkLinks(dir));
 console.log("Verified preview bundle: "+expected.length+" hashed files; "+manifest.staticLinks+" local links; all "+manifest.content.strokeCharacters+" stroke records");
 return manifest;
}
function build(strokesPath,dir,revision){
 assert.match(revision,/^[0-9a-f]{40}$/,"source commit is required");
 assert.equal(sha(fs.readFileSync(strokesPath)),STROKE_SHA,"refuse partial or changed stroke data");
 assert.equal(sha(fs.readFileSync(path.join(root,"data/kanjivg/strokes.json"))),STROKE_SHA,"refuse a repository with partial bundled stroke data");
 if(fs.existsSync(dir)&&fs.readdirSync(dir).length)throw Error("destination must be new or empty");
 fs.mkdirSync(dir,{recursive:true});
 for(const file of staticFiles){
  const dest=path.join(dir,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);
 }
 fs.copyFileSync(strokesPath,path.join(dir,"data/kanjivg/strokes.json"));
 fs.writeFileSync(path.join(dir,"START.txt"),"ことばのたね v0.61 全件入り開発確認版\n公開・販売用の承認済み版ではありません。\nZIPを解凍し、このフォルダで python -m http.server 8000 --bind 127.0.0.1 を実行。\nhttp://127.0.0.1:8000/kanji-home.html を開いてください。\n既存の index.html / test.html の入口も残しています。\n直接ファイルを開くと筆順JSONを読み込めない場合があります。\n辞書の外部APIは明示的な操作時のみ利用します。通常の内蔵教材には外部通信を必要としません。\n筆順データの出典・利用条件: data/kanjivg/NOTICE.md\n");
 const manifest={schemaVersion:1,release:"v0.61",previewOnly:true,sourceCommit:revision,entryPages,content:counts(dir),staticLinks:checkLinks(dir),files:[...staticFiles,...generated].sort().map(file=>{const b=fs.readFileSync(path.join(dir,file));return {path:file,bytes:b.length,sha256:sha(b)};})};
 fs.writeFileSync(path.join(dir,"preview-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
 return verify(dir);
}
if(require.main===module){
 const [command,...args]=process.argv.slice(2);
 if(command==="build"&&args.length===3)build(path.resolve(args[0]),path.resolve(args[1]),args[2]);
 else if(command==="verify"&&args.length===1)verify(path.resolve(args[0]));
 else throw Error("Usage: preview-bundle.cjs build STROKES_JSON OUTPUT_DIR COMMIT | verify OUTPUT_DIR");
}
module.exports={build,verify,STROKE_SHA};
