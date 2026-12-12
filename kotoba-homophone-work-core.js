"use strict";
(function(root,factory){const common=typeof module==="object"&&module.exports;const v=factory(common?require("./kotoba-homophones-core.js"):root.KotobaHomophones);if(common)module.exports=v;else root.KotobaHomophoneWork=v;})(typeof globalThis!=="undefined"?globalThis:this,function(H){
 if(!H)throw Error("教材を 読みこめません");
 const marks=["ア","イ","ウ"],spellMarks=["①","②","③"];
 const freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 const catalogue=()=>["daily","school"].flatMap(kind=>H.catalogue(kind).map(g=>({kind,id:g.id,reading:g.reading,grade:g.grade})));
 const seedFor=(kind,id,variant)=>Array.from(kind+":"+id+":"+variant).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,2026);
 function make(kind,id,variant=0,seed){
  const entry=catalogue().find(x=>x.kind===kind&&x.id===id);if(!entry||![0,1].includes(variant))throw Error("教材を えらんでね");
  const n=seed===undefined?seedFor(kind,id,variant):seed;if(!Number.isInteger(n)||n<0||n>0xffffffff)throw Error("出題番号を たしかめてね");
  const task=H.make(kind,id,variant,n),g=H.get(id),student=[],answer=[];
  for(const [i,q] of task.questions.entries()){
   const meaningOptions=q.meaningOptions.map((o,j)=>({id:o.id,label:marks[j],text:o.text})),spellingOptions=q.spellingOptions.map((o,j)=>({id:o.id,label:spellMarks[j],text:o.text}));
   const m=meaningOptions.find(o=>o.id===q.answer),s=spellingOptions.find(o=>o.id===q.answer);
   const result=H.check(task,i,"spelling",q.answer);if(!H.check(task,i,"meaning",q.answer).correct||!result.correct)throw Error("正答を 確認できません");
   student.push({id:"q"+q.entryIndex,prompt:q.prompt,meaningOptions,spellingOptions});
   answer.push({id:"q"+q.entryIndex,meaningLabel:m.label,meaning:m.text,spellingLabel:s.label,spelling:s.text,full:result.detail.full,reason:result.detail.reason});
  }
  return freeze({...entry,variant,seed:n,title:g.reading+" の 使い分け",student,answer,guidance:g.guidance,prerequisite:g.prerequisite||""});
 }
 function validate(){
  const cat=catalogue();if(cat.length!==32||new Set(cat.map(c=>c.id)).size!==32)throw Error("教材数");
  let contexts=0;for(const g of cat)for(const variant of [0,1])contexts+=make(g.kind,g.id,variant).student.length;
  if(contexts!==138)throw Error("例文数");
  return {groups:32,dailyGroups:8,schoolGroups:24,worksheets:64,contexts,answerStages:contexts*2,pagesPerWorksheet:2};
 }
 return Object.freeze({catalogue,make,validate,seedFor});
});
