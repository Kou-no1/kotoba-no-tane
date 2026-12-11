"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),root=path.resolve(__dirname,"..");
const C=require("../kanji-contrast-core.js"),raw=require("../kanji-contrast-data.js");
const ctx=vm.runInNewContext(fs.readFileSync(path.join(root,"kotoba-core.js"),"utf8")+"\n({builtins,gradeOf})");
const groups=C.prepare(raw,ctx.builtins,ctx.gradeOf);
assert.equal(groups.length,24);assert.equal(groups.flatMap(g=>g.entries).length,52);
assert.equal(new Set(groups.flatMap(g=>g.entries.map(e=>e.id))).size,52);
for(const g of groups){
 const qs=C.questions(g,()=>.4);assert.equal(qs.length,g.entries.length);
 for(const q of qs){assert.equal(q.choices.length,g.entries.length);assert.ok(q.choices.every(v=>!q.prompt.includes(v)));assert.equal(C.judge(q,q.answer).correct,true);assert.equal(C.judge(q,q.choices.find(v=>v!==q.answer)).correct,false);assert.equal(C.judge(q,"unknown"),null);assert.ok(q.full.includes(q.answer));assert.ok(ctx.gradeOf(q.full)<=g.grade);}
}
assert.throws(()=>C.prepare([{...raw[0],grade:1}],ctx.builtins,ctx.gradeOf));
assert.throws(()=>C.prepare([{...raw[0],entries:raw[0].entries.map(e=>[e[0],e[1],"人口{}",e[3]])}],ctx.builtins,ctx.gradeOf));
console.log("24 curated comparison groups / 52 canonical vocabulary references validated");

assert.deepEqual([...new Set(groups.map(g=>g.grade))].sort(),[1,2,3,4,5,6]);

const plan=C.selectGroups(groups,["population","shouka","population"]);
assert.equal(plan.groups.length,2);assert.equal(plan.groups[0].id,"population");
assert.ok(C.selectGroups(groups,groups.slice(0,5).map(g=>g.id)).error);
assert.ok(C.selectGroups(groups,["unknown"]).error);assert.ok(C.selectGroups(groups,[]).error);
for(let n=0;n<100;n++){let seed=n+1;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const qs=C.mixedQuestions(plan.groups,rng);assert.equal(qs.length,5);assert.equal(new Set(qs.map(q=>q.id)).size,5);for(const q of qs){const g=plan.groups.find(g=>g.id===q.groupId);assert.equal(q.reading,g.reading);assert.ok(q.choices.every(w=>g.entries.some(e=>e.word===w)));assert.ok(C.judge(q,q.answer).correct);}}
console.log("Mixed comparison pack: selection and 100 deterministic seeds passed");

const V=require("../kanji-contrast-visuals.js");
assert.deepEqual(V.validate(groups,ctx.gradeOf),{groups:24,words:52});
assert.equal(V.get("decimal-few","小数").params.filled/10,1.5);
assert.equal(V.get("decimal-few","少数").params.selected,2);
assert.equal(V.get("decimal-few","少数").params.total,8);
assert.equal(V.get("kikan","期間").params.days,7);
assert.equal(V.get("sun-fire","火").kind,"flame");
assert.equal(V.get("not-a-group","火"),null);
assert.ok(groups.every(g=>g.entries.every(e=>V.get(g.id,e.word))));
assert.throws(()=>V.validate(groups.filter(g=>g.id!=="population"),ctx.gradeOf));
const fake=(tag)=>({tag,attrs:{},children:[],dataset:{},setAttribute(k,v){this.attrs[k]=v;},append(...xs){this.children.push(...xs);}});
const doc={createElement:fake,createElementNS:(_ns,tag)=>fake(tag)};
for(const v of V.records){
 const fig=V.figure(doc,v.group,v.word);
 assert.equal(fig.dataset.visualWord,v.word);
 assert.equal(fig.children[0].attrs.role,"img");
 assert.ok(fig.children[0].attrs["aria-label"].includes(v.word));
 assert.ok(fig.children[0].children.length>0);
 assert.equal(fig.children[1].textContent,v.caption);
}
const decimal=V.figure(doc,"decimal-few","小数").children[0].children.filter(e=>e.tag==="rect");
assert.equal(decimal.length,20);assert.equal(decimal.filter(e=>e.attrs.class==="visual-accent").length,15);
const minority=V.figure(doc,"decimal-few","少数").children[0].children.filter(e=>e.tag==="circle");
assert.equal(minority.length,8);assert.equal(minority.filter(e=>e.attrs.class==="visual-accent").length,2);
assert.equal(V.figure(doc,"kikan","期間").children[0].children.filter(e=>e.tag==="rect").length,7);
assert.ok(V.figure(doc,"routes","回路").children[0].children.some(e=>e.tag==="path"&&e.attrs.d==="M34 20 H206 V44 M206 64 V82 H132 M108 82 H34 V20"));
console.log("24 complete visual groups / 52 original diagrams, numeric primitives and circuit continuity checks passed");

const expectedCourses=[1,1,1,3,3,1];
for(let grade=1;grade<=6;grade++){
 const course=C.courses(groups,grade),expected=groups.filter(g=>g.grade===grade);
 assert.equal(course.length,expectedCourses[grade-1]);
 assert.deepEqual(course.flatMap(c=>c.groups.map(g=>g.id)),expected.map(g=>g.id));
 assert.ok(course.every(c=>c.groups.length>=1&&c.groups.length<=3&&c.groups.every(g=>g.grade===grade)&&c.questions===c.groups.reduce((n,g)=>n+g.entries.length,0)));
}
assert.equal(C.courses(groups,0).length,0);
assert.equal(C.courses(groups,7).length,0);
console.log("10 exact-grade family courses cover all 24 groups without omissions");

