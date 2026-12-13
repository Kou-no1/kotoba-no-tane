"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),C=require("../kotoba-learning-core.js");
const ids=["listen","speak","vocabulary","kanji","read","write"],formats=["all","picture","text","paper"];
assert.deepEqual(C.validate(),{domains:6,activities:23,placements:34,distinctPages:19,formats:3});
assert.deepEqual(C.domains().map(d=>d.id),ids);
const all=C.activities(),domains=C.domains(),map=new Map(all.map(a=>[a.id,a]));
const expected={listen:["listen","beats","chain","story","guide"],speak:["describe","compose","story","guide"],vocabulary:["group","sort","map","relations","homophones","chain","vocabwork","homophonework"],kanji:["study","library","contrast","homophones","practice","test"],read:["story","reading","explain","storywork","readingwork"],write:["explain","library","practice","readingwork","storywork","test"]};
for(const d of domains)assert.deepEqual(d.items,expected[d.id]);
let checks=0;
for(const area of ["all",...ids])for(const style of formats){
 const v=C.select(area,style),rows=domains.filter(d=>area==="all"||d.id===area);
 const matches=a=>style==="all"||a.styles.includes(style);
 const want=[...new Set(rows.flatMap(d=>expected[d.id].filter(id=>matches(map.get(id)))))];
 assert.deepEqual(v.activities.map(a=>a.id),want);
 assert.deepEqual(v.counts,domains.map(d=>({id:d.id,count:expected[d.id].filter(id=>matches(map.get(id))).length})));
 for(const d of v.domains)assert.deepEqual(d.activities.map(a=>a.id),expected[d.id].filter(id=>matches(map.get(id))));
 checks++;
}
for(const a of all){
 assert.ok(Object.isFrozen(a)&&Object.isFrozen(a.styles));
 assert.ok(fs.existsSync(path.resolve(__dirname,"..",a.href.split(/[?#]/)[0])));
 if(a.image)assert.ok(fs.existsSync(path.resolve(__dirname,"..",a.image)),a.image);
 assert.deepEqual(C.areasFor(a.id).map(d=>d.id),ids.filter(id=>expected[id].includes(a.id)));
}
assert.equal(C.select("all","all").activities.length,23);
assert.equal(C.select("kanji","picture").activities.length,0);
assert.throws(()=>C.select("unknown","all"));assert.throws(()=>C.select("all","unknown"));assert.throws(()=>C.areasFor("__proto__"));
console.log("Learning map PASS: 6 domains / 23 activity entries / 34 placements / "+checks+" filter combinations / all local routes and images");

// Keyword results are the intersection with the established area and format filters.
const found=(q,a="all",s="all")=>C.select(a,s,q).activities.map(x=>x.id);
assert.deepEqual(found("かんじ"),found("カンジ"));assert.deepEqual(found("どっかい"),found("ドッカイ"));
assert.ok(found("筆順").includes("library")&&found("ひつじゅん").includes("study"));
assert.deepEqual(found("しりとり"),["chain"]);assert.deepEqual(found("読解","read","paper"),["storywork","readingwork"]);
assert.ok(found("かんじ 印刷","kanji","paper").includes("test"));assert.equal(found("存在しない検索語123").length,0);
assert.equal(found(" \t ").length,23);assert.equal(C.cleanQuery("ＡＢＣ").length,3);assert.equal(C.cleanQuery("あ".repeat(100)).length,80);
assert.deepEqual(C.select("all","all","しりとり").counts.map(x=>x.count),[1,0,1,0,0,0]);
console.log("Learning map keyword search PASS: kana folding, explicit aliases, AND conditions, all filters, empty results and bounds.");
