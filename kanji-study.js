"use strict";
(async()=>{
 const $=id=>document.getElementById(id),C=KanjiStudyCore,ns="http://www.w3.org/2000/svg";
 let data,grade=0,selected="",position=0,timer=null;
 const stop=()=>{if(timer!==null){clearInterval(timer);timer=null;}$("play").textContent="自動再生";};
 const path=(d,stroke,width)=>{const p=document.createElementNS(ns,"path");p.setAttribute("d",d);p.setAttribute("stroke",stroke);p.setAttribute("stroke-width",String(width));p.setAttribute("fill","none");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");return p;};
 function render(){
  if(!selected)return;
  const r=data.characters[selected],svg=$("diagram");
  svg.replaceChildren();
  for(const s of r.strokes)svg.append(path(s.d,"#d2dae0",3));
  r.strokes.slice(0,position).forEach((s,i)=>svg.append(path(s.d,i===position-1?"#b64b23":"#23364c",i===position-1?4:3.5)));
  svg.setAttribute("aria-label",selected+"の筆順："+position+"画目まで表示");
  $("stepText").textContent=position===0?"まだ書いていません（0 / "+r.strokeCount+"画）":position+" / "+r.strokeCount+"画"+(position===r.strokeCount?"　完成！":"");
  $("prev").disabled=position===0;$("next").disabled=position===r.strokeCount;$("reset").disabled=position===0;
  $("all").disabled=position===r.strokeCount;
 }
 function choose(k){
  stop();selected=k;position=0;const r=data.characters[k];
  $("study").hidden=false;$("selectedKanji").textContent=k;$("gradeLabel").textContent="小学"+r.grade+"年の配当漢字";$("strokeCount").textContent=r.strokeCount+"画";
  const radicals=[...new Set(r.radicals.filter(x=>x.kind==="general"||x.kind.includes("tradit")).map(x=>x.original&&x.original!==x.element?x.element+"（"+x.original+"）":x.element))];
  $("radical").textContent=radicals.length?"部首（参考）："+radicals.join("・"):"部首情報：未登録";
  $("sourceLink").href="https://github.com/KanjiVG/kanjivg/blob/r20250816/kanji/"+k.codePointAt(0).toString(16).padStart(5,"0")+".svg";
  for(const b of $("kanjiList").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.kanji===k));
  render();
 }
 function choices(){
  stop();const keys=C.list(data,grade,$("query").value);
  $("kanjiList").replaceChildren(...keys.map(k=>{const b=document.createElement("button");b.type="button";b.textContent=k;b.dataset.kanji=k;b.setAttribute("aria-pressed",String(k===selected));b.addEventListener("click",()=>choose(k));return b;}));
  $("empty").hidden=keys.length!==0;
  if(!keys.length){selected="";$("study").hidden=true;return;}
  choose(keys.includes(selected)?selected:keys[0]);
 }
 try{
  const res=await fetch("./data/kanjivg/strokes.json",{cache:"no-cache"});if(!res.ok)throw Error("取得できません");
  data=C.validate(await res.json());
  const count=Object.keys(data.characters).length;
  $("dataStatus").textContent=count+" / 1,026字を収録"+(data.complete?"":"（開発版・一部の漢字）");
  for(let g=0;g<=6;g++){
   const b=document.createElement("button");b.type="button";b.textContent=g?g+"年":"すべて";b.dataset.grade=String(g);b.setAttribute("aria-pressed",String(g===0));
   b.addEventListener("click",()=>{grade=g;for(const x of $("grades").querySelectorAll("button"))x.setAttribute("aria-pressed",String(x===b));choices();});$("grades").append(b);
  }
  $("query").addEventListener("input",choices);
  const change=delta=>{if(!selected)return;stop();position=C.step(data.characters[selected],position,delta);render();};
  $("prev").addEventListener("click",()=>change(-1));$("next").addEventListener("click",()=>change(1));$("reset").addEventListener("click",()=>change(-100));$("all").addEventListener("click",()=>change(100));
  $("play").addEventListener("click",()=>{if(!selected)return;if(timer!==null){stop();return;}if(position===data.characters[selected].strokeCount)position=0;render();$("play").textContent="停止";timer=setInterval(()=>{position=C.step(data.characters[selected],position,1);render();if(position===data.characters[selected].strokeCount)stop();},650);});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});choices();
 }catch(e){stop();$("dataStatus").textContent="筆順データを読み込めませんでした。ページを再読み込みしてください。";}
})();