const allInitial=C.mixedQuestions(groups,()=>.35);
assert.equal(allInitial.length,52);
const allWrong=allInitial.map(q=>({id:q.id,choice:q.choices.find(w=>w!==q.answer)}));
const allAlternate=C.reviewQuestions(groups,allInitial,allWrong,()=>.42);
assert.equal(allAlternate.length,52);
for(const q of allAlternate){
 const original=allInitial.find(x=>x.id===q.id),g=groups.find(g=>g.id===q.groupId);
 assert.equal(q.variant,"alternate");assert.notEqual(q.prompt,original.prompt);assert.equal(q.answer,original.answer);assert.equal(q.reading,original.reading);
 assert.ok(q.choices.every(w=>!q.prompt.includes(w)));assert.ok(ctx.gradeOf(q.full)<=g.grade);
 assert.ok(C.judge(q,q.answer).correct);
}
assert.equal(C.reviewQuestions(groups,allInitial,allWrong.slice(0,1)).length,0);
const a=allInitial.slice(0,3),attempts=a.map((q,i)=>({id:q.id,choice:i===1?q.choices.find(w=>w!==q.answer):q.answer}));
const summary=C.roundSummary(a,[...attempts,{id:a[1].id,choice:a[1].answer},{id:"unknown",choice:"unknown"}]);
assert.equal(summary.correct,2);assert.equal(summary.answered,3);assert.equal(summary.missed.length,1);assert.equal(summary.complete,true);
assert.equal(C.roundSummary(a,[{id:a[0].id,choice:"invalid"}]).answered,0);
const retry=C.reviewQuestions(groups,a,attempts,()=>.5);
assert.equal(retry.length,1);assert.equal(retry[0].id,a[1].id);
assert.equal(C.reviewQuestions(groups,retry,[{id:retry[0].id,choice:retry[0].answer}]).length,0);
assert.equal(C.reviewQuestions(groups,retry,[{id:retry[0].id,choice:retry[0].choices.find(w=>w!==retry[0].answer)}])[0].variant,"initial");
assert.equal(C.reviewQuestions(groups.filter(g=>g.id!==retry[0].groupId),a,attempts).length,0);
assert.throws(()=>C.prepare([{...raw[0],entries:raw[0].entries.map(e=>[...e.slice(0,4),e[2],e[3]])}],ctx.builtins,ctx.gradeOf));
console.log("52 alternate contexts and first-answer-only missed-word review validated");

const reviewSource=C.mixedQuestions(groups.filter(g=>["shouka","heat-thickness","move-copy-project","stone-will-doctor"].includes(g.id)),()=>.4);
assert.equal(reviewSource.length,12);
for(const n of [0,1,3,4,12]){
 const answers=reviewSource.map((q,i)=>({id:q.id,choice:i<n?q.choices.find(x=>x!==q.answer):q.answer}));
 const before=JSON.stringify({reviewSource,answers});
 const packet=C.reviewPacket(groups,reviewSource,answers);
 if(!n){assert.ok(packet.error);continue;}
 assert.ok(!packet.error,packet.error);
 assert.equal(packet.questions.length,n);assert.equal(packet.pages.length,Math.ceil(n/3));
 assert.ok(packet.pages.every(p=>p.length>=1&&p.length<=3));
 assert.deepEqual(packet.pages.flat().map(q=>q.id),reviewSource.slice(0,n).map(q=>q.id));
 for(const [i,q] of packet.questions.entries()){
  assert.equal(q.number,i+1);assert.equal(q.variant,"alternate");assert.notEqual(q.prompt,reviewSource[i].prompt);assert.equal(q.answer,reviewSource[i].answer);
  assert.ok(q.choices.every(w=>!q.prompt.includes(w)));assert.ok(q.grade>=1&&q.grade<=6);
 }
 assert.equal(JSON.stringify({reviewSource,answers}),before);
 assert.deepEqual(packet,C.reviewPacket(groups,reviewSource,answers));
 assert.match(packet.worksheetId,/^B48-REVIEW-[0-9A-F]{8}$/);
}
assert.ok(C.reviewPacket(groups,reviewSource,[]).error);
const wholeWrong=allInitial.map(q=>({id:q.id,choice:q.choices.find(w=>w!==q.answer)}));
assert.ok(C.reviewPacket(groups,allInitial,wholeWrong).error);
console.log("Review worksheet snapshots: 1/3/4/12 items, stable page order and no scope expansion passed");

assert.equal(groups.filter(g=>g.guidance.length>0).length,24);
assert.equal(groups.find(g=>g.id==="decimal-few").prerequisite,"算数で小数を学んだ後に取り組む。");

const reviewInventory=require("../scripts/contrast-review.cjs").inventory();
assert.equal(reviewInventory.length,104);assert.equal(new Set(reviewInventory.map(r=>r.id)).size,104);
assert.ok(reviewInventory.every(r=>r.reviewStatus==="要教員確認"&&r.reviewDecision===""&&r.reviewComment===""&&r.fingerprint.length===64&&r.distractors.length>=1));
assert.deepEqual(reviewInventory,require("../scripts/contrast-review.cjs").inventory());
console.log("24 teaching notes and 104 reviewable contexts validated");
