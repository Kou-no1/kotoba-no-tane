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
 function step(record,current,delta){
  return Math.max(0,Math.min(record.strokeCount,Math.trunc(Number(current)||0)+Math.trunc(Number(delta)||0)));
 }
 return {validate,list,catalogue,examples,step};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiStudyCore;
