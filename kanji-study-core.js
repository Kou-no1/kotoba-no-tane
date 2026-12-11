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
 // Search whole vocabulary entries, never infer a single character's reading.
 function normalizeReading(value){return String(value??'').normalize('NFKC').trim().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));}
 function wordLookup(words,query,curriculum){
  const q=normalizeReading(query).slice(0,80);if(!q)return {matches:[],keys:new Set()};
  const matches=words.filter(w=>normalizeReading(w.w).includes(q)||normalizeReading(w.r).includes(q));
  const keys=new Set(matches.flatMap(w=>Array.from(w.w).filter(k=>curriculum.has(k))));
  return {matches,keys};
 }
 // The Joyo table is an independent source; it does not assign school stages.
 const joyoUrl="https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/index.html";
 function validateReadings(data,curriculum){
  const s=data?.source,records=data?.characters;
  if(data?.schemaVersion!==1||data.expectedCount!==1026||s?.url!==joyoUrl||s.edition!=="2010-11-30"||s.stage!=="not-assigned"||s.sourceCount!==2136||!(/^[a-f0-9]{64}$/.test(s.sha256))||!records||typeof records!=="object"||Array.isArray(records)||Object.keys(records).length!==1026||curriculum.size!==1026)throw Error("音訓データの形式が異なります。");
  for(const [k,g] of curriculum){
   const r=records[k];if(!r||r.grade!==g||!Array.isArray(r.on)||!Array.isArray(r.kun)||r.on.length+r.kun.length<1||new Set([...r.on,...r.kun]).size!==r.on.length+r.kun.length||r.on.some(v=>typeof v!=="string"||!/^[ァ-ヺー]+$/.test(v))||r.kun.some(v=>typeof v!=="string"||!/^[ぁ-ゖー]+$/.test(v)))throw Error("音訓データに不整合があります："+k);
  }
  return data;
 }
 function readingLookup(data,query,kind="both"){
  const q=normalizeReading(query);
  if(!q||!data||!/^[ぁ-ゖー]+$/.test(q))return new Set();
  return new Set(Object.entries(data.characters).filter(([,r])=>
   [...(kind!=="kun"?r.on:[]),...(kind!=="on"?r.kun:[])].some(v=>normalizeReading(v)===q)).map(([k])=>k));
 }
 // Prepare an ordered worksheet queue without modifying existing learning records.
 function addBatch(input,items,curriculum,strokes,limit=12){
  const raw=Array.from(String(input??""));
  if(raw.length>120)return {ok:false,items:[...items],reason:"入力は120文字までです。"};
  const chars=raw.filter(k=>!/[\s、，,・;；]/u.test(k));
  if(!chars.length)return {ok:false,items:[...items],reason:"漢字を入力してください。"};
  const invalid=[...new Set(chars.filter(k=>!curriculum.has(k)))];
  if(invalid.length)return {ok:false,items:[...items],reason:"教育漢字以外の文字："+invalid.join(" ")};
  const missing=[...new Set(chars.filter(k=>!strokes?.characters[k]))];
  if(missing.length)return {ok:false,items:[...items],reason:"筆順が未読込の漢字："+missing.join(" ")};
  const next=[...new Set([...items,...chars])];
  if(next.length>limit)return {ok:false,items:[...items],reason:"一度に選べる漢字は"+limit+"字までです。"};
  return {ok:true,items:next,added:next.length-items.length};
 }
 function moveBatch(items,index,delta){
  const next=[...items],to=index+delta;
  if(!Number.isInteger(index)||![-1,1].includes(delta)||index<0||index>=next.length||to<0||to>=next.length)return next;
  [next[index],next[to]]=[next[to],next[index]];return next;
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
 function step(record,current,delta){
  return Math.max(0,Math.min(record.strokeCount,Math.trunc(Number(current)||0)+Math.trunc(Number(delta)||0)));
 }
 return {validate,list,catalogue,examples,wordLookup,validateReadings,readingLookup,addBatch,moveBatch,radicalKeys,radicalGroups,comparisonFor,step};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiStudyCore;
