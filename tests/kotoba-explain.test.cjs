"use strict";
const a=require("node:assert/strict"),C=require("../kotoba-explain-core.js"),D=require("../kotoba-explain-data.js");
a.deepEqual(C.validate(),{texts:6,paragraphs:12,sentences:36,questions:18,evidenceTasks:6,writingPrompts:18,writingExamples:6});
const expected={library:["図書室で 本を かえす ほうほう","かかりの 人に つたえる","きまりを まもって 本を かえす"],observe:["かんさつメモの かき方","分けて かく","見た 日や ばしょ、ようすを メモに のこす"],umbrella:["あめの 日の かさの あつかい方","人が つまずくことが あるから","かさを きめられた ばしょに おき、まわりに 気を つける"],paper:["おりがみを 四人に 分ける ほうほう","べつの 入れものに おく","一まいずつ 分けて、おなじ かずか たしかめる"],bag:["あしたの もちものの たしかめ方","しるしを つける","おしらせや メモを 見て、もちものを 一つずつ たしかめる"],notice:["かかりの おしらせの かき方","いつ、どこで するか","ひつような ことを みじかく まとめて つたえる"]};
const evidence={library:4,observe:4,umbrella:4,paper:4,bag:3,notice:2};
let answerChecks=0,evidenceChecks=0;
for(const s of D.texts)for(let seed=0;seed<100;seed++){
 const t=C.make(s.id,seed);a.deepEqual(t,C.make(s.id,seed));a.ok(Object.isFrozen(t.questions[0].options));a.deepEqual(t.questions[1].evidence,[evidence[s.id]]);
 for(let i=0;i<3;i++){const q=t.questions[i];a.equal(q.options.find(o=>o.id===q.answer).text,expected[s.id][i]);
  for(const o of q.options){const correct=o.text===expected[s.id][i],r=C.check(t,i,o.id);a.equal(r.correct,correct);a.deepEqual(r.evidence,correct&&i!==1?q.evidence:[]);a.equal(r.explanation,correct&&i!==1?q.explain:null);answerChecks++;
   if(i===1)for(let j=0;j<6;j++){const r=C.checkEvidence(t,i,o.id,j),right=correct&&j===evidence[s.id];a.equal(r.correct,right);a.deepEqual(r.evidence,right?[j]:[]);a.equal(r.explanation,right?q.explain:null);evidenceChecks++;}
  }
  a.equal(C.check(t,i,"unknown").correct,false);
 }
 a.throws(()=>C.check({...t,title:"改変"},0,"c0"));a.throws(()=>C.checkEvidence(t,0,"c0",0));a.equal(C.checkEvidence(t,1,t.questions[1].answer,-1).correct,false);
}
a.throws(()=>C.make("unknown",0));a.throws(()=>C.make("library",-1));a.doesNotThrow(()=>C.make("library",0xffffffff));
console.log("Explain PASS: 6 texts / 18 questions / "+answerChecks+" choice checks / "+evidenceChecks+" evidence checks");
