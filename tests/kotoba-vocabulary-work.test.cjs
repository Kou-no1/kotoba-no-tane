"use strict";
const a=require("node:assert/strict"),C=require("../kotoba-vocabulary-work-core.js"),M=require("../kotoba-map-core.js"),R=require("../kotoba-relations-core.js");
a.deepEqual(C.validate(),{worksheets:13,mapWorksheets:8,relationWorksheets:5,mapQuestions:30,relationQuestions:40,pagesPerWorksheet:2});let count=0;const pairs=new Set();
for(const t of C.catalogue())for(let seed=0;seed<100;seed++){
 const w=C.make(t.kind,t.id,seed);a.deepEqual(w,C.make(t.kind,t.id,seed));a.ok(Object.isFrozen(w.questions));a.equal(w.questions.length,w.answers.length);
 if(t.kind==="map"){const x=M.make(t.id,seed);a.deepEqual(w.questions.map(q=>q.id),x.questions.map(q=>q.itemId));for(const [i,q] of x.questions.entries()){const word=M.word(t.id,q.itemId),ans=w.answers[i];a.equal(w.questions[i].name,word.name);a.deepEqual(w.questions[i].image,word.image);a.equal(ans.label,w.legend.find(g=>g.id===q.answer).label);a.equal(ans.why,word.why);a.ok(!("answer" in w.questions[i]));count++;}}
 else{a.equal(w.questions.length,8);for(const [i,q] of w.questions.entries()){const p=R.get(q.pairId);pairs.add(p.id);const index=Number(q.id.split("-").at(-1)),ans=w.answers[i];a.equal(q.prompt,p.questions[index].prompt);a.equal(ans.text,p.words[p.questions[index].answer].word);a.equal(ans.label,q.options.find(o=>o.text===ans.text).label);a.equal(ans.why,p.questions[index].explain);a.ok(!("answer" in q));count++;}}
}
a.equal(pairs.size,20);a.throws(()=>C.make("map","bad"));a.throws(()=>C.make("near","opposite-1"));a.throws(()=>C.make("map","water",-1));console.log("Vocabulary worksheet PASS: 13 titles / "+count+" matched questions and answers");
