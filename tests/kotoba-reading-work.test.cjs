"use strict";
const a=require("node:assert/strict"),C=require("../kotoba-reading-work-core.js"),R=require("../kotoba-reading-core.js"),E=require("../kotoba-explain-core.js");
a.deepEqual(C.validate(),{worksheets:12,questions:36,evidenceTasks:24,writingFields:24,pagesPerWorksheet:2});
let checks=0;
for(const t of C.catalogue())for(let seed=0;seed<100;seed++){
 const task=(t.kind==="reading"?R:E).make(t.id,seed),w=C.make(t.kind,t.id,seed);
 a.deepEqual(w,C.make(t.kind,t.id,seed));a.deepEqual(w.paragraphs,task.paragraphs);a.ok(Object.isFrozen(w.student)&&Object.isFrozen(w.answer[0].evidence));a.equal(w.seed,seed);
 for(const [i,q] of task.questions.entries()){const s=w.student[i],key=w.answer[i],j=q.options.findIndex(o=>o.id===q.answer);a.equal(s.id,q.id);a.equal(s.prompt,q.prompt);a.deepEqual(s.options.map(o=>[o.id,o.text]),q.options.map(o=>[o.id,o.text]));a.equal(s.needsEvidence,t.kind==="reading"||q.kind==="detail");a.ok(!("answer" in s)&&!("evidence" in s)&&!("explain" in s));a.equal(key.label,["ア","イ","ウ"][j]);a.equal(key.text,q.options[j].text);a.deepEqual(key.evidence,q.evidence.map(k=>({number:k+1,text:task.sentences[k]})));a.equal(key.explain,q.explain);checks++;}
 if(t.kind==="reading"){a.deepEqual(w.writing,[{prompt:task.reflection,lines:3}]);a.deepEqual(w.example,[]);}else{a.deepEqual(w.writing.map(x=>x.prompt),task.writing);a.ok(w.writing.every(x=>x.lines===1));a.deepEqual(w.example,task.example);}
 a.equal(C.make(t.kind,t.id).seed,C.seedFor(t.kind,t.id));
}
a.throws(()=>C.make("unknown","park"));a.throws(()=>C.make("reading","bag"));a.throws(()=>C.make("__proto__","park"));a.throws(()=>C.make("reading","park",-1));a.throws(()=>C.make("reading","park","42"));a.doesNotThrow(()=>C.make("reading","park",0xffffffff));console.log("Reading worksheet PASS: 12 titles / "+checks+" matched question, answer and evidence cases");
