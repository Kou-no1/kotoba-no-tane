"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),C=require("../kanji-library-core.js");
const {gradeMap}=vm.runInNewContext(fs.readFileSync(path.join(root,"kotoba-core.js"),"utf8")+"\n({gradeMap})");
const all=C.comparisonCatalogue(gradeMap);
assert.equal(all.length,24);
assert.equal(new Set(all.map(g=>g.id)).size,24);
assert.deepEqual(Array.from({length:6},(_,i)=>C.comparisonCatalogue(gradeMap,i+1).length),[7,6,4,2,3,2]);
for(const g of all){
 assert.equal(g.grade,Math.max(...g.kanji.map(k=>gradeMap.get(k))));
 assert.equal(gradeMap.get(g.representative),g.grade);
 assert.ok(g.kanji.includes(g.representative));
 // The first comparison is what the existing worksheet generator uses.
 assert.equal(C.comparisonFor(g.representative,gradeMap)[0].kanji.join(""),g.id);
 assert.ok(g.prompt&&g.category);
}
assert.equal(all.find(g=>g.id==="土士").representative,"士");
assert.equal(all.find(g=>g.id==="田由申").grade,3);
assert.deepEqual(C.comparisonCatalogue(gradeMap,7),[]);
assert.deepEqual(C.comparisonCatalogue(gradeMap,-1),[]);
assert.deepEqual(C.comparisonCatalogue(new Map([["土",1]])),[]);
all[0].kanji.push("X");
assert.equal(C.comparisonCatalogue(gradeMap)[0].kanji.join(""),"土士");
console.log(JSON.stringify({groups:24,grades:[7,6,4,2,3,2],worksheetRepresentative:true,status:"passed"}));
