"use strict";
const a=require("node:assert/strict"),C=require("../kotoba-homophones-core.js"),K=require("../kanji-contrast-data.js"),D=require("../kotoba-homophones-data.js");
const counts=C.validate();a.deepEqual(counts,{groups:32,dailyGroups:8,schoolGroups:24,words:69,contexts:138,stages:276});
const daily={"rain-candy":["雨","飴"],"flower-nose":["花","鼻"],"bridge-chopsticks-edge":["橋","箸","端"],"paper-hair":["紙","髪"],"cloud-spider":["雲","蜘蛛"],"tooth-leaf":["歯","葉"],"persimmon-oyster":["柿","牡蠣"],"shell-meeting":["貝","会"]};
a.deepEqual(C.catalogue("school").map(g=>[g.id,g.reading,g.words]),K.map(g=>[g.id,g.reading,g.entries.map(e=>e[0])]));
a.deepEqual(Object.fromEntries(C.catalogue("daily").map(g=>[g.id,g.words])),daily);
let checked=0,mixed=0;
for(const kind of ["daily","school"]){
 for(const g of C.catalogue(kind)){
  const source=(kind==="daily"?D.groups:K).find(x=>x.id===g.id);
  for(let variant=0;variant<2;variant++)for(let seed=0;seed<30;seed++){
   const t=C.make(kind,g.id,variant,seed);a.deepEqual(t,C.make(kind,g.id,variant,seed));a.ok(Object.isFrozen(t.questions));a.equal(t.questions.length,g.words.length);a.deepEqual(t.questions.map(q=>q.entryIndex).sort(),g.words.map((_,i)=>i));
   for(const [i,q] of t.questions.entries()){
    const e=source.entries[q.entryIndex],v=2+variant*2;a.equal(q.prompt,e[v].replace("{}","「"+g.reading+"」"));a.ok(g.words.every(w=>!q.prompt.includes(w)),"問題文に漢字の答えが出ていない");a.equal(q.full,e[v].replace("{}",e[0]));a.equal(q.reason,e[v+1]);a.equal(q.meaningOptions.find(o=>o.id===q.answer).text,e[1]);a.equal(q.spellingOptions.find(o=>o.id===q.answer).text,e[0]);
    for(const step of ["meaning","spelling"])for(const o of step==="meaning"?q.meaningOptions:q.spellingOptions){const r=C.check(t,i,step,o.id);a.equal(r.correct,o.id===q.answer);a.equal(r.detail?.full,r.correct&&step==="spelling"?q.full:undefined);checked++;}
   }
   a.throws(()=>C.check({...t,seed:-1},0,"meaning","w0"));a.equal(C.check(t,0,"meaning","bad").correct,false);
  }
 }
 for(let variant=0;variant<2;variant++)for(let seed=0;seed<30;seed++){
  const t=C.make(kind,null,variant,seed);a.equal(t.questions.length,8);a.equal(new Set(t.questions.map(q=>q.groupId)).size,8);
  for(const [i,q] of t.questions.entries())for(const step of ["meaning","spelling"])for(const o of step==="meaning"?q.meaningOptions:q.spellingOptions){a.equal(C.check(t,i,step,o.id).correct,o.id===q.answer);mixed++;}
 }
}
a.throws(()=>C.make("daily","population",0,0));a.throws(()=>C.make("daily",null,2,0));a.throws(()=>C.make("bad",null,0,0));a.doesNotThrow(()=>C.make("school",null,1,0xffffffff));
console.log("Homophones PASS: "+JSON.stringify(counts)+" / "+checked+" pair and "+mixed+" mixed checks");
