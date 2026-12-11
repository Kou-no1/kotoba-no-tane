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
