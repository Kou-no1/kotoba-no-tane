"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,".."),C=require("../kanji-study-components.js");
const data=JSON.parse(fs.readFileSync(path.join(root,"data/kanjivg/components.json"),"utf8"));
const strokes=JSON.parse(fs.readFileSync(path.join(root,"data/kanjivg/strokes.json"),"utf8"));
C.validate(data,strokes);
let cases=0,covered=0;
for(const [k,r] of Object.entries(data.characters)){
 let matched=false;
 for(const e of new Set(r.groups.map(g=>g.element).filter(Boolean))){
  const expected=Object.entries(data.characters).filter(([other,v])=>other!==k&&v.groups.some(g=>g.element===e));
  const result=C.relatedParts(data,k,e);
  assert.equal(result.length,expected.length);
  assert.equal(new Set(result.map(x=>x.kanji)).size,result.length);
  if(result.length)matched=true;
  for(const x of result){
   const v=data.characters[x.kanji];
   assert.equal(v.grade,x.grade);
   assert.deepEqual(x.strokes,[...new Set(v.groups.filter(g=>g.element===e).flatMap(g=>g.strokes))].sort((a,b)=>a-b));
  }
  for(let grade=1;grade<=6;grade++)assert.deepEqual(C.relatedParts(data,k,e,grade),result.filter(v=>v.grade<=grade));
  cases++;
 }
 if(matched)covered++;
}
assert.equal(covered,989);
assert.equal(C.relatedParts(data,"海","氵").length,43);
assert.deepEqual(C.relatedParts(data,"海","毎").map(v=>v.kanji),["梅"]);
assert.deepEqual(C.relatedParts(data,"海","木"),[]);
assert.deepEqual(C.relatedParts(data,"海","氵",0),[]);
assert.deepEqual(C.relatedParts(null,"海","氵"),[]);
assert.deepEqual(C.relatedParts(data,"xyz","氵"),[]);
console.log(JSON.stringify({characters:1026,relatedCoverage:covered,cases,status:"passed"}));
