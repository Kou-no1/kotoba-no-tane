"use strict";
(function(root,factory){const c=typeof module==="object"&&module.exports;const api=factory(c?require("./kotoba-learning-data.js"):root.KotobaLearningData);if(c)module.exports=api;else root.KotobaLearning=api;})(typeof globalThis!=="undefined"?globalThis:this,function(D){
 if(!D||D.schemaVersion!==1)throw Error("学習マップを 読みこめません");
 const areaIds=["listen","speak","vocabulary","kanji","read","write"],styles=["all","picture","text","paper"];
 const byArea=new Map(D.domains.map(d=>[d.id,d])),byItem=new Map(D.activities.map(a=>[a.id,a]));
 const unique=a=>new Set(a).size===a.length,txt=s=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=120;
 const route=/^\.\/(?:kotoba-play\.html\?mode=(?:listen|sounds|describe|story|group)|kotoba-(?:sound-chain|story|play-guide|sort|map|relations|homophones|reading|explain|story-work|reading-work|vocabulary-work|homophone-work)\.html|kanji-(?:study|library)\.html|kanji-contrast\.html#familyCourse|(?:index|test)\.html)$/;
 const image=/^\.\/data\/(?:origins\/(?:collection-(?:02|06)\/)?scenes\/[a-z]+\.webp|language\/story-scenes\/[a-z]+-e[0-2]\.webp)$/;
 function validate(){
  if(D.domains.length!==6||byArea.size!==6||D.domains.some((d,i)=>d.id!==areaIds[i])||D.activities.length!==23||byItem.size!==23||!unique(D.activities.map(a=>a.href)))throw Error("教材の 数が 違います");
  for(const a of D.activities){if(!/^[a-z]+$/.test(a.id)||![a.title,a.desc,a.sample].every(txt)||!route.test(a.href)||!Array.isArray(a.styles)||!a.styles.length||!unique(a.styles)||!a.styles.every(s=>styles.slice(1).includes(s))||(a.image!==null&&!image.test(a.image)))throw Error("教材: "+a.id);}
  const seen=new Set();let placements=0;
  for(const d of D.domains){if(![d.label,d.mark,d.description].every(txt)||!Array.isArray(d.items)||d.items.length<3||!unique(d.items)||!d.items.every(id=>byItem.has(id)))throw Error("領域: "+d.id);d.items.forEach(id=>seen.add(id));placements+=d.items.length;}
  if(seen.size!==byItem.size)throw Error("入口の ない 教材");
  return {domains:6,activities:23,placements,distinctPages:new Set(D.activities.map(a=>a.href.split(/[?#]/)[0])).size,formats:3};
 }
 validate();
 function select(area="all",style="all"){
  if(area!=="all"&&!byArea.has(area)||!styles.includes(style))throw Error("えらび方が 違います");
  const matches=a=>style==="all"||a.styles.includes(style);
  const counts=D.domains.map(d=>({id:d.id,count:d.items.filter(id=>matches(byItem.get(id))).length}));
  const domains=D.domains.filter(d=>area==="all"||d.id===area).map(d=>({...d,activities:d.items.map(id=>byItem.get(id)).filter(matches)}));
  const activities=[...new Map(domains.flatMap(d=>d.activities).map(a=>[a.id,a])).values()];
  return {area,style,counts,domains,activities};
 }
 function areasFor(id){if(!byItem.has(id))throw Error("教材が 違います");return D.domains.filter(d=>d.items.includes(id)).map(d=>({id:d.id,label:d.label}));}
 return Object.freeze({validate,select,areasFor,domains:()=>D.domains.slice(),activities:()=>D.activities.slice()});
});
