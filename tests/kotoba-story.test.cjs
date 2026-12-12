"use strict";
const assert=require("node:assert/strict"),C=require("../kotoba-story-core.js"),D=require("../kotoba-story-data.js");
assert.deepEqual(C.validateData(),{stories:8,questions:32,choiceQuestions:24,orderQuestions:8,conversationPrompts:8});
// Independent content review: literal answers, explicitly stated in the original 3 sentences.
const correct={park:["あおい","こうえん","とりを おどろかせないため"],rainy:["あめ","えを かいた","あめで そとに でられないから"],letter:["おばあちゃん","きって","てがみを おくるため"],salad:["おみせ","キャベツ","サラダを つくるため"],train:["おとうさん","やま","やまが みえたと おしえるため"],moon:["よる","つき","つきの かたちを おぼえておくため"],fish:["すいぞくかん","さかな","さかなが およぐ ようすを みるため"],music:["なつ","らっぱ","おとが おおきいと おもったから"]};
const evidence={park:[0,0,1],rainy:[0,1,1],letter:[0,1,1],salad:[0,1,1],train:[0,1,1],moon:[0,1,1],fish:[0,1,1],music:[0,0,1]};
let count=0;
for(const s of D.stories){
 for(let seed=0;seed<100;seed++){
  const task=C.make(s.id,seed);assert.deepEqual(task,C.make(s.id,seed));assert.ok(Object.isFrozen(task)&&Object.isFrozen(task.questions)&&Object.isFrozen(task.questions[0].options));
  for(let i=0;i<3;i++){const q=task.questions[i],right=q.options.find(o=>o.id===q.answer[0]);assert.equal(right.text,correct[s.id][i]);assert.deepEqual(q.evidence,[evidence[s.id][i]]);
   for(const o of q.options){const result=C.check(task,i,[o.id]);assert.equal(result.correct,o.text===correct[s.id][i]);assert.deepEqual(result.evidence,result.correct?[s.sentences[evidence[s.id][i]]]:[]);}
   assert.equal(C.check(task,i,[]).correct,false);assert.equal(C.check(task,i,[right.id,right.id]).correct,false);count++;
  }
  const q=task.questions[3];assert.equal(q.type,"order");assert.deepEqual(q.answer,["e0","e1","e2"]);assert.notDeepEqual(q.options.map(o=>o.id),q.answer);
  for(const p of [["e0","e1","e2"],["e0","e2","e1"],["e1","e0","e2"],["e1","e2","e0"],["e2","e0","e1"],["e2","e1","e0"]]){const result=C.check(task,3,p);assert.equal(result.correct,p.join()==="e0,e1,e2");assert.deepEqual(result.evidence,result.correct?s.sentences:[]);}
  assert.equal(C.check(task,3,["e0","e0","e1"]).correct,false);assert.equal(C.check(task,3,["e0","e1"]).correct,false);
  assert.throws(()=>C.check({...task,reflection:"改変"},0,[]));assert.throws(()=>C.check(task,4,[]));count++;
 }
}
assert.throws(()=>C.make("unknown",0));assert.throws(()=>C.make("park",-1));assert.throws(()=>C.make("park",0x100000000));assert.doesNotThrow(()=>C.make("park",0xffffffff));console.log("PASS: 8 reviewed original stories / 32 tasks / "+count+" seeded question cases, all 6 order permutations per story and seed");
