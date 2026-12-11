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
