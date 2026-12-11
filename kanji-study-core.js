"use strict";
const KanjiStudyCore=(()=>{
 const validPath=d=>typeof d==="string"&&/^[Mm]\s*[-+.\d]/.test(d)&&/^[MmLlHhVvCcSsQqTtAaZz0-9+\-.,eE\s]+$/.test(d)&&d.length<=3000;
 function validate(data,curriculum=null){
  if(!data||data.schemaVersion!==1||data.expectedCount!==1026||!data.characters||data.source?.version!=="r20250816")throw Error("筆順データの形式が異なります。");
  const entries=Object.entries(data.characters);
  if(!entries.length||entries.length>1026||data.complete!== (entries.length===1026))throw Error("筆順データの件数が一致しません。");
  for(const [k,r] of entries){
   if(curriculum&&curriculum.get(k)!==r.grade)throw Error("配当学年が一致しません："+k);
   if(Array.from(k).length!==1||!Number.isInteger(r.grade)||r.grade<1||r.grade>6||!Array.isArray(r.strokes)||r.strokes.length<1||r.strokes.length>40||r.strokeCount!==r.strokes.length||r.strokes.some(s=>!validPath(s.d))||!Array.isArray(r.radicals))throw Error("筆順データに不整合があります："+k);
  }
  return data;
 }
 function list(data,grade=0,query=""){
  const wanted=new Set(Array.from(String(query).trim()));
  return Object.entries(data.characters).filter(([k,r])=>(!grade||r.grade===grade)&&(!wanted.size||wanted.has(k))).map(([k])=>k);
 }
 // Read-only catalogue and examples from the existing word bank.
 function catalogue(curriculum,grade=0,query=""){
  const wanted=new Set(Array.from(String(query).trim()).filter(k=>curriculum.has(k)));
  if(String(query).trim()&&!wanted.size)return [];
  return [...curriculum].filter(([k,g])=>(!grade||g===grade)&&(!wanted.size||wanted.has(k))).map(([k])=>k);
 }
 function examples(words,kanji,maxGrade,gradeOf){
  return words.filter(w=>typeof w.w==="string"&&w.w.includes(kanji)&&gradeOf(w.w)<=maxGrade)
   .map(w=>({id:w.id,word:w.w,reading:w.r,meaning:w.m,subject:w.subject,example:w.sentence&&gradeOf(w.sentence.template.replace("{}",""))<=maxGrade?w.sentence.template.replace("{}",w.w):""}));
 }
 // Use the source's general or traditional classification, not arbitrary visible components.
 function radicalKeys(record){
  return [...new Set((record?.radicals??[]).filter(r=>r.kind==="general"||r.kind==="tradit").map(r=>r.original||r.element).filter(Boolean))];
 }
 function radicalGroups(data,curriculum,grade=0){
  const groups=new Map();
  for(const [k,g] of curriculum){
   if(grade&&g!==grade)continue;
   for(const key of radicalKeys(data?.characters[k])){
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(k);
   }
  }
  return [...groups].map(([radical,kanji])=>({radical,kanji})).sort((a,b)=>b.kanji.length-a.kanji.length||a.radical.localeCompare(b.radical,"ja"));
 }
 // Original observation prompts, not claims about etymology or interchangeable meanings.
 const comparisons=[
  {kanji:["土","士"],hint:"上下の横画の長さを比べよう。土は下、士は上が長い。"},
  {kanji:["未","末"],hint:"上の二本の横画の長さを比べよう。未は二本目、末は一本目が長い。"},
  {kanji:["日","目"],hint:"四角の内側の横画を数えよう。"},
  {kanji:["人","入"],hint:"二本の画がどこから始まり、どのように交わるか見よう。"},
  {kanji:["木","本"],hint:"本には木の下の方に短い横画がある。"},
  {kanji:["大","犬","太"],hint:"点があるか、ある場合はどこにあるか比べよう。"},
  {kanji:["白","百"],hint:"百のいちばん上の横画に注目しよう。"},
  {kanji:["王","玉"],hint:"玉の右下の点に注目しよう。"},
  {kanji:["千","干"],hint:"最初の画の向きと長さを比べよう。"},
  {kanji:["晴","清","情"],hint:"右側に青がある。左側の部品を見分けよう。"},
  {kanji:["海","毎"],hint:"海の左側にある三つの画と、右側の形を比べよう。"},
  {kanji:["問","間","聞"],hint:"門の内側にある部品を比べよう。"}
 ];
 function comparisonFor(k,curriculum){return comparisons.filter(x=>x.kanji.includes(k)).map(x=>({hint:x.hint,kanji:x.kanji.filter(v=>curriculum.has(v))})).filter(x=>x.kanji.length>=2);}
 // Validate the complete request before generating any pages. Never silently skip a character.
 function practicePlan(data,curriculum,requested,limit=6){
  const keys=[...new Set(Array.isArray(requested)?requested:[])];
  if(!keys.length)return {error:"練習する漢字を選んでください。"};
  if(keys.length>limit)return {error:"一度に選べる漢字は"+limit+"字までです。"};
  if(keys.some(k=>!curriculum.has(k)))return {error:"教育漢字の範囲を確認してください。"};
  const missing=keys.filter(k=>!data?.characters[k]);
  if(missing.length)return {error:"筆順データ未読込："+missing.join("、"),missing};
  return {keys};
 }
 // A staged packet uses the same canonical questions as the test generator.
 // Distinct surface forms for all slots, without widening a selected character's grade.
 function stagedPlan(data,curriculum,requested,words,E,gradeOf){
  const plan=practicePlan(data,curriculum,requested);
  if(plan.error)return plan;
  const slots=plan.keys.flatMap(k=>["sentence","read"].map(type=>({k,type})));
  const pools=slots.map(({k,type})=>{
   const g=curriculum.get(k),cfg={grades:[g],scope:"known",knownOnly:true,format:type,kanjiMode:"manual",kanji:[k],count:1,subject:"all",length:"any"};
   const familiar=new Set(examples(words,k,g,gradeOf).slice(0,3).map(w=>w.word));
   return E.candidates(cfg,words,[k]).filter(q=>q.type===type&&q.covered.includes(k)&&Array.from(q.prompt).length<=40&&
    (type==="sentence"?q.answer===k&&!q.prompt.includes(k):!q.context?.includes(q.answer)&&Array.from(q.answer).length<=14))
    .sort((a,b)=>Number(type==="sentence"?familiar.has(a.word.w):!familiar.has(a.word.w))-Number(type==="sentence"?familiar.has(b.word.w):!familiar.has(b.word.w))||a.prompt.length-b.prompt.length);
  });
  const owners=new Map(),chosen=Array(slots.length).fill(null);
  function assign(i,seen){
   for(const q of pools[i]){
    const key=q.word.w;if(seen.has(key))continue;seen.add(key);
    const previous=owners.get(key);
    if(previous===undefined||assign(previous,seen)){owners.set(key,i);chosen[i]=q;return true;}
   }
   return false;
  }
  for(const i of slots.map((_,i)=>i).sort((a,b)=>pools[a].length-pools[b].length))assign(i,new Set());
  const missing=slots.filter((_,i)=>!chosen[i]);
  if(missing.length)return {error:"学年内の別の熟語・例文が不足しています："+missing.map(x=>x.k+"（"+(x.type==="read"?"読み":"文章") +"）").join("、"),missing};
  return {keys:plan.keys,read:chosen.filter(q=>q.type==="read"),sentence:chosen.filter(q=>q.type==="sentence")};
 }
 function step(record,current,delta){
  return Math.max(0,Math.min(record.strokeCount,Math.trunc(Number(current)||0)+Math.trunc(Number(delta)||0)));
 }
 return {validate,list,catalogue,examples,radicalKeys,radicalGroups,comparisonFor,practicePlan,stagedPlan,step};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiStudyCore;
