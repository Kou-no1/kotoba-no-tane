"use strict";
(function(root,factory){const c=typeof module==="object"&&module.exports;const v=factory(c?require("./kotoba-courses-data.js"):root.KotobaCoursesData,c?require("./kotoba-learning-core.js"):root.KotobaLearning);if(c)module.exports=v;else root.KotobaCourses=v;})(typeof globalThis!=="undefined"?globalThis:this,function(D,L){
 if(!D||D.schemaVersion!==1||!L)throw Error("コースを 読みこめません");
 const activities=new Map(L.activities().map(a=>[a.id,a])),byId=new Map(D.courses.map(c=>[c.id,c]));
 const text=s=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=180,unique=a=>new Set(a).size===a.length;
 const routeFiles=["kotoba-play.html","kotoba-sound-chain.html","kotoba-story.html","kotoba-map.html","kotoba-relations.html","kotoba-homophones.html","kanji-library.html","kotoba-reading.html","kotoba-explain.html","kotoba-reading-work.html"];
 function validate(){
  if(D.courses.length!==6||byId.size!==6||!unique(D.courses.map(c=>c.domain))||D.courses.some(c=>!L.domains().some(d=>d.id===c.domain)))throw Error("コース数");
  const seen=new Set(),pages=new Set();let steps=0;
  for(const c of D.courses){
   if(!/^[a-z]+$/.test(c.id)||![c.title,c.description,c.level,c.reflection].every(text)||c.steps.length!==3||!unique(c.steps.map(s=>s.activity)))throw Error("コース: "+c.id);
   for(const s of c.steps){const a=activities.get(s.activity);if(!a||![s.aim,s.how,s.check].every(text))throw Error("ステップ: "+c.id);const file=a.href.split(/[?#]/)[0].slice(2);if(!routeFiles.includes(file))throw Error("コースへの戻り先が未対応");steps++;seen.add(a.id);pages.add(file);}
  }
  return {courses:6,steps,activities:seen.size,returnPages:pages.size};
 }
 validate();
 function get(id){const c=byId.get(id);if(!c)throw Error("コースを えらんでね");return c;}
 function stepFor(id,n){const c=get(id);if(!Number.isInteger(n)||n<1||n>3)throw Error("ステップが 違います");const s=c.steps[n-1],a=activities.get(s.activity);return {...s,number:n,title:a.title,href:a.href,sample:a.sample,image:a.image};}
 function courseUrl(id,n=1){get(id);if(!Number.isInteger(n)||n<1||n>4)throw Error("ステップが 違います");return "./kotoba-courses.html?course="+encodeURIComponent(id)+"&step="+n;}
 function lessonUrl(id,n){const s=stepFor(id,n),parts=s.href.split("#"),url=parts[0];return url+(url.includes("?")?"&":"?")+"course="+encodeURIComponent(id)+"&step="+n+(parts.length>1?"#"+parts[1]:"");}
 function locationFor(search){const p=new URLSearchParams(search),id=p.get("course"),n=p.get("step");return byId.has(id)?{id,step:/^[1-4]$/.test(n||"")?Number(n):1}:null;}
 function returnFor(pathname,search){
  const p=new URLSearchParams(search),id=p.get("course"),n=p.get("step");if(!byId.has(id)||!/^[1-3]$/.test(n||"")||p.getAll("course").length!==1||p.getAll("step").length!==1)return null;
  const step=Number(n),s=stepFor(id,step),route=new URL(s.href,"https://local.invalid/");if(pathname.split("/").pop()!==route.pathname.split("/").pop())return null;
  for(const [key,value] of route.searchParams)if(p.getAll(key).length!==1||p.get(key)!==value)return null;
  return {url:courseUrl(id,step),title:get(id).title,step};
 }
 // Recommendations reflect the learner's chosen goal and format, not ability.
 const goals=Object.freeze([
  Object.freeze({id:"listen",label:"きいて わかりたい",hint:"音・しじ・ことば"}),
  Object.freeze({id:"speak",label:"じぶんで つたえたい",hint:"会話・お話"}),
  Object.freeze({id:"vocabulary",label:"ことばを ふやしたい",hint:"なかま・意味"}),
  Object.freeze({id:"kanji",label:"かん字を しりたい",hint:"読み・形・筆順"}),
  Object.freeze({id:"read",label:"文を よみたい",hint:"物語・根拠"}),
  Object.freeze({id:"write",label:"文を かきたい",hint:"説明・作文"})
 ]);
 const formats=Object.freeze(["all","picture","text","paper"]);
 function preferences(search){const p=new URLSearchParams(search),g=p.get("goal"),s=p.get("style");return {goal:p.getAll("goal").length===1&&goals.some(x=>x.id===g)?g:"",style:p.getAll("style").length===1&&formats.includes(s)?s:"all"};}
 function recommendation(goal,style="all"){
  if(!goals.some(g=>g.id===goal)||!formats.includes(style))return null;
  const c=D.courses.find(x=>x.domain===goal),matches=c.steps.map((s,i)=>({step:i+1,activity:activities.get(s.activity)})).filter(x=>style==="all"||x.activity.styles.includes(style));
  const available=L.select(goal,style).activities.length;
  const mapUrl="./kotoba-learning.html?area="+encodeURIComponent(goal)+(style==="all"?"":"&style="+encodeURIComponent(style));
  return {courseId:c.id,title:c.title,courseUrl:courseUrl(c.id),mapUrl,available,matches:matches.map(x=>({step:x.step,title:x.activity.title,href:courseUrl(c.id,x.step),formats:x.activity.styles.slice()}))};
 }
 return Object.freeze({validate,get,stepFor,courseUrl,lessonUrl,locationFor,returnFor,preferences,recommendation,goals:()=>goals.slice(),catalogue:()=>D.courses.slice()});
});