"use strict";
(function(root,factory){
 const common=typeof module==="object"&&module.exports;
 const api=factory(common?require("./kotoba-reading-core.js"):root.KotobaReading,common?require("./kotoba-explain-core.js"):root.KotobaExplain);
 if(common)module.exports=api;else root.KotobaReadingWork=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(R,E){
 if(!R||!E)throw Error("読解教材を よみこめません");
 const sources=Object.freeze({reading:R,explain:E}),labels=Object.freeze(["ア","イ","ウ"]);
 const freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const catalogue=()=>Object.keys(sources).flatMap(kind=>sources[kind].catalogue().map(t=>({kind,id:t.id,title:t.title})));
 const seedFor=(kind,id)=>Array.from(kind+":"+id).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,2026);
 function make(kind,id,seed){
  if(!has(sources,kind)||!catalogue().some(t=>t.kind===kind&&t.id===id))throw Error("教材を えらんでね");
  const n=seed===undefined?seedFor(kind,id):seed;
  if(!Number.isInteger(n)||n<0||n>0xffffffff)throw Error("出題番号を たしかめてね");
  const t=sources[kind].make(id,n);
  const student=t.questions.map(q=>({id:q.id,kind:q.kind,prompt:q.prompt,options:q.options.map((o,j)=>({id:o.id,label:labels[j],text:o.text})),needsEvidence:kind==="reading"||q.kind==="detail"}));
  const answer=t.questions.map((q,i)=>{const j=q.options.findIndex(o=>o.id===q.answer);if(j<0)throw Error("正答が ありません");return {id:q.id,label:labels[j],text:q.options[j].text,evidence:q.evidence.map(k=>({number:k+1,text:t.sentences[k]})),explain:q.explain};});
  const writing=kind==="reading"?[{prompt:t.reflection,lines:3}]:t.writing.map(prompt=>({prompt,lines:1}));
  return freeze({kind,id,seed:n,title:t.title,paragraphs:t.paragraphs.map(p=>p.slice()),student,answer,writing,example:kind==="reading"?[]:t.example.slice()});
 }
 function validate(){
  const items=catalogue();
  if(items.length!==12||new Set(items.map(t=>t.kind+":"+t.id)).size!==12)throw Error("教材数が 違います");
  let questions=0,evidence=0,writing=0;
  for(const t of items){const w=make(t.kind,t.id);questions+=w.student.length;evidence+=w.student.filter(q=>q.needsEvidence).length;writing+=w.writing.length;}
  return {worksheets:items.length,questions,evidenceTasks:evidence,writingFields:writing,pagesPerWorksheet:2};
 }
 return Object.freeze({catalogue,make,validate,seedFor});
});
