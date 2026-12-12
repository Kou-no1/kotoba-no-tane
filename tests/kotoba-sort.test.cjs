"use strict";
const assert=require("node:assert/strict"),C=require("../kotoba-sort-core.js"),D=require("../kotoba-play-data.js");
assert.deepEqual(C.validateData(),{boards:3,stages:3});
const expected={animals:["fish","bird","horse","cow"],body:["eye","mouth"],sky:["sun","moon"]};
let questions=0,answers=0;const seen=new Set();
for(let seed=0;seed<3000;seed++){
 const q=C.make(seed);assert.deepEqual(q,C.make(seed));assert.ok(Object.isFrozen(q)&&Object.isFrozen(q.ids));assert.equal(q.ids.length,6);assert.equal(new Set(q.ids).size,6);seen.add(q.boardId);
 const a=q.ids.filter(id=>expected[q.boardId].includes(id)),b=q.ids.filter(id=>D.items.find(x=>x.id===id).morae.length===2),both=a.filter(id=>b.includes(id));
 assert.deepEqual(q.answers,{category:a,beats:b,both});
 assert.ok(both.length&&a.some(id=>!b.includes(id))&&b.some(id=>!a.includes(id))&&q.ids.some(id=>!a.includes(id)&&!b.includes(id)));
 for(const stage of C.stages){const right=q.answers[stage];assert.equal(C.evaluate(q,stage,[...right].reverse()).correct,true);assert.equal(C.evaluate(q,stage,[]).correct,false);assert.equal(C.evaluate(q,stage,[...right,right[0]]).correct,false);assert.equal(C.evaluate(q,stage,[...right,"other"]).correct,false);assert.equal(C.evaluate(q,stage,q.ids).correct,false);questions++;answers+=right.length;}
 for(const id of q.ids){const e=C.evidence(q,id);assert.equal(e.category,a.includes(id));assert.equal(e.two,b.includes(id));assert.equal(e.beats.length,D.items.find(x=>x.id===id).morae.length);}
 assert.throws(()=>C.evaluate({...q,label:"changed"},"both",both));assert.throws(()=>C.evaluate(q,"bad",both));
}
assert.equal(seen.size,3);assert.throws(()=>C.make(-1));assert.throws(()=>C.make(0x100000000));assert.doesNotThrow(()=>C.make(0xffffffff));console.log("PASS: 3000 boards / "+questions+" classification stages / "+answers+" expected card selections");
