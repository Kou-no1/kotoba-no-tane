"use strict";
(function(root,factory){const node=typeof module==="object"&&module.exports,api=factory(node?require("./kotoba-explain-data.js"):root.KotobaExplainData);if(node)module.exports=api;else root.KotobaExplain=api;})(typeof globalThis!=="undefined"?globalThis:this,function(D){
 if(!D||D.schemaVersion!==1)throw Error("教材を よみこめません");
 const byId=new Map(D.texts.map(t=>[t.id,t])),int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,unique=a=>new Set(a).size===a.length;
 const txt=s=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=180;
 const freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 function validate(){
  if(D.texts.length!==6||byId.size!==6)throw Error("教材数");
  for(const t of D.texts){
   if(!/^[a-z]+$/.test(t.id)||!txt(t.title)||t.paragraphs.length!==2||!t.paragraphs.every(p=>p.length===3&&p.every(txt))||!unique(t.paragraphs.flat())||t.questions.length!==3||t.questions.map(q=>q.kind).join()!=="topic,detail,summary"||t.writing.length!==3||!t.writing.every(txt)||t.example.length!==3||!t.example.every(txt))throw Error("教材の形式: "+t.id);
   for(const q of t.questions){if(!txt(q.prompt)||!txt(q.explain)||q.options.length!==3||!q.options.every(txt)||!unique(q.options)||!int(q.answer,0,2)||!q.evidence.length||!unique(q.evidence)||!q.evidence.every(i=>int(i,0,5))||(q.kind==="detail"&&q.evidence.length!==1))throw Error("問題の形式: "+t.id);}
  }
  return {texts:6,paragraphs:12,sentences:36,questions:18,evidenceTasks:6,writingPrompts:18,writingExamples:6};
 }
 validate();
 function make(id,seed){
  const t=byId.get(id);if(!t||!int(seed,0,0xffffffff))throw Error("教材を えらんでね");
  let n=seed>>>0;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  const questions=t.questions.map((q,i)=>{const options=q.options.map((text,j)=>({id:"c"+j,text}));for(let k=2;k>0;k--){const j=Math.floor(random()*(k+1));[options[k],options[j]]=[options[j],options[k]];}return {id:"q"+i,kind:q.kind,prompt:q.prompt,options,answer:"c"+q.answer,evidence:q.evidence.slice(),explain:q.explain};});
  return freeze({id,seed,title:t.title,paragraphs:t.paragraphs.map(p=>p.slice()),sentences:t.paragraphs.flat(),questions,writing:t.writing.slice(),example:t.example.slice()});
 }
 function canonical(task){if(!task||typeof task!=="object")throw Error("問題が違います");const t=make(task.id,task.seed);if(JSON.stringify(t)!==JSON.stringify(task))throw Error("問題が変更されています");return t;}
 function check(task,index,id){const t=canonical(task);if(!int(index,0,2))throw Error("問題番号が違います");const q=t.questions[index],correct=q.options.some(o=>o.id===id)&&q.answer===id;return {correct,evidence:correct&&q.kind!=="detail"?q.evidence.slice():[],explanation:correct&&q.kind!=="detail"?q.explain:null};}
 function checkEvidence(task,index,id,sentence){const t=canonical(task);if(index!==1)throw Error("根拠を選ぶ問題ではありません");const q=t.questions[1],correct=id===q.answer&&int(sentence,0,5)&&q.evidence.includes(sentence);return {correct,evidence:correct?q.evidence.slice():[],explanation:correct?q.explain:null};}
 return Object.freeze({validate,make,check,checkEvidence,catalogue:()=>D.texts.map(t=>({id:t.id,title:t.title}))});
});
