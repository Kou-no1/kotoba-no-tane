"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),C=require("../kanji-library-core.js");
const {gradeMap}=vm.runInNewContext(fs.readFileSync(path.join(root,"kotoba-core.js"),"utf8")+"\n({gradeMap})");
const data=JSON.parse(fs.readFileSync(path.join(root,"data/kanjivg/strokes.json"),"utf8")).characters;
const groups=new Map(),covered=new Set();
for(const k of gradeMap.keys())for(const g of C.comparisonFor(k,gradeMap)){
 assert.ok(g.kanji.includes(k));
 const key=g.kanji.join("");
 if(groups.has(key))assert.deepEqual(g,groups.get(key));else groups.set(key,g);
 covered.add(k);
}
assert.equal(groups.size,24);assert.equal(covered.size,52);
let count=0;
for(const g of groups.values()){
 assert.ok(g.prompt&&g.hint&&g.category);
 assert.ok(g.kanji.length>=2&&g.kanji.length<=3);
 assert.equal(new Set(g.kanji).size,g.kanji.length);
 assert.deepEqual(Object.keys(g.focus),g.kanji);
 for(const k of g.kanji){const ix=g.focus[k];assert.equal(new Set(ix).size,ix.length);assert.ok(ix.every(i=>Number.isInteger(i)&&i>=1&&i<=data[k].strokeCount));count+=ix.length;}
}
assert.equal(count,98);
assert.deepEqual(groups.get("牛午").focus,{牛:[2,4],午:[2,4]});
assert.deepEqual(groups.get("田由申").focus,{田:[3],由:[3],申:[5]});
assert.deepEqual(groups.get("大犬太").focus,{大:[],犬:[4],太:[4]});
const copy=C.comparisonFor("未",gradeMap)[0];copy.focus["未"].push(999);
assert.deepEqual(C.comparisonFor("未",gradeMap)[0].focus["未"],[1,2]);
assert.deepEqual(C.comparisonFor("未",new Map([["未",4]])),[]);
console.log(JSON.stringify({groups:groups.size,characters:covered.size,focusIndices:count,status:"passed"}));
