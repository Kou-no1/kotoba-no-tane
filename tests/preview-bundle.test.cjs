"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{verify}=require("../scripts/preview-bundle.cjs");
const src=path.resolve(process.argv[2]);
const manifest=verify(src),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"kotoba-preview-"));
try{
 fs.cpSync(src,tmp,{recursive:true});
 const p=path.join(tmp,"kanji-home.html"),bytes=fs.readFileSync(p);
 fs.appendFileSync(p,"<!-- changed -->");
 assert.throws(()=>verify(tmp),/byte length|SHA-256/);
 fs.writeFileSync(p,bytes);
 fs.unlinkSync(path.join(tmp,"kanji-contrast-visuals.js"));
 assert.throws(()=>verify(tmp),/missing preview files/);
 fs.copyFileSync(path.join(src,"kanji-contrast-visuals.js"),path.join(tmp,"kanji-contrast-visuals.js"));
 fs.writeFileSync(path.join(tmp,"unexpected.txt"),"not part of preview");
 assert.throws(()=>verify(tmp),/unexpected or missing preview files/);
 fs.unlinkSync(path.join(tmp,"unexpected.txt"));
 assert.deepEqual(verify(tmp),manifest);
 console.log("Bundle tampering, missing asset and extra asset rejection passed");
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
