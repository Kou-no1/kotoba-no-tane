"use strict";
const KanjiStudyCore=(()=>{
 const validPath=d=>typeof d==="string"&&/^[Mm]\s*[-+.\d]/.test(d)&&/^[MmLlHhVvCcSsQqTtAaZz0-9+\-.,eE\s]+$/.test(d)&&d.length<=3000;
 function validate(data){
  if(!data||data.schemaVersion!==1||data.expectedCount!==1026||!data.characters||data.source?.version!=="r20250816")throw Error("筆順データの形式が異なります。");
  const entries=Object.entries(data.characters);
  if(!entries.length||entries.length>1026||data.complete!== (entries.length===1026))throw Error("筆順データの件数が一致しません。");
  for(const [k,r] of entries){
   if(Array.from(k).length!==1||!Number.isInteger(r.grade)||r.grade<1||r.grade>6||!Array.isArray(r.strokes)||r.strokes.length<1||r.strokes.length>40||r.strokeCount!==r.strokes.length||r.strokes.some(s=>!validPath(s.d))||!Array.isArray(r.radicals))throw Error("筆順データに不整合があります："+k);
  }
  return data;
 }
 function list(data,grade=0,query=""){
  const wanted=new Set(Array.from(String(query).trim()));
  return Object.entries(data.characters).filter(([k,r])=>(!grade||r.grade===grade)&&(!wanted.size||wanted.has(k))).map(([k])=>k);
 }
 function step(record,current,delta){
  return Math.max(0,Math.min(record.strokeCount,Math.trunc(Number(current)||0)+Math.trunc(Number(delta)||0)));
 }
 return {validate,list,step};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiStudyCore;
