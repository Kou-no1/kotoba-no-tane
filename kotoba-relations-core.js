"use strict";
(function(root,factory){const c=typeof module==="object"&&module.exports,v=factory(c?require("./kotoba-relations-data.js"):root.KotobaRelationsData);if(c)module.exports=v;else root.KotobaRelations=v;})(typeof globalThis!=="undefined"?globalThis:this,function(D){
 if(!D||D.schemaVersion!==1)throw Error("教材を 読みこめません");
 const kinds=["opposite","near"],byId=new Map(D.pairs.map(p=>[p.id,p])),txt=s=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=180,int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 const freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 function validate(){
  if(D.pairs.length!==20||byId.size!==20||D.pairs.filter(p=>p.kind==="opposite").length!==12||D.pairs.filter(p=>p.kind==="near").length!==8)throw Error("教材数");
  for(const p of D.pairs){
   if(!/^[a-z]+$/.test(p.id)||!kinds.includes(p.kind)||!txt(p.theme)||!txt(p.note)||p.words.length!==2||p.words[0].word===p.words[1].word||!p.words.every(w=>[w.word,w.reading,w.meaning,w.example].every(txt))||p.questions.length!==2||!p.questions.every(q=>txt(q.prompt)&&txt(q.explain)&&int(q.answer,0,1))||p.questions[0].answer===p.questions[1].answer)throw Error("教材の形式: "+p.id);
   if(p.kind==="opposite"&&!p.questions.every(q=>q.prompt.includes("（　）")))throw Error("空欄の形式: "+p.id);
  }
  return {pairs:20,oppositePairs:12,nearPairs:8,questions:40,wordEntries:40};
 }
 validate();
 function get(id){const p=byId.get(id);if(!p)throw Error("組を えらんでね");return p;}
 function catalogue(kind){if(!kinds.includes(kind))throw Error("種類を えらんでね");return D.pairs.filter(p=>p.kind===kind).map(p=>({id:p.id,theme:p.theme,words:p.words.map(w=>w.word)}));}
 function randomFor(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function shuffle(xs,r){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function make(kind,id,seed){
  if(!kinds.includes(kind)||!int(seed,0,0xffffffff)||(id!==null&&get(id).kind!==kind))throw Error("出題条件を たしかめてね");
  const r=randomFor(seed),rows=id?[get(id)]:shuffle(D.pairs.filter(p=>p.kind===kind),r).slice(0,8);
  const questions=rows.flatMap(p=>{const indices=id?shuffle([0,1],r):[Math.floor(r()*2)];return indices.map(i=>{const q=p.questions[i];return {pairId:p.id,questionIndex:i,prompt:q.prompt,options:shuffle(p.words.map((w,j)=>({id:"w"+j,word:w.word,reading:w.reading})),r),answer:"w"+q.answer};});});
  return freeze({kind,id,seed,questions});
 }
 function check(task,i,option){
  if(!task||typeof task!=="object")throw Error("問題が 違います");
  const expected=make(task.kind,task.id,task.seed);
  if(JSON.stringify(expected)!==JSON.stringify(task)||!int(i,0,expected.questions.length-1))throw Error("問題が 変更されています");
  const q=expected.questions[i],correct=q.answer===option&&q.options.some(o=>o.id===option),p=get(q.pairId);
  return {correct,detail:correct?freeze({answer:p.words[p.questions[q.questionIndex].answer],explain:p.questions[q.questionIndex].explain,note:p.note}):null};
 }
 return Object.freeze({validate,get,catalogue,make,check});
});
