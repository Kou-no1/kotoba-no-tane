"use strict";
const KanjiContrastCore=(()=>{
 function prepare(groups,words,gradeOf){
  const bank=new Map(words.map(w=>[w.w+"\u0001"+w.r,w])),seen=new Set(),surfaces=new Set();
  return groups.map(g=>{
   if(!/^[a-z0-9-]+$/.test(g.id)||seen.has(g.id)||typeof g.reading!=="string"||g.entries.length<2||g.entries.length>3)throw Error("invalid group "+g.id);
   seen.add(g.id);
   const grade=Math.max(...g.entries.map(e=>gradeOf(e[0])));
   if(grade!==g.grade||grade<1||grade>6)throw Error("grade "+g.id);
   const entries=g.entries.map(([word,cue,template,reason])=>{
    const key=word+"\u0001"+g.reading,w=bank.get(key);
    if(!w||!w.sentence||surfaces.has(key))throw Error("unregistered vocabulary "+key);
    surfaces.add(key);
    if(template.split("{}").length!==2||!template.endsWith("。")||g.entries.some(e=>template.includes(e[0]))||[cue,template,reason].some(t=>!t||gradeOf(t)>grade))throw Error("invalid context "+key);
    const example=w.sentence.template.replace("{}",word);
    if(gradeOf(example)>grade)throw Error("example grade "+key);
    return {id:w.id,word,cue,template,reason,example};
   });
   return {id:g.id,reading:g.reading,grade,entries};
  });
 }
 function shuffle(xs,rng=Math.random){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function questions(g,rng=Math.random){
  return shuffle(g.entries,rng).map(e=>({id:e.id,prompt:e.template.replace("{}","（　　　　）"),choices:shuffle(g.entries.map(v=>v.word),rng),answer:e.word,reason:e.reason,full:e.template.replace("{}",e.word)}));
 }
 function selectGroups(groups,ids,limit=4){
  const keys=[...new Set(Array.isArray(ids)?ids:[])];
  if(!keys.length)return {error:"学習する組を選んでください。"};
  if(keys.length>limit)return {error:"一度に選べるのは"+limit+"組までです。"};
  const map=new Map(groups.map(g=>[g.id,g])),selected=keys.map(k=>map.get(k));
  if(selected.some(g=>!g))return {error:"登録されていない組があります。"};
  return {groups:selected};
 }
 function mixedQuestions(groups,rng=Math.random){
  return shuffle(groups.flatMap(g=>questions(g,rng).map(q=>({...q,reading:g.reading,groupId:g.id}))),rng);
 }
 // Short exact-grade sessions; partition every group without silently dropping any.
 function courses(groups,grade){
  if(!Number.isInteger(grade)||grade<1||grade>6)return [];
  const list=groups.filter(g=>g.grade===grade),result=[];
  for(let i=0;i<list.length;i+=3){
   const selected=list.slice(i,i+3);
   result.push({id:"g"+grade+"-"+(result.length+1),grade,number:result.length+1,groups:selected,questions:selected.reduce((sum,g)=>sum+g.entries.length,0)});
  }
  return result;
 }
 function judge(q,choice){return q.choices.includes(choice)?{correct:choice===q.answer,answer:q.answer,reason:q.reason}:null;}
 return {prepare,questions,selectGroups,mixedQuestions,courses,judge};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiContrastCore;
