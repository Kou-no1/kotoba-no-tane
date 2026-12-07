"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),zlib=require("node:zlib"),path=require("node:path");
const root=path.join(__dirname,".."),source=fs.readFileSync(path.join(root,"test-pdf.js"),"utf8");
const P=vm.runInNewContext(source+"\nTestPDF",{TextEncoder,Uint8Array});
const d=P.dimensions(210,297);assert.equal(d.dpi,300);
assert.equal(P.dimensions(297,420).dpi,269);
assert.equal(P.dimensions(420,297).dpi,269);
assert.ok(P.dimensions(420,297).width*P.dimensions(420,297).height<15000000);
assert.throws(()=>P.dimensions(-1,297));
const pixels=Uint8Array.from([255,0,0,255]);
const image={width:2,height:2,data:new Uint8Array(zlib.deflateSync(pixels)),encoding:"flate"};
for(const [w,h] of [[210,297],[297,210],[297,420],[420,297]]){
 const pdf=Buffer.from(P.buildPDF([image,image],w,h)),s=pdf.toString("latin1");
 assert.ok(s.startsWith("%PDF-1.4"));assert.match(s,/\/Count 2\b/);
 const media=s.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
 assert.ok(Math.abs(Number(media[1])-w*72/25.4)<.001);assert.ok(Math.abs(Number(media[2])-h*72/25.4)<.001);
 const xref=Number(s.match(/startxref\n(\d+)/)[1]);
 assert.equal(s.slice(xref,xref+4),"xref");
 const rows=s.slice(xref).split("\n").slice(3,11);
 rows.forEach((row,i)=>assert.equal(s.slice(Number(row.slice(0,10)),Number(row.slice(0,10))+(String(i+1)+" 0 obj").length),String(i+1)+" 0 obj"));
}
assert.throws(()=>P.buildPDF([],210,297));
assert.throws(()=>P.buildPDF([{...image,width:0}],210,297));
console.log("PDF geometry, multi-page structure and xref validation passed");
