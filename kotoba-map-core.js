"use strict";
(function(root,factory){const c=typeof module==="object"&&module.exports;const api=factory(c?require("./kotoba-map-data.js"):root.KotobaMapData,c?require("./kotoba-play-data.js"):root.KotobaPlayData);if(c)module.exports=api;else root.KotobaMap=api;})(typeof globalThis!=="undefined"?globalThis:this,function(D,P){
 if(!D||D.schemaVersion!==1||!P||P.schemaVersion!==1)throw Error("教材を よみこめません");
 const items=new Map(P.items.map(i=>[i.id,i])),byId=new Map(D.maps.map(m=>[m.id,m])),int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 const unique=a=>new Set(a).size===a.length,validId=s=>typeof s==="string"&&/^[a-z]+$/.test(s),txt=s=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=180;
 const freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 function validate(){
  if(D.maps.length!==8||byId.size!==8||items.size!==22)throw Error("教材の 数が 違います");
  const seen=new Set();let links=0,groups=0;
  for(const m of D.maps){if(!validId(m.id)||!txt(m.title)||!txt(m.question)||!int(m.groups.length,2,4)||!unique(m.groups.map(g=>g.id))||!unique(m.groups.map(g=>g.label))||(m.story!==null&&!validId(m.story)))throw Error("マップ: "+m.id);
   const ids=[];
   for(const g of m.groups){if(!validId(g.id)||!txt(g.label)||!int(g.words.length,1,3))throw Error("つながり: "+g.id);groups++;
    for(const w of g.words){if(!items.has(w.id)||!txt(w.why))throw Error("ことば: "+w.id);ids.push(w.id);seen.add(w.id);links++;}
   }
   if(!unique(ids))throw Error("マップ内の ことばが 重複: "+m.id);
  }
  if(seen.size!==items.size)throw Error("未収録の ことば");
  return {maps:D.maps.length,words:seen.size,groups,links};
 }
 validate();
 function get(id){const m=byId.get(id);if(!m)throw Error("マップを えらんでね");return m;}
 function word(mapId,itemId){const m=get(mapId);const group=m.groups.find(g=>g.words.some(w=>w.id===itemId));if(!group)throw Error("ことばを えらんでね");const item=items.get(itemId),w=group.words.find(w=>w.id===itemId);return freeze({id:item.id,name:item.name,kanji:item.kanji,image:item.image,morae:item.morae.slice(),label:group.label,why:w.why,otherMaps:D.maps.filter(x=>x.id!==mapId&&x.groups.some(g=>g.words.some(v=>v.id===itemId))).map(x=>({id:x.id,title:x.title}))});}
 function shuffle(xs,random){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function make(id,seed){const m=get(id);if(!int(seed,0,0xffffffff))throw Error("出題番号が 違います");let n=seed>>>0;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  const questions=m.groups.flatMap(g=>g.words.map(w=>({itemId:w.id,answer:g.id,options:shuffle(m.groups.map(x=>({id:x.id,label:x.label})),random)})));
  return freeze({id,seed,questions:shuffle(questions,random)});
 }
 function check(task,i,groupId){if(!task||typeof task!=="object")throw Error("問題が 違います");const expected=make(task.id,task.seed);if(JSON.stringify(task)!==JSON.stringify(expected)||!int(i,0,expected.questions.length-1))throw Error("問題が 変更されています");const q=expected.questions[i],correct=q.answer===groupId&&q.options.some(o=>o.id===groupId);return {correct,detail:correct?word(expected.id,q.itemId):null};}
 return Object.freeze({validate,catalogue:()=>D.maps.map(m=>({id:m.id,title:m.title,items:m.groups.flatMap(g=>g.words.map(w=>w.id))})),get,word,make,check});
});