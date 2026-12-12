"use strict";
const assert=require("node:assert/strict"),C=require("../kotoba-relations-core.js");
assert.deepEqual(C.validate(),{pairs:20,oppositePairs:12,nearPairs:8,questions:40,wordEntries:40});
const opposite=["size","length","height","weight","width","brightness","amount","distance","open","enter","begin","up"],near=["look","say","smile","make","help","start","walk","rest"];
const expected={size:["大きい","小さい"],length:["長い","短い"],height:["高い","低い"],weight:["重い","軽い"],width:["広い","せまい"],brightness:["明るい","暗い"],amount:["多い","少ない"],distance:["近い","遠い"],open:["開ける","閉める"],enter:["入る","出る"],begin:["始まる","終わる"],up:["上がる","下がる"],look:["ながめる","見る"],say:["つぶやく","言う"],smile:["ほほえむ","笑う"],make:["組み立てる","作る"],help:["手伝う","助ける"],start:["取りかかる","始める"],walk:["散歩する","歩く"],rest:["休けいする","休む"]};
let count=0,mixed=0;
for(const [kind,ids] of [["opposite",opposite],["near",near]]){
 assert.deepEqual(C.catalogue(kind).map(p=>p.id),ids);
 for(const id of ids)for(let seed=0;seed<100;seed++){
  const t=C.make(kind,id,seed);assert.deepEqual(t,C.make(kind,id,seed));assert.ok(Object.isFrozen(t.questions[0].options));assert.equal(t.questions.length,2);assert.deepEqual(t.questions.map(q=>q.questionIndex).sort(),[0,1]);
  for(const [i,q] of t.questions.entries()){assert.equal(q.pairId,id);assert.equal(q.options.find(o=>o.id===q.answer).word,expected[id][q.questionIndex]);for(const o of q.options){const r=C.check(t,i,o.id);assert.equal(r.correct,o.word===expected[id][q.questionIndex]);assert.equal(r.detail?.answer.word,r.correct?expected[id][q.questionIndex]:undefined);count++;}assert.equal(C.check(t,i,"invalid").correct,false);}
  assert.throws(()=>C.check({...t,seed:-1},0,"w0"));
 }
 for(let seed=0;seed<100;seed++){
  const t=C.make(kind,null,seed);assert.equal(t.questions.length,8);assert.equal(new Set(t.questions.map(q=>q.pairId)).size,8);
  for(const [i,q] of t.questions.entries()){assert.ok(ids.includes(q.pairId));assert.equal(q.options.find(o=>o.id===q.answer).word,expected[q.pairId][q.questionIndex]);for(const o of q.options){assert.equal(C.check(t,i,o.id).correct,o.id===q.answer);mixed++;}}
 }
}
assert.throws(()=>C.make("near","size",1));assert.throws(()=>C.make("bad",null,1));assert.throws(()=>C.make("opposite",null,-1));assert.doesNotThrow(()=>C.make("near",null,0xffffffff));console.log("Relations PASS: 20 pairs / 40 questions / "+count+" individual and "+mixed+" mixed answer checks");
