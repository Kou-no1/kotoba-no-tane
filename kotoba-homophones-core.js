"use strict";
(function(root,factory){const c=typeof module==="object"&&module.exports;const v=factory(c?require("./kotoba-homophones-data.js"):root.KotobaHomophonesData,c?require("./kanji-contrast-data.js"):(typeof KanjiContrastData!=="undefined"?KanjiContrastData:null));if(c)module.exports=v;else root.KotobaHomophones=v;})(typeof globalThis!=="undefined"?globalThis:this,function(D,K){
 if(!D||D.schemaVersion!==1||!Array.isArray(K))throw Error("教材を よみこめません");
 const freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,txt=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=240,unique=a=>new Set(a).size===a.length;
 const groups=freeze([...D.groups.map(g=>({kind:"daily",...g})),...K.map(g=>({kind:"school",id:g.id,reading:g.reading,guidance:g.guidance,grade:g.grade,prerequisite:g.prerequisite||"",entries:g.entries.map(e=>e.slice())}))]);
 const byId=new Map(groups.map(g=>[g.id,g])),validKind=k=>k==="daily"||k==="school";
 function validate(){
  if(groups.length!==32||byId.size!==32||groups.filter(g=>g.kind==="daily").length!==8||groups.filter(g=>g.kind==="school").length!==24||!unique(groups.map(g=>g.reading)))throw Error("教材数");
  let words=0,contexts=0;
  for(const g of groups){if(!/^[a-z-]+$/.test(g.id)||!validKind(g.kind)||!txt(g.reading)||!txt(g.guidance)||!int(g.entries.length,2,3)||!unique(g.entries.map(e=>e[0]))||!unique(g.entries.map(e=>e[1]))||(g.kind==="school"&&!int(g.grade,1,6)))throw Error("組: "+g.id);
   for(const e of g.entries){if(e.length!==6||!e.every(txt)||![e[2],e[4]].every(t=>t.split("{}").length===2&&t.endsWith("。")&&!g.entries.some(row=>t.includes(row[0])))||e[2]===e[4])throw Error("文: "+g.id);words++;contexts+=2;}
  }
  return {groups:groups.length,dailyGroups:8,schoolGroups:24,words,contexts,stages:contexts*2};
 }
 validate();
 function get(id){const g=byId.get(id);if(!g)throw Error("組を えらんでね");return g;}
 function catalogue(kind){if(!validKind(kind))throw Error("種類を えらんでね");return groups.filter(g=>g.kind===kind).map(g=>({id:g.id,reading:g.reading,grade:g.grade||null,words:g.entries.map(e=>e[0])}));}
 function randomFor(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>14),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function shuffle(xs,r){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function make(kind,id,variant,seed){
  if(!validKind(kind)||!int(variant,0,1)||!int(seed,0,0xffffffff)||(id!==null&&get(id).kind!==kind))throw Error("出題条件を たしかめてね");
  const r=randomFor(seed),selected=id?[get(id)]:shuffle(groups.filter(g=>g.kind===kind),r).slice(0,8);
  const questions=selected.flatMap(g=>{const indexes=id?g.entries.map((_,i)=>i):[Math.floor(r()*g.entries.length)];return indexes.map(i=>{
   const e=g.entries[i],v=2+variant*2,template=e[v],all=g.entries.map((row,j)=>({id:"w"+j,text:row[1]})),spell=g.entries.map((row,j)=>({id:"w"+j,text:row[0]}));
   return {groupId:g.id,reading:g.reading,entryIndex:i,variant,prompt:template.replace("{}","「"+g.reading+"」"),full:template.replace("{}",e[0]),meaningOptions:shuffle(all,r),spellingOptions:shuffle(spell,r),answer:"w"+i,reason:e[v+1],guidance:g.guidance};
  });});
  return freeze({kind,id,variant,seed,questions:shuffle(questions,r)});
 }
 function check(task,i,step,id){
  if(!task||typeof task!=="object")throw Error("問題が 違います");const t=make(task.kind,task.id,task.variant,task.seed);if(JSON.stringify(t)!==JSON.stringify(task)||!int(i,0,t.questions.length-1)||!["meaning","spelling"].includes(step))throw Error("問題が 変更されています");
  const q=t.questions[i],options=step==="meaning"?q.meaningOptions:q.spellingOptions,correct=q.answer===id&&options.some(o=>o.id===id);
  return {correct,detail:correct&&step==="spelling"?{full:q.full,reason:q.reason,guidance:q.guidance}:null};
 }
 return Object.freeze({validate,get,catalogue,make,check});
});
