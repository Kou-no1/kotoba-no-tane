"use strict";
(function(root,factory){const node=typeof module==="object"&&module.exports,api=factory(node?require("./kotoba-story-data.js"):root.KotobaStoryData,node?require("./kotoba-play-data.js"):root.KotobaPlayData);if(node)module.exports=api;else root.KotobaStory=api;})(typeof globalThis!=="undefined"?globalThis:this,function(D,P){
 if(!D||D.schemaVersion!==1||!P||P.schemaVersion!==1)throw Error("教材を よみこめません");
 const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 const byId=new Map(D.stories.map(x=>[x.id,x])),items=new Map(P.items.map(x=>[x.id,x]));
 const validText=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=200;
 const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 const unique=xs=>new Set(xs).size===xs.length;
 function validateData(){
  if(D.stories.length!==8||byId.size!==8)throw Error("物語数");
  for(const s of D.stories){
   if(!/^[a-z]+$/.test(s.id)||!validText(s.title)||!validText(s.reflection)||s.sentences.length!==3||!s.sentences.every(validText)||s.items.length!==2||!unique(s.items)||!s.items.every(id=>items.has(id))||s.questions.length!==3||s.events.length!==3)throw Error("物語が不正: "+s.id);
   for(const q of s.questions){
    if(!["who","where","when","what","why"].includes(q.kind)||!validText(q.prompt)||q.options.length!==3||!unique(q.options.map(x=>x.id))||!unique(q.options.map(x=>x.text))||!q.options.some(x=>x.id===q.correct)||!int(q.evidence,0,2)||!q.options.every(x=>/^c[0-2]$/.test(x.id)&&validText(x.text)&&(!x.imageId||items.has(x.imageId))))throw Error("問題が不正: "+s.id);
   }
   if(s.questions.filter(q=>q.kind==="why").length!==1||!s.events.every((e,i)=>e.id==="e"+i&&e.evidence===i&&validText(e.text))||!unique(s.events.map(e=>e.text)))throw Error("順序・理由が不正: "+s.id);
  }
  return {stories:D.stories.length,questions:D.stories.length*4,choiceQuestions:D.stories.length*3,orderQuestions:D.stories.length,conversationPrompts:D.stories.length};
 }
 validateData();
 function rng(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function shuffle(xs,r){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function make(id,seed){
  const s=byId.get(id);if(!s||!int(seed,0,0xffffffff))throw Error("物語を えらんでね");
  const r=rng(seed),questions=s.questions.map((q,i)=>({id:"q"+i,type:"choice",kind:q.kind,prompt:q.prompt,options:shuffle(q.options,r),answer:[q.correct],evidence:[q.evidence]}));
  // Do not present the chronological answer order before the ordering task.
  let events=shuffle(s.events,r);if(events.every((e,i)=>e.id===s.events[i].id))events=[events[1],events[2],events[0]];
  questions.push({id:"order",type:"order",kind:"order",prompt:"おはなしの じゅんばんに、3つを えらぼう。",options:events.map(e=>({id:e.id,text:e.text})),answer:s.events.map(e=>e.id),evidence:[0,1,2]});
  return freeze({id:s.id,seed,title:s.title,sentences:s.sentences.slice(),items:s.items.slice(),questions,reflection:s.reflection});
 }
 function canonical(task){if(!task||typeof task!=="object")throw Error("問題が違います");const expected=make(task.id,task.seed);if(JSON.stringify(task)!==JSON.stringify(expected))throw Error("問題が変更されています");return expected;}
 function check(task,index,selected){
  const t=canonical(task);if(!int(index,0,3))throw Error("問題番号が違います");const q=t.questions[index];
  const valid=Array.isArray(selected)&&unique(selected)&&selected.every(id=>q.options.some(o=>o.id===id));
  const correct=valid&&selected.length===q.answer.length&&q.answer.every((id,i)=>id===selected[i]);
  // Evidence is returned only after the correct choice/order.
  return {correct,evidence:correct?q.evidence.map(i=>t.sentences[i]):[]};
 }
 return Object.freeze({catalogue:()=>D.stories.map(s=>({id:s.id,title:s.title,items:s.items})),getItem:id=>items.get(id)||null,make,check,validateData});
});
