"use strict";
// Selected instructional examples, not an automatic classification of all strokes.
// Stroke numbers/types refer to KanjiVG r20250816; teaching prompts are original.
const KanjiEndings=(()=>{
 const NS="http://www.w3.org/2000/svg";
 const labels={stop:"とめ",hook:"はね",sweep:"はらい"};
 const prompts={stop:"線の終わりで、動きを止めてみよう。",hook:"終わりで向きを変え、見本のようにはねてみよう。",sweep:"線の終わりに向かって、すっと筆記具を離してみよう。"};
 const samples={
  "一":[[1,"stop","㇐"]],
  "二":[[2,"stop","㇐"]],
  "三":[[3,"stop","㇐"]],
  "十":[[1,"stop","㇐"],[2,"stop","㇑"]],
  "木":[[2,"stop","㇑"],[3,"sweep","㇒"],[4,"sweep","㇏"]],
  "人":[[1,"sweep","㇒"],[2,"sweep","㇏"]],
  "大":[[1,"stop","㇐"],[2,"sweep","㇒"],[3,"sweep","㇏"]],
  "小":[[1,"hook","㇚"],[2,"sweep","㇒"]],
  "水":[[1,"hook","㇚"],[3,"sweep","㇒"],[4,"sweep","㇏"]],
  "川":[[1,"sweep","㇒"],[2,"stop","㇑"],[3,"stop","㇑"]],
  "子":[[2,"hook","㇁"],[3,"stop","㇐"]],
  "力":[[1,"hook","㇆"],[2,"sweep","㇒"]],
  "心":[[2,"hook","㇃"]],
  "月":[[2,"hook","㇆a"]],
  "九":[[2,"hook","㇈"]],
  "手":[[4,"hook","㇁"]],
  "永":[[2,"hook","㇆/㇚"],[4,"sweep","㇒"],[5,"sweep","㇏"]],
  "学":[[7,"hook","㇁"],[8,"stop","㇐"]]
 };
 const variation=k=>k==="木"?"「木」の2画目は、この手本ではとめます。はねる書き方も認められています。":"";
 function examples(k,record){
  if(!record||!Object.hasOwn(samples,k))return [];
  return samples[k].filter(([n,kind,expected])=>record.strokes?.[n-1]?.kind===expected).map(([stroke,kind])=>({kanji:k,stroke,kind,label:labels[kind],hint:prompts[kind]}));
 }
 function byKind(data,kind){
  if(!Object.hasOwn(labels,kind))return [];
  return Object.keys(samples).flatMap(k=>examples(k,data?.characters[k]).filter(v=>v.kind===kind));
 }
 function marker(svg,d,tone="color"){
  // A square indicates the actual path endpoint, not the direction of pen pressure.
  const p=document.createElementNS(NS,"path");p.setAttribute("d",d);
  let q;try{const len=p.getTotalLength();if(!Number.isFinite(len)||len<=0)return null;q=p.getPointAtLength(len);}catch{return null;}
  if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||q.x<3||q.y<3||q.x>106||q.y>106)return null;
  const box=document.createElementNS(NS,"rect");
  for(const [a,v] of Object.entries({class:"ending-marker",x:q.x-2.6,y:q.y-2.6,width:5.2,height:5.2,fill:"#ffffff",stroke:tone==="mono"?"#111111":"#79451b","stroke-width":1.6,"aria-hidden":"true"}))box.setAttribute(a,String(v));
  svg.append(box);return box;
 }
 function mount({onNavigate=()=>{}}={}){
  const $=id=>document.getElementById(id),panel=$("endingPanel");
  let data=null,k="",mode="current";
  function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text??"";if(cls)e.className=cls;return e;}
  function draw(record,n){
   const svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 109 109");svg.setAttribute("aria-hidden","true");
   record.strokes.forEach((s,i)=>{const p=document.createElementNS(NS,"path");for(const [a,v] of Object.entries({d:s.d,fill:"none",stroke:i===n-1?"#23364c":"#c9d1d8","stroke-width":i===n-1?4.2:2.8,"stroke-linecap":"round","stroke-linejoin":"round"}))p.setAttribute(a,String(v));svg.append(p);});
   marker(svg,record.strokes[n-1].d);return svg;
  }
  function render(){
   const r=data?.characters[k];panel.hidden=!r;
   if(!r){$("endingList").replaceChildren();return;}
   for(const [id,value] of [["endingCurrent","current"],["endingStop","stop"],["endingHook","hook"],["endingSweep","sweep"]])$(id).setAttribute("aria-pressed",String(mode===value));
   const rows=mode==="current"?examples(k,r):byKind(data,mode);
   $("endingStatus").textContent=mode==="current"?(rows.length?k+"の観察ポイント："+rows.length+"画":"この字の個別の終筆ポイントは未登録です。上の3つのボタンから練習例を選べます。"):labels[mode]+"の練習例："+rows.length+"画";
   $("endingVariation").textContent=mode==="current"?variation(k):"";
   $("endingVariation").hidden=!$("endingVariation").textContent;
   $("endingList").replaceChildren(...rows.map(v=>{
    const b=el("button","","ending-card");b.type="button";b.dataset.endingKanji=v.kanji;b.dataset.endingStroke=String(v.stroke);
    b.setAttribute("aria-label",v.kanji+"の"+v.stroke+"画目、"+v.label+"の筆順を見る");
    const title=el("strong",v.kanji+"・"+v.stroke+"画目 "+v.label),hint=el("span",v.hint,"note");
    b.append(draw(data.characters[v.kanji],v.stroke),title,hint);
    if(v.kanji==="木"&&v.stroke===2)b.append(el("span","はねる形も可","ending-alt"));
    b.addEventListener("click",()=>onNavigate(v.kanji,v.stroke));return b;
   }));
  }
  for(const [id,value] of [["endingCurrent","current"],["endingStop","stop"],["endingHook","hook"],["endingSweep","sweep"]])$(id).addEventListener("click",()=>{mode=value;render();});
  return {select(next,nextData){if(next!==k)mode="current";k=next;data=nextData;render();}};
 }
 return {examples,byKind,variation,marker,mount};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiEndings;
