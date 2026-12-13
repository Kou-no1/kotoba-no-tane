"use strict";
const assert=require("node:assert/strict"),C=require("../kotoba-courses-core.js"),L=require("../kotoba-learning-core.js");
const expected={listening:["listen","beats","chain"],speaking:["describe","compose","story"],vocabulary:["group","map","relations"],kanji:["map","homophones","library"],reading:["story","reading","explain"],writing:["reading","explain","readingwork"]};
assert.deepEqual(C.validate(),{courses:6,steps:18,activities:14,returnPages:10});
const bank=new Map(L.activities().map(a=>[a.id,a]));
let n=0;
for(const c of C.catalogue()){
 assert.ok(Object.isFrozen(c));assert.deepEqual(c.steps.map(s=>s.activity),expected[c.id]);
 for(let i=1;i<=3;i++){const s=C.stepFor(c.id,i),base=new URL(bank.get(s.activity).href,"https://local.invalid/sub/"),url=new URL(C.lessonUrl(c.id,i),"https://local.invalid/sub/");
  assert.equal(url.pathname,base.pathname);for(const [k,v] of base.searchParams)assert.equal(url.searchParams.get(k),v);assert.equal(url.searchParams.get("course"),c.id);assert.equal(url.searchParams.get("step"),String(i));assert.equal(url.hash,base.hash);
  assert.deepEqual(C.returnFor(url.pathname,url.search),{url:C.courseUrl(c.id,i),title:c.title,step:i});assert.deepEqual(C.locationFor(new URL(C.courseUrl(c.id,i),"https://local.invalid/").search),{id:c.id,step:i});assert.equal(C.returnFor("/sub/unknown.html",url.search),null);assert.equal(C.returnFor(url.pathname,url.search+"&step=1"),null);if(base.searchParams.has("mode")){url.searchParams.set("mode","invalid");assert.equal(C.returnFor(url.pathname,url.search),null);}n++;
 }
 assert.deepEqual(C.locationFor("?course="+c.id+"&step=4"),{id:c.id,step:4});assert.equal(C.returnFor("/kotoba-play.html","?course="+c.id+"&step=4"),null);assert.deepEqual(C.locationFor("?course="+c.id+"&step=999"),{id:c.id,step:1});
}
assert.equal(C.locationFor("?course=invalid&step=2"),null);assert.throws(()=>C.lessonUrl("unknown",1));assert.throws(()=>C.lessonUrl("listening",4));assert.throws(()=>C.courseUrl("listening",0));
console.log("Courses PASS: 6 courses / "+n+" step routes, valid return links, no arbitrary destinations, invalid URL fallback");

const formats=["all","picture","text","paper"];
assert.equal(C.goals().length,6);let preferenceChecks=0;
for(const g of C.goals())for(const f of formats){const r=C.recommendation(g.id,f),course=C.get(r.courseId);assert.equal(course.domain,g.id);assert.deepEqual(r.matches.map(x=>x.step),course.steps.map((s,i)=>({step:i+1,a:bank.get(s.activity)})).filter(x=>f==="all"||x.a.styles.includes(f)).map(x=>x.step));assert.equal(r.available,L.select(g.id,f).activities.length);for(const m of r.matches)assert.equal(m.href,C.courseUrl(course.id,m.step));preferenceChecks++;}
assert.deepEqual(C.recommendation("write","paper").matches.map(m=>m.step),[3]);assert.equal(C.recommendation("read","paper").matches.length,0);assert.equal(C.recommendation("read","paper").available,2);assert.equal(C.recommendation("listen","paper").matches.length,0);assert.equal(C.recommendation("invalid","all"),null);assert.equal(C.recommendation("read","bad"),null);assert.deepEqual(C.preferences("?goal=read&style=paper"),{goal:"read",style:"paper"});assert.deepEqual(C.preferences("?goal=read&goal=write&style=bad"),{goal:"",style:"all"});assert.deepEqual(C.preferences(""),{goal:"",style:"all"});
console.log("Course recommendations PASS: "+preferenceChecks+" goal/format combinations and explicit fallback, no learner diagnosis.");
