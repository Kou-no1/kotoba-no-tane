"use strict";
(function(root,factory){const node=typeof module==="object"&&module.exports,api=factory(node?require("./kotoba-reading-data.js"):root.KotobaReadingData);if(node)module.exports=api;else root.KotobaReading=api;})(typeof globalThis!=="undefined"?globalThis:this,function(D){
 if(!D||D.schemaVersion!==1)throw Error("教材を よみこめません");
 const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 const unique=xs=>new Set(xs).size===xs.length,int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 const txt=s=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=180;
 const byId=new Map(D.stories.map(s=>[s.id,s]));
 function validate(){
  if(D.stories.length!==6||byId.size!==6)throw Error("物語の数");
  for(const s of D.stories){
   if(!/^[a-z]+$/.test(s.id)||s.source!==s.id||!txt(s.title)||!txt(s.reflection)||s.paragraphs.length!==2||!s.paragraphs.every(p=>p.length===3&&p.every(txt))||!unique(s.paragraphs.flat())||s.questions.length!==3||s.questions.map(q=>q.kind).join()!=="fact,reason,feeling")throw Error("物語の形式: "+s.id);
   for(const q of s.questions)if(!txt(q.prompt)||!txt(q.explain)||q.options.length!==3||!q.options.every(txt)||!unique(q.options)||!int(q.answer,0,2)||q.evidence.length<1||!unique(q.evidence)||!q.evidence.every(i=>int(i,0,5)))throw Error("問題の形式: "+s.id);
  }
  return {stories:6,paragraphs:12,sentences:36,questions:18,answerEvidenceSteps:36,reflections:6};
 }
 validate();
 function make(id,seed){
  const s=byId.get(id);if(!s||!int(seed,0,0xffffffff))throw Error("教材を えらんでね");
  let n=seed>>>0;
  const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  const questions=s.questions.map((q,i)=>{const options=q.options.map((text,j)=>({id:"c"+j,text}));for(let k=2;k>0;k--){const j=Math.floor(random()*(k+1));[options[k],options[j]]=[options[j],options[k]];}
   return {id:"q"+i,kind:q.kind,prompt:q.prompt,options,answer:"c"+q.answer,evidence:q.evidence.slice(),explain:q.explain};});
  return freeze({id,seed,title:s.title,source:s.source,paragraphs:s.paragraphs.map(p=>p.slice()),sentences:s.paragraphs.flat(),questions,reflection:s.reflection});
 }
 function question(task,i){if(!task||typeof task!=="object"||!int(i,0,2))throw Error("問題が違います");const t=make(task.id,task.seed);if(JSON.stringify(t)!==JSON.stringify(task))throw Error("問題が変更されています");return t.questions[i];}
 function checkAnswer(task,i,id){const q=question(task,i);return {correct:q.options.some(o=>o.id===id)&&id===q.answer};}
 function checkEvidence(task,i,id,sentence){const q=question(task,i);const correct=id===q.answer&&int(sentence,0,5)&&q.evidence.includes(sentence);return {correct,explanation:correct?q.explain:null};}
 return Object.freeze({validate,catalogue:()=>D.stories.map(s=>({id:s.id,title:s.title,source:s.source})),make,checkAnswer,checkEvidence});
});
