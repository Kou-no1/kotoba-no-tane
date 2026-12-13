"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),C=require("../kotoba-books-core.js"),D=require("../kotoba-books-data.js"),DEFAULT=require("../kotoba-book-offers.js"),P=require("../scripts/review-book-data.cjs"),T=require("../scripts/trial-data.cjs");
a.deepEqual(C.validateData(),{books:3,forms:97,pages:209,trialPages:24,freeWorksheetLinks:6});
a.deepEqual(D.map(d=>[d.id,d.title,d.forms]),P.map(d=>[d.id,d.title,d.count]));
a.deepEqual(D.map(d=>d.id),T.map(d=>d.id));a.ok(C.validateConfig(DEFAULT));a.equal(DEFAULT.previewOnly,true);
for(const d of D){a.deepEqual(C.resolve(d.id),{trial:null,purchase:null});for(const r of [d.learning,...d.works])a.ok(fs.existsSync(path.resolve(__dirname,"..",r.href.split("?")[0])));}
a.equal(C.resolve("unknown"),null);
const copy=()=>JSON.parse(JSON.stringify(DEFAULT)),live=copy();live.previewOnly=false;
live.offers.reading={trial:{approved:true,url:"https://manabitane.jp/downloads/kotoba/example.pdf",sha256:"a".repeat(64)},purchase:{approved:true,url:"https://note.com/manabitane_jp/n/nabcdef0123",priceYen:500}};
a.ok(C.validateConfig(live));a.equal(C.resolve("reading",live).purchase.priceYen,500);a.equal(C.resolve("vocabulary",live).purchase,null);
const preview={...live,previewOnly:true};a.equal(C.validateConfig(preview),false);a.deepEqual(C.resolve("reading",preview),{trial:null,purchase:null});
for(const url of ["javascript:alert(1)","http://note.com/manabitane_jp/n/nabcdef0123","https://note.com.evil.invalid/manabitane_jp/n/nabcdef0123","https://note.com@evil.invalid/manabitane_jp/n/nabcdef0123","https://note.com/other/n/nabcdef0123","https://note.com/manabitane_jp/n/nabcdef0123?x=1","https://note.com/manabitane_jp/n/nabcdef0123#x","https://note.com:444/manabitane_jp/n/nabcdef0123"]){const x=JSON.parse(JSON.stringify(live));x.offers.reading.purchase.url=url;a.equal(C.validateConfig(x),false,url);a.deepEqual(C.resolve("reading",x),{trial:null,purchase:null});}
for(const url of ["https://evil.invalid/downloads/kotoba/sample.pdf","https://manabitane.jp/downloads/kotoba/sample.pdf?token=1","https://manabitane.jp/downloads/kotoba/../other.pdf","https://manabitane.jp/downloads/kotoba/a%20b.pdf","https://manabitane.jp/downloads/kotoba/sample.html"]){const x=JSON.parse(JSON.stringify(live));x.offers.reading.trial.url=url;a.equal(C.validateConfig(x),false,url);}
for(const v of [0,-1,"500",1.5,null]){const x=JSON.parse(JSON.stringify(live));x.offers.reading.purchase.priceYen=v;a.equal(C.validateConfig(x),false);}
for(const key of ["trial","purchase"]){const x=JSON.parse(JSON.stringify(live));x.offers.reading[key].approved=false;a.deepEqual(C.resolve("reading",x),{trial:null,purchase:null});}
const invalid=JSON.parse(JSON.stringify(live));invalid.offers.reading.trial.sha256="no";a.equal(C.validateConfig(invalid),false);a.deepEqual(C.resolve("reading",null),{trial:null,purchase:null});
console.log("Book catalog PASS: 3 books, 97 forms, 209 pages, 24 trial pages, 6 local worksheet links, preview and fail-closed URL checks");
