"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),A=require("../scripts/release-audit.cjs");
const cat=A.catalogue(path.resolve(__dirname,".."));
assert.equal(cat.sheets.length,97);assert.equal(cat.pdfs.length,340);assert.equal(cat.pdfs.reduce((n,p)=>n+p.roles.length,0),550);
assert.deepEqual(["物語・読解・作文","語彙・意味","同音異義語"].map(x=>cat.sheets.filter(s=>s.collection===x).length),[20,13,64]);
for(const sheet of cat.sheets){assert.ok(cat.pdfs.some(p=>p.sheet===sheet.id&&p.file===sheet.primary&&p.roles.join(",")==="student,answer"));}
const s="ことばのたね　児童用\nこれは 読解の 練習問題です。文章を読んで、自分の考えを書いてみましょう。",k="ことばのたね　大人・先生用\nこれは 読解の 解答です。文章の根拠を確認して、考えを話してください。";
assert.equal(A.validateText(s+"\f"+k+"\f",["student","answer"],"test").length,2);
assert.throws(()=>A.validateText(s+"\f",["student","answer"],"missing"));assert.throws(()=>A.validateText(k+"\f"+s+"\f",["student","answer"],"swap"));assert.throws(()=>A.validateText("ことばのたね 児童用\f",["student"],"short"));
const bbox=(x=30,w=595.28)=>'<page width="'+w+'" height="841.89"><word xMin="'+x+'" yMin="25.0" xMax="100.0" yMax="50.0">text</word></page>';
assert.equal(A.validateBoxes(bbox()+bbox(),2,"test"),2);assert.throws(()=>A.validateBoxes(bbox(),2,"missing"));assert.throws(()=>A.validateBoxes(bbox(-10),1,"outside"));assert.throws(()=>A.validateBoxes(bbox(30,100),1,"size"));
console.log("Release audit rules PASS: exact inventory, title packets, missing/short/swapped page rejection and out-of-bounds detection");
