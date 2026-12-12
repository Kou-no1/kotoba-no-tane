"use strict";
(function(root,factory){const c=typeof module==="object"&&module.exports;const v=factory(c?require("./kotoba-map-core.js"):root.KotobaMap,c?require("./kotoba-relations-core.js"):root.KotobaRelations);if(c)module.exports=v;else root.KotobaVocabularyWork=v;})(typeof globalThis!=="undefined"?globalThis:this,function(M,R){
 if(!M||!R)throw Error("教材を 読みこめません");
 const labels=["ア","イ","ウ","エ"],freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 const packs=freeze(["opposite","near"].flatMap(kind=>{const a=R.catalogue(kind);return Array.from({length:a.length/4},(_,i)=>({id:kind+"-"+(i+1),kind,title:(kind==="opposite"?"はんたいの 意味":"にた 意味・言いかえ")+" "+(i+1),pairs:a.slice(i*4,i*4+4).map(p=>p.id)}));}));
 const catalogue=()=>[...M.catalogue().map(m=>({kind:"map",id:m.id,title:m.title+"の つながり"})),...packs.map(p=>({kind:p.kind,id:p.id,title:p.title}))];
 const seedFor=(kind,id)=>Array.from(kind+":"+id).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,2026);
 function make(kind,id,seed){
  const item=catalogue().find(x=>x.kind===kind&&x.id===id);if(!item)throw Error("教材を えらんでね");
  const n=seed===undefined?seedFor(kind,id):seed;if(!Number.isInteger(n)||n<0||n>0xffffffff)throw Error("出題番号を たしかめてね");
  if(kind==="map"){
   const m=M.get(id),task=M.make(id,n),legend=m.groups.map((g,i)=>({id:g.id,label:labels[i],text:g.label}));
   const questions=task.questions.map(q=>{const w=M.word(id,q.itemId);return {id:q.itemId,name:w.name,image:w.image};});
   const answers=task.questions.map(q=>{const w=M.word(id,q.itemId),g=legend.find(g=>g.id===q.answer);return {id:q.itemId,label:g.label,text:g.text,why:w.why};});
   return freeze({...item,seed:n,legend,questions,answers,prompt:m.question,reflection:"ほかに この テーマと つながる ことばを 一つ かいて、りゆうを はなそう。"});
  }
  const p=packs.find(p=>p.id===id&&p.kind===kind),questions=[],answers=[];
  for(const [i,pairId] of p.pairs.entries()){
   const t=R.make(kind,pairId,(n+Math.imul(i+1,2654435761))>>>0),pair=R.get(pairId);
   for(const [j,q] of t.questions.entries()){
    const key=pairId+"-"+q.questionIndex,opts=q.options.map((o,k)=>({id:o.id,label:labels[k],text:o.word,reading:o.reading})),a=opts.find(o=>o.id===q.answer),r=R.check(t,j,q.answer);
    questions.push({id:key,pairId,theme:pair.theme,prompt:q.prompt,options:opts});answers.push({id:key,label:a.label,text:a.text,why:r.detail.explain});
   }
  }
  return freeze({...item,seed:n,questions,answers,prompt:kind==="near"?"意味や 使い方を くらべて、問いに 合う 言葉を えらぼう。":"文の 中で くらべて、空欄に 合う 言葉を えらぼう。",reflection:"好きな 言葉を 一つ えらび、じぶんの れい文を かこう。"});
 }
 function validate(){
  const items=catalogue();if(items.length!==13||new Set(items.map(x=>x.id)).size!==13||packs.length!==5||new Set(packs.flatMap(p=>p.pairs)).size!==20)throw Error("教材数");
  let mapQuestions=0,relationQuestions=0;for(const t of items){const w=make(t.kind,t.id);if(t.kind==="map")mapQuestions+=w.questions.length;else relationQuestions+=w.questions.length;}
  if(mapQuestions!==30||relationQuestions!==40)throw Error("問題数");
  return {worksheets:13,mapWorksheets:8,relationWorksheets:5,mapQuestions,relationQuestions,pagesPerWorksheet:2};
 }
 return Object.freeze({catalogue,make,validate,seedFor});
});