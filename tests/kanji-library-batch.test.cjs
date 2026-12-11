"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),C=require("../kanji-library-core.js");
const {gradeMap}=vm.runInNewContext(fs.readFileSync(path.join(root,"kotoba-core.js"),"utf8")+"\n({gradeMap})");
const d=JSON.parse(fs.readFileSync(path.join(root,"data/kanjivg/strokes.json"),"utf8"));
for(const [k] of gradeMap){const r=C.addBatch(k,[],gradeMap,d);assert.equal(r.ok,true);assert.deepEqual(r.items,[k]);}
const base=["海","学"];
assert.deepEqual(C.addBatch("学、木",base,gradeMap,d),{ok:true,items:["海","学","木"],added:1});
assert.deepEqual(base,["海","学"]);
assert.equal(C.addBatch("海",base,gradeMap,d).added,0);
for(const input of ["","abc","一二三四五六七八九十百","海".repeat(121)]){
 const r=C.addBatch(input,base,gradeMap,d);assert.equal(r.ok,false);assert.deepEqual(r.items,base);
}
assert.equal(C.addBatch("海",[],gradeMap,{characters:{}}).ok,false);
assert.deepEqual(C.moveBatch(base,1,-1),["学","海"]);
assert.deepEqual(C.moveBatch(base,0,-1),base);
assert.deepEqual(C.moveBatch(base,1,1),base);
assert.deepEqual(C.moveBatch(base,0,2),base);
console.log(JSON.stringify({characters:gradeMap.size,atomicValidation:true,reordering:true,status:"passed"}));
