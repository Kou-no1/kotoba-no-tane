"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),C=require("../kanji-library-core.js");
const HASH="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
function audit(file){
 const bytes=fs.readFileSync(file);
 assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),HASH,"Pinned complete dataset");
 const data=JSON.parse(bytes),ctx=vm.runInNewContext(fs.readFileSync(path.join(root,"kotoba-core.js"),"utf8")+"\n({gradeMap,builtins,gradeOf})");
 assert.equal(ctx.gradeMap.size,1026);assert.equal(data.complete,true);C.validate(data,ctx.gradeMap);
 const report={characters:0,strokes:0,forward:0,backward:0,grades:[0,0,0,0,0,0],missingRadical:[],missingGradeWords:[],missingAllWords:[],badSource:[]};
 for(const [k,g] of ctx.gradeMap){
  const r=data.characters[k];assert.ok(r,k+" missing");assert.equal(r.grade,g,k);
  report.characters++;report.strokes+=r.strokeCount;report.grades[g-1]++;
  for(let n=0;n<r.strokeCount;n++){assert.equal(C.step(r,n,1),n+1,k+" forward");report.forward++;}
  for(let n=r.strokeCount;n>0;n--){assert.equal(C.step(r,n,-1),n-1,k+" backward");report.backward++;}
  assert.equal(C.step(r,0,-1),0,k+" lower bound");assert.equal(C.step(r,r.strokeCount,1),r.strokeCount,k+" upper bound");
  if(!C.radicalKeys(r).length)report.missingRadical.push(k);
  const words=C.examples(ctx.builtins,k,g,ctx.gradeOf);
  if(!words.length)report.missingGradeWords.push(k);
  assert.ok(words.every(w=>w.word.includes(k)&&ctx.gradeOf(w.word)<=g),k+" word scope");
  if(!C.examples(ctx.builtins,k,7,ctx.gradeOf).length)report.missingAllWords.push(k);
  if(r.sourceFile!==k.codePointAt(0).toString(16).padStart(5,"0")+".svg")report.badSource.push(k);
 }
 assert.equal(report.characters,1026);assert.equal(report.strokes,9662);assert.equal(report.forward,9662);assert.equal(report.backward,9662);
 assert.deepEqual(report.grades,[80,160,200,202,193,191]);assert.deepEqual(report.badSource,[]);
 assert.deepEqual(report.missingRadical,[]);assert.deepEqual(report.missingGradeWords,[]);assert.deepEqual(report.missingAllWords,[]);
 console.log("All educational kanji core checks passed:",JSON.stringify(report));
 return report;
}
if(require.main===module)audit(process.argv[2]||path.join(root,"data/kanjivg/strokes.json"));
module.exports={audit};
