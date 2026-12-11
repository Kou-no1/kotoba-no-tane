"use strict";
// Structural observation derived from KanjiVG; no etymological or semantic inference.
const KanjiComponents=(()=>{
 const VERSION="r20250816",HASH="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6",ARCHIVE="69a2944ec1183086fdee5ba9c1f48bc306b867480a95b2f337f3203bf50689a3";
 const colors=["#17648e","#a24516","#187451","#7947a2","#98506e","#675218"];
 const positions={left:"左",right:"右",top:"上",bottom:"下",tare:"たれ",nyo:"にょう",kamae:"かまえ"};
 const uniqueSorted=ix=>Array.isArray(ix)&&ix.length>0&&ix.every((n,i)=>Number.isInteger(n)&&n>0&&(!i||n>ix[i-1]));
 const safeText=v=>typeof v==="string"&&v.length<=64&&!/[\u0000-\u001f]/.test(v);
 function validate(data,strokes){
  const s=data?.source,records=data?.characters;
  if(data?.schemaVersion!==1||data.expectedCount!==1026||data.complete!==true||s?.version!==VERSION||s.license!=="CC BY-SA 3.0"||s.strokeSha256!==HASH||s.archiveSha256!==ARCHIVE||s.method!=="root-child-stroke-groups-v1"||!strokes?.complete||!records||Object.keys(records).length!==1026)throw Error("構成データの形式が異なります。");
  for(const [k,r] of Object.entries(strokes.characters)){
   const v=records[k];if(!v||v.grade!==r.grade||!Array.isArray(v.groups)||!v.groups.length||!Array.isArray(v.radicals))throw Error("構成データの配当不一致："+k);
   const n=r.strokeCount;
   const validIndices=x=>uniqueSorted(x)&&x.every(i=>i<=n);
   if(v.groups.some(g=>!safeText(g.element)||!safeText(g.position)||!validIndices(g.strokes)))throw Error("構成グループ不正："+k);
   const ix=v.groups.flatMap(g=>g.strokes).sort((a,b)=>a-b);
   if(ix.length!==n||ix.some((x,i)=>x!==i+1))throw Error("構成の画に欠落・重複："+k);
   if(v.radicals.some(g=>!g.element||!safeText(g.element)||!safeText(g.original)||!["general","tradit"].includes(g.kind)||!validIndices(g.strokes)||!r.radicals.some(x=>x.element===g.element&&x.original===g.original&&x.kind===g.kind)))throw Error("部首グループ不正："+k);
  }
  return data;
 }
 // Exact source element labels, not visual similarity scores or etymology.
 function relatedParts(data,selected,element,maxGrade=6){
  if(!data?.characters||!safeText(element)||!element||!Number.isInteger(maxGrade)||maxGrade<1||maxGrade>6)return [];
  if(!data.characters[selected]?.groups.some(g=>g.element===element))return [];
  return Object.entries(data.characters).flatMap(([kanji,r])=>{
   if(kanji===selected||r.grade>maxGrade)return [];
   const strokes=[...new Set(r.groups.filter(g=>g.element===element).flatMap(g=>g.strokes))].sort((a,b)=>a-b);
   return strokes.length?[{kanji,grade:r.grade,strokes}]:[];
  }).sort((a,b)=>a.grade-b.grade);
 }
 function mount({onNavigate=()=>{}}={}){
  const $=id=>document.getElementById(id),panel=$("componentPanel"),svg=$("componentDiagram"),ns="http://www.w3.org/2000/svg";
  let strokes=null,source=null,selected="",focus=-1,mode="groups",loading=false,requested=false,relatedElement="",relatedScope="known",relatedLimit=12;
  function label(g,i){return (i+1)+"　"+(g.element||"形のまとまり")+(Object.hasOwn(positions,g.position)?"（"+positions[g.position]+"）":"");}
  function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text??"";if(cls)e.className=cls;return e;}
  function draw(target,r,groups,active){
   target.replaceChildren();
   const lookup=new Map();groups.forEach((g,i)=>g.strokes.forEach(n=>{if(!lookup.has(n))lookup.set(n,i);}));
   r.strokes.forEach((s,i)=>{
    const j=lookup.get(i+1),p=document.createElementNS(ns,"path");
    p.setAttribute("d",s.d);p.setAttribute("fill","none");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");
    const on=active===-1?j!==undefined:groups[active]?.strokes.includes(i+1);
    p.setAttribute("stroke",on?(active===-1?colors[j%colors.length]:colors[active%colors.length]):"#b8c3cc");p.setAttribute("stroke-width",on?"4.4":"2.6");
    p.dataset.stroke=String(i+1);p.dataset.active=String(!!on);target.append(p);
   });
  }
  function renderRelated(){
   const current=source?.characters[selected];
   $("relatedPanel").hidden=!current;
   if(!current){$("relatedElements").replaceChildren();$("relatedList").replaceChildren();return;}
   const elements=[...new Set(current.groups.map(g=>g.element).filter(Boolean))].filter(e=>relatedParts(source,selected,e).length);
   if(!elements.includes(relatedElement))relatedElement=elements[0]||"";
   $("relatedElements").replaceChildren(...elements.map(e=>{
    const b=el("button",e);b.type="button";b.dataset.relatedElement=e;b.setAttribute("aria-pressed",String(e===relatedElement));
    b.addEventListener("click",()=>{relatedElement=e;relatedLimit=12;renderRelated();[...$("relatedElements").children].find(x=>x.dataset.relatedElement===e)?.focus();});return b;
   }));
   const candidates=relatedParts(source,selected,relatedElement,relatedScope==="known"?current.grade:6);
   $("relatedKnown").setAttribute("aria-pressed",String(relatedScope==="known"));$("relatedAll").setAttribute("aria-pressed",String(relatedScope==="all"));
   $("relatedFilters").hidden=!elements.length;
   $("relatedCount").textContent=!elements.length?"この資料の同じ構成名を持つ別の漢字はありません。":relatedElement+"を含む別の漢字："+candidates.length+"字（"+Math.min(relatedLimit,candidates.length)+"字表示）";
   $("relatedList").replaceChildren(...candidates.slice(0,relatedLimit).map(v=>{
    const b=el("button","","related-card");b.type="button";b.dataset.relatedKanji=v.kanji;b.setAttribute("aria-label",v.kanji+"の図鑑を開く。小学"+v.grade+"年");
    const pic=document.createElementNS(ns,"svg");pic.setAttribute("viewBox","0 0 109 109");pic.setAttribute("aria-hidden","true");
    draw(pic,strokes.characters[v.kanji],[{strokes:v.strokes}],0);
    b.append(pic,el("strong",v.kanji),el("span",v.grade+"年・"+v.strokes.length+"画を強調","note"));
    b.addEventListener("click",()=>onNavigate(v.kanji));return b;
   }));
   $("relatedMore").hidden=relatedLimit>=candidates.length;
  }
  function render(){
   panel.hidden=!selected;
   if(!selected){$("relatedPanel").hidden=true;return;}
   const r=strokes?.characters[selected],v=source?.characters[selected];
   $("componentStatus").textContent=loading?"構成データを読み込んでいます。":!v||!r?"構成データは未読込です。筆順・音訓はそのまま学習できます。":"KanjiVGの形のまとまりを観察します。";
   $("componentContent").hidden=!r||!v;
   if(!r||!v){svg.replaceChildren();$("componentChoices").replaceChildren();renderRelated();return;}
   if(mode==="radicals"&&!v.radicals.length){mode="groups";focus=-1;}
   const groups=mode==="radicals"?v.radicals:v.groups;
   if(focus>=groups.length)focus=-1;
   $("componentGroups").setAttribute("aria-pressed",String(mode==="groups"));$("componentRadicals").setAttribute("aria-pressed",String(mode==="radicals"));$("componentRadicals").disabled=!v.radicals.length;
   $("componentAll").setAttribute("aria-pressed",String(focus===-1));$("componentAll").textContent=mode==="radicals"?"すべての部首を強調":"全体を表示";
   svg.setAttribute("aria-label",selected+"の"+(mode==="groups"?"形のまとまり":"部首の位置")+"。"+(focus<0?"全体":label(groups[focus],focus)));
   draw(svg,r,groups,focus);
   $("componentChoices").replaceChildren(...groups.map((g,i)=>{
    const b=el("button","","component-card");b.type="button";b.dataset.component=String(i);b.setAttribute("aria-pressed",String(focus===i));
    const title=el("span",label(g,i),"component-label"),detail=el("span",g.strokes.length+"画："+g.strokes.join("・")+"画目","component-detail");
    if(mode==="radicals"&&g.original&&g.original!==g.element)title.textContent+="（元の形："+g.original+"）";
    const miniature=document.createElementNS(ns,"svg");miniature.setAttribute("viewBox","0 0 109 109");miniature.setAttribute("aria-hidden","true");draw(miniature,r,groups,i);
    b.append(miniature,title,detail);b.addEventListener("click",()=>{focus=focus===i?-1:i;render();$("componentChoices").querySelector('[data-component="'+i+'"]')?.focus();});return b;
   }));
   $("componentHint").textContent=mode==="groups"&&groups.length===1?"この資料では全体を一つのまとまりとして扱っています。":mode==="radicals"?"資料の一般・伝統部首の分類に基づきます。部首の分類は辞典によって異なることがあります。":"番号や画のリストでも区別できます。まとまりは字源・意味・書き順の区切りとは限りません。";
   renderRelated();
  }
  async function setData(next){
   if(strokes===next&&requested)return;
   strokes=next;source=null;requested=false;
   if(!next?.complete){loading=false;render();return;}
   requested=true;loading=true;render();
   try{const res=await fetch("./data/kanjivg/components.json",{cache:"no-cache"});if(!res.ok)throw Error("missing");const d=validate(await res.json(),next);if(strokes===next)source=d;}catch{}
   finally{if(strokes===next){loading=false;render();}}
  }
  $("componentGroups").addEventListener("click",()=>{mode="groups";focus=-1;render();});
  $("componentRadicals").addEventListener("click",()=>{mode="radicals";focus=-1;render();});
  $("componentAll").addEventListener("click",()=>{focus=-1;render();});
  for(const [id,value] of [["relatedKnown","known"],["relatedAll","all"]])$(id).addEventListener("click",()=>{relatedScope=value;relatedLimit=12;renderRelated();});
  $("relatedMore").addEventListener("click",()=>{relatedLimit+=12;renderRelated();});
  return {setData,select(k){if(k!==selected){relatedElement="";relatedLimit=12;relatedScope="known";}selected=k;focus=-1;mode="groups";render();}};
 }
 return {validate,relatedParts,mount};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiComponents;
