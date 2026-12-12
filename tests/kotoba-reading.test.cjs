"use strict";
const assert=require("node:assert/strict"),C=require("../kotoba-reading-core.js"),D=require("../kotoba-reading-data.js");
assert.deepEqual(C.validate(),{stories:6,paragraphs:12,sentences:36,questions:18,answerEvidenceSteps:36,reflections:6});
const answers={park:["木の えだ","とりを おどろかせたくなかったから","うれしい"],salad:["やさい","サラダを つくるため","じぶんで てつだえたから"],rainy:["にじの 絵に いろを ぬった","こうえんに 行く つもりだったから","ほっと した"],letter:["おばあちゃん","元気なことを つたえたかったから","おばあちゃんが よろこぶこと"],train:["大きな 山","おとうさんにも 山を 見てほしかったから","にっこり していた"],moon:["ほそい","月の かたちを おぼえておくため","うれしく なった"]};
const evidence={park:[3,2,4],salad:[3,1,4],rainy:[3,1,5],letter:[0,1,4],train:[2,3,4],moon:[1,2,5]};
let pairs=0;
for(const s of D.stories)for(let seed=0;seed<100;seed++){
 const t=C.make(s.id,seed);assert.deepEqual(t,C.make(s.id,seed));assert.ok(Object.isFrozen(t.questions[0].options));
 for(let i=0;i<3;i++){const q=t.questions[i];assert.equal(q.options.find(o=>o.id===q.answer).text,answers[s.id][i]);assert.deepEqual(q.evidence,[evidence[s.id][i]]);
  for(const o of q.options){assert.equal(C.checkAnswer(t,i,o.id).correct,o.text===answers[s.id][i]);for(let j=0;j<6;j++){const r=C.checkEvidence(t,i,o.id,j),correct=o.text===answers[s.id][i]&&j===evidence[s.id][i];assert.equal(r.correct,correct);assert.equal(r.explanation,correct?q.explain:null);pairs++;}}
  assert.equal(C.checkEvidence(t,i,q.answer,-1).correct,false);assert.equal(C.checkEvidence(t,i,q.answer,"3").correct,false);assert.equal(C.checkAnswer(t,i,"fake").correct,false);}
 assert.throws(()=>C.checkAnswer({...t,title:"changed"},0,"c0"));assert.throws(()=>C.checkEvidence(t,3,"c0",0));
}
assert.throws(()=>C.make("bad",0));assert.throws(()=>C.make("park",-1));assert.doesNotThrow(()=>C.make("park",0xffffffff));console.log("Reading PASS: 6 stories, 18 questions, "+pairs+" answer/evidence combinations checked");
