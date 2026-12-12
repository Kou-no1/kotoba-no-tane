"use strict";
const a=require("node:assert/strict"),C=require("../kotoba-homophone-work-core.js"),H=require("../kotoba-homophones-core.js");
a.deepEqual(C.validate(),{groups:32,dailyGroups:8,schoolGroups:24,worksheets:64,contexts:138,answerStages:276,pagesPerWorksheet:2});
let count=0;
for(const g of C.catalogue())for(const variant of [0,1])for(let seed=0;seed<30;seed++){
 const t=H.make(g.kind,g.id,variant,seed),w=C.make(g.kind,g.id,variant,seed);
 a.deepEqual(w,C.make(g.kind,g.id,variant,seed));a.ok(Object.isFrozen(w.student)&&Object.isFrozen(w.answer));a.equal(w.student.length,t.questions.length);
 for(const [i,q] of t.questions.entries()){const s=w.student[i],k=w.answer[i];a.equal(s.id,"q"+q.entryIndex);a.equal(s.prompt,q.prompt);a.deepEqual(s.meaningOptions.map(o=>[o.id,o.text]),q.meaningOptions.map(o=>[o.id,o.text]));a.deepEqual(s.spellingOptions.map(o=>[o.id,o.text]),q.spellingOptions.map(o=>[o.id,o.text]));a.ok(!("answer" in s)&&!("reason" in s)&&!("full" in s));a.equal(k.meaningLabel,s.meaningOptions.find(o=>o.id===q.answer).label);a.equal(k.meaning,s.meaningOptions.find(o=>o.id===q.answer).text);a.equal(k.spellingLabel,s.spellingOptions.find(o=>o.id===q.answer).label);a.equal(k.spelling,s.spellingOptions.find(o=>o.id===q.answer).text);a.equal(k.full,q.full);a.equal(k.reason,q.reason);count+=2;}
 a.equal(w.guidance,H.get(g.id).guidance);
}
a.equal(count,8280);a.throws(()=>C.make("daily","population",0));a.throws(()=>C.make("daily","rain-candy",2));a.throws(()=>C.make("daily","rain-candy",0,-1));a.throws(()=>C.make("daily","rain-candy",0,"42"));console.log("Homophone worksheet PASS: 64 forms / "+count+" meaning and spelling correspondences");
