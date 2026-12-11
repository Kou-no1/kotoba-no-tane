"use strict";
// Handwriting observation only: no grading, storage, network, or inferred stroke matching.
const KanjiWriting=(()=>{
 const SIZE=109,MAX_LINES=80,MAX_POINTS=512;
 const modes=["model","trace","free"];
 const clamp=n=>Math.max(0,Math.min(SIZE,Math.round(n*100)/100));
 function point(x,y){return Number.isFinite(x)&&Number.isFinite(y)?[clamp(x),clamp(y)]:null;}
 function linePath(points){
  if(!points.length)return "";
  const [x,y]=points[0];
  return "M"+x+","+y+(points.length===1?"L"+x+","+(y===SIZE?y-.01:y+.01):points.slice(1).map(p=>"L"+p.join(",")).join(""));
 }
 function mount(){
  const $=id=>document.getElementById(id),panel=$("writingPanel"),svg=$("writingSurface"),ns="http://www.w3.org/2000/svg";
  let k="",record=null,mode="model",drafts={trace:[],free:[]},overlay=false,active=null;
  const lines=()=>mode==="model"?[]:drafts[mode];
  function makePath(d,cls){const p=document.createElementNS(ns,"path");p.setAttribute("d",d);p.setAttribute("class",cls);p.setAttribute("fill","none");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");return p;}
  function cancel(){
   if(!active)return;
   const a=active;active=null;a.el.remove();
   if(svg.hasPointerCapture?.(a.id))svg.releasePointerCapture(a.id);
  }
  function controls(){
   const count=lines().length,editable=mode!=="model";
   $("writingUndo").disabled=!editable||!count;
   $("writingClear").disabled=!editable||!count;
   $("writingOverlay").hidden=mode!=="free";
   $("writingOverlay").setAttribute("aria-pressed",String(overlay));
   $("writingOverlay").textContent=overlay?"見本をかくす":"見本と重ねる";
   $("writingCount").textContent=editable?"書いた線："+count+"本（見本："+record.strokeCount+"画）"+(count>=MAX_LINES?"　上限です。線を消して続けよう。":""):"見本："+record.strokeCount+"画";
   $("writingHint").textContent=mode==="model"?"中心線と、線の長さ・向き・交わりを見よう。上の筆順図で書く順番も確認できます。":mode==="trace"?"うすい見本を、上の筆順図で確かめた順に指やペンでなぞろう。":"見本なしで書いてみよう。書いたあと、見本と重ねて位置や形を確かめよう。";
   for(const [id,m] of [["writingModel","model"],["writingTrace","trace"],["writingFree","free"]])$(id).setAttribute("aria-pressed",String(mode===m));
   svg.dataset.mode=mode;svg.setAttribute("aria-label",k+"の"+(mode==="model"?"手本":mode==="trace"?"なぞり書き欄":"自力書字欄"));
  }
  function render(){
   cancel();panel.hidden=!record;
   if(!record){svg.replaceChildren();return;}
   $("writingKanji").textContent=k+"を 書いてみよう";
   const guides=document.createElementNS(ns,"g"),ink=document.createElementNS(ns,"g");guides.id="writingGuides";ink.id="writingInk";
   if(mode!=="free"||overlay)record.strokes.forEach(s=>guides.append(makePath(s.d,mode==="model"?"writing-model":"writing-guide")));
   for(const p of lines())ink.append(makePath(linePath(p),"writing-ink"));
   svg.replaceChildren(guides,ink);controls();
  }
  function coords(e){
   try{const matrix=svg.getScreenCTM();if(!matrix)return null;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return point(p.x,p.y);}catch{return null;}
  }
  function append(e){
   const p=coords(e);if(!p||!active||active.points.length>=MAX_POINTS)return;
   const last=active.points.at(-1);if(Math.hypot(p[0]-last[0],p[1]-last[1])<.2)return;
   active.points.push(p);active.el.setAttribute("d",linePath(active.points));
  }
  svg.addEventListener("pointerdown",e=>{
   if(!record||mode==="model"||active||!e.isPrimary||e.button!==0||lines().length>=MAX_LINES)return;
   const p=coords(e);if(!p)return;e.preventDefault();
   const el=makePath(linePath([p]),"writing-ink");$("writingInk").append(el);active={id:e.pointerId,points:[p],el};
   try{svg.setPointerCapture(e.pointerId);}catch{cancel();}
  });
  svg.addEventListener("pointermove",e=>{if(active?.id!==e.pointerId)return;e.preventDefault();append(e);});
  svg.addEventListener("pointerup",e=>{
   if(active?.id!==e.pointerId)return;e.preventDefault();append(e);
   const a=active;active=null;lines().push(a.points);if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);controls();
  });
  for(const name of ["pointercancel","lostpointercapture"])svg.addEventListener(name,e=>{if(active?.id===e.pointerId)cancel();});
  window.addEventListener("blur",cancel);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)cancel();});
  for(const [id,m] of [["writingModel","model"],["writingTrace","trace"],["writingFree","free"]])$(id).addEventListener("click",()=>{if(!record||!modes.includes(m))return;mode=m;render();});
  $("writingUndo").addEventListener("click",()=>{cancel();if(mode!=="model")lines().pop();render();});
  $("writingClear").addEventListener("click",()=>{cancel();if(mode!=="model")drafts[mode]=[];render();});
  $("writingOverlay").addEventListener("click",()=>{if(mode==="free"){overlay=!overlay;render();}});
  return {select(next,r){
   if(next!==k||!r||!record){cancel();drafts={trace:[],free:[]};mode="model";overlay=false;}
   k=next;record=r??null;render();
  }};
 }
 return {point,linePath,mount};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiWriting;
