"use strict";
(function(root,factory){
 const data=typeof module==="object"&&module.exports?require("./kotoba-play-data.js"):root.KotobaPlayData;
 const api=factory(data);if(typeof module==="object"&&module.exports)module.exports=api;else root.KotobaSort=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(D){
 if(!D||D.schemaVersion!==1)throw Error("教材がありません");
 const freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 const byId=new Map(D.items.map(i=>[i.id,i]));
 // Explicit reviewed pools exclude ambiguous animal/person and sky/rain examples.
 const boards=freeze([
  {id:"animals",label:"どうぶつ",tag:"animal",ids:["fish","bird","horse","cow","moon","mountain","tree","stamp","cake"]},
  {id:"body",label:"からだの ぶぶん",tag:"bodyPart",ids:["eye","mouth","moon","mountain","river","tree","stamp","cabbage"]},
  {id:"sky",label:"そらに みえる たいようや つきの なかま",shortLabel:"たいよう・つき",tag:"sky",ids:["sun","moon","horse","mouth","mountain","tree","stamp","train"]}
 ]);
 const stages=freeze(["category","beats","both"]);
 const get=id=>byId.get(id)||null;
 const isA=(board,id)=>get(id).tags.includes(board.tag);
 const isB=id=>get(id).morae.length===2;
 const bucket=(board,id)=>(isA(board,id)?2:0)+(isB(id)?1:0);
 function rng(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function shuffled(a,random){const xs=[...a];for(let i=xs.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]];}return xs;}
 function validateData(){
  for(const b of boards){if(b.ids.length<6||new Set(b.ids).size!==b.ids.length||b.ids.some(id=>!get(id))||[0,1,2,3].some(k=>!b.ids.some(id=>bucket(b,id)===k)))throw Error("分類の候補がそろっていません: "+b.id);}
  return {boards:boards.length,stages:stages.length};
 }
 validateData();
 function make(seed){
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error("出題条件が違います");
  const b=boards[seed%boards.length],random=rng(seed);
  const chosen=[0,1,2,3].map(k=>shuffled(b.ids.filter(id=>bucket(b,id)===k),random)[0]);
  chosen.push(...shuffled(b.ids.filter(id=>!chosen.includes(id)),random).slice(0,2));
  const ids=shuffled(chosen,random);
  const answers={category:ids.filter(id=>isA(b,id)),beats:ids.filter(isB),both:ids.filter(id=>isA(b,id)&&isB(id))};
  return freeze({seed,boardId:b.id,label:b.label,shortLabel:b.shortLabel||b.label,ids,answers});
 }
 const canonical=q=>{if(!q||typeof q!=="object")throw Error("問題が違います");const expected=make(q.seed);if(JSON.stringify(q)!==JSON.stringify(expected))throw Error("問題が変更されています");return expected;};
 function evaluate(q,stage,selection){
  const t=canonical(q);if(!stages.includes(stage))throw Error("条件が違います");
  const expected=t.answers[stage];
  const valid=Array.isArray(selection)&&new Set(selection).size===selection.length&&selection.every(id=>t.ids.includes(id));
  const correct=valid&&selection.length===expected.length&&expected.every(id=>selection.includes(id));
  return {correct,expected:[...expected]};
 }
 function evidence(q,id){
  const t=canonical(q),b=boards.find(b=>b.id===t.boardId);if(!t.ids.includes(id))throw Error("カードが違います");
  return {category:isA(b,id),beats:get(id).morae.slice(),two:isB(id)};
 }
 return Object.freeze({boards,stages,get,make,evaluate,evidence,validateData});
});
