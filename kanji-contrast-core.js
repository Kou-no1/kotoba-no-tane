"use strict";
const KanjiContrastCore=(()=>{
 function prepare(groups,words,gradeOf){
  const bank=new Map(words.map(w=>[w.w+"\u0001"+w.r,w])),seen=new Set(),surfaces=new Set();
  return groups.map(g=>{
   if(!/^[a-z0-9-]+$/.test(g.id)||seen.has(g.id)||typeof g.reading!=="string"||g.entries.length<2||g.entries.length>3)throw Error("invalid group "+g.id);
   seen.add(g.id);
   const grade=Math.max(...g.entries.map(e=>gradeOf(e[0])));
   if(grade!==g.grade||grade<1||grade>6)throw Error("grade "+g.id);
   const entries=g.entries.map(([word,cue,template,reason,alternateTemplate,alternateReason])=>{
    const key=word+"\u0001"+g.reading,w=bank.get(key);
    if(!w||!w.sentence||surfaces.has(key))throw Error("unregistered vocabulary "+key);
    surfaces.add(key);
    if(template.split("{}").length!==2||!template.endsWith("。")||g.entries.some(e=>template.includes(e[0]))||[cue,template,reason].some(t=>!t||gradeOf(t)>grade))throw Error("invalid context "+key);
    const example=w.sentence.template.replace("{}",word);
    if(gradeOf(example)>grade)throw Error("example grade "+key);
    if(typeof alternateTemplate!=="string"||alternateTemplate===template||alternateTemplate.split("{}").length!==2||!alternateTemplate.endsWith("。")||g.entries.some(e=>alternateTemplate.includes(e[0]))||[alternateTemplate,alternateReason].some(t=>!t||gradeOf(t)>grade))throw Error("invalid alternate context "+key);
    return {id:w.id,word,cue,template,reason,example,alternateTemplate,alternateReason};
   });
   if(typeof g.guidance!=="string"||!g.guidance.trim()||g.guidance.length>240||g.prerequisite!==undefined&&(typeof g.prerequisite!=="string"||!g.prerequisite.trim()||g.prerequisite.length>100))throw Error("invalid teaching guidance "+g.id);
   return {id:g.id,reading:g.reading,grade,entries,guidance:g.guidance,prerequisite:g.prerequisite||""};
  });
 }
 function shuffle(xs,rng=Math.random){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function question(g,e,variant,rng){
  const alternate=variant==="alternate",template=alternate?e.alternateTemplate:e.template;
  return {id:e.id,groupId:g.id,reading:g.reading,variant:alternate?"alternate":"initial",prompt:template.replace("{}","（　　　　）"),choices:shuffle(g.entries.map(v=>v.word),rng),answer:e.word,reason:alternate?e.alternateReason:e.reason,full:template.replace("{}",e.word)};
 }
 function questions(g,rng=Math.random,variant="initial"){
  return shuffle(g.entries,rng).map(e=>question(g,e,variant,rng));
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
  return shuffle(groups.flatMap(g=>questions(g,rng)),rng);
 }
 // A round's score contains only valid first answers to the current question set.
 function roundSummary(qs,attempts){
  const answers=new Map(),byId=new Map(qs.map(q=>[q.id,q]));
  for(const a of attempts){const q=byId.get(a.id);if(q&&!answers.has(a.id)&&q.choices.includes(a.choice))answers.set(a.id,a.choice);}
  const missed=[],correct=qs.filter(q=>{
   if(!answers.has(q.id))return false;
   const choice=answers.get(q.id);if(choice===q.answer)return true;
   missed.push({...q,chosen:choice});return false;
  }).length;
  return {total:qs.length,answered:answers.size,correct,missed,complete:qs.length>0&&answers.size===qs.length};
 }
 // Review only missed items, changing to the other authored context, without widening scope.
 function reviewQuestions(groups,qs,attempts,rng=Math.random){
  const result=roundSummary(qs,attempts);if(!result.complete)return [];
  const selected=[];
  for(const q of result.missed){
   const g=groups.find(g=>g.id===q.groupId),e=g?.entries.find(e=>e.id===q.id&&e.word===q.answer);
   if(!g||!e)return [];
   selected.push(question(g,e,q.variant==="alternate"?"initial":"alternate",rng));
  }
  return shuffle(selected,rng);
 }
 // Derive a deterministic paper packet from the completed round, not from a stored profile.
 function reviewPacket(groups,qs,attempts){
  const summary=roundSummary(qs,attempts);
  if(!summary.complete)return {error:"練習を最後まで終えてください。"};
  if(!summary.missed.length)return {error:"今回の復習対象はありません。"};
  if(summary.missed.length>12)return {error:"一度に印刷できるのは12問までです。"};
  const selected=reviewQuestions(groups,qs,attempts,()=>.35);
  if(selected.length!==summary.missed.length)return {error:"復習対象の教材を確認できませんでした。"};
  const lookup=new Map(selected.map(q=>[q.id,q]));
  // Preserve the completed round's missed-item order; answer pages use exactly the same snapshot.
  const questions=summary.missed.map((q,i)=>({...lookup.get(q.id),number:i+1,grade:groups.find(g=>g.id===q.groupId).grade}));
  if(questions.some(q=>!q.id||!q.prompt||q.choices.some(w=>q.prompt.includes(w))))return {error:"復習文の内容を確認できませんでした。"};
  const pages=[];
  for(let i=0;i<questions.length;i+=3)pages.push(questions.slice(i,i+3));
  let hash=2166136261;
  for(const ch of questions.map(q=>q.id+"|"+q.variant+"|"+q.prompt).join("\u0002")){hash^=ch.codePointAt(0);hash=Math.imul(hash,16777619);}
  const worksheetId="B48-REVIEW-"+(hash>>>0).toString(16).padStart(8,"0").toUpperCase();
  return {worksheetId,questions,pages};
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
 return {prepare,questions,selectGroups,mixedQuestions,roundSummary,reviewQuestions,reviewPacket,courses,judge};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiContrastCore;
