"use strict";
// A curated, independent historical character catalogue. No inference from modern stroke shapes.
const KanjiOrigins=(()=>{
 const NS="http://www.w3.org/2000/svg",EXPECTED=["日","月","山","川","火"];
 function validate(data,curriculum){
  if(data?.schemaVersion!==1||data.status!=="pilot"||data.category!=="象形文字"||!Array.isArray(data.entries)||data.entries.length!==EXPECTED.length)throw Error("成り立ちデータの形式が違います。");
  if(data.entries.map(r=>r.kanji).join("")!==EXPECTED.join("")||new Set(data.entries.map(r=>r.id)).size!==EXPECTED.length)throw Error("収録漢字が違います。");
  for(const r of data.entries){
   if(!/^[a-z]+$/.test(r.id)||curriculum.get(r.kanji)!==r.grade||!["motif","summary","prompt","sourceTitle"].every(k=>typeof r[k]==="string"&&r[k].trim().length>0&&r[k].length<500))throw Error("成り立ちデータに不整合があります。");
   if(!/^https:\/\/humanum\.arts\.cuhk\.edu\.hk\/Lexis\/lexi-mf\//.test(r.source)||!r.asset||r.asset.file!==r.kanji+"-oracle.svg"||!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(r.asset.url)||!/^https:\/\/commons\.wikimedia\.org\/w\/index\.php\?title=File:/.test(r.asset.page)||r.asset.author!=="Wargaz"||!["CC0 1.0 / public domain","Public domain (ancient script)"].includes(r.asset.license)||!Number.isFinite(Date.parse(r.asset.revision)))throw Error("出典情報が違います。");
  }
  return data;
 }
 function find(data,k){return data?.entries.find(r=>r.kanji===k)??null;}
 function mount({curriculum,onNavigate=()=>{}}){
  const $=id=>document.getElementById(id);
  let catalogue=null,strokes=null,selected="",active="",revealed=false,loading=true;
  const viewed=new Set();
  // Session-only observation progress; neither a score nor a mastery assessment.
  const progress=document.createElement("p");progress.id="originProgress";progress.className="note";progress.setAttribute("role","status");
  $("originChoices").after(progress);
  const navigation=document.createElement("div");navigation.className="choices";navigation.setAttribute("role","group");navigation.setAttribute("aria-label","成り立ち教材を順番に見る");
  const previous=document.createElement("button"),next=document.createElement("button");
  previous.type=next.type="button";previous.id="originPrevious";next.id="originNext";previous.textContent="← 前の漢字";next.textContent="つぎの漢字 →";
  navigation.append(previous,next);$("originAnswer").after(navigation);
  function syncProgress(){
   if(!catalogue)return;
   const index=catalogue.entries.findIndex(r=>r.kanji===active);
   progress.textContent=(index+1)+" / "+catalogue.entries.length+"字目　・　見た漢字 "+viewed.size+" / "+catalogue.entries.length+"字"+(viewed.size===catalogue.entries.length?"　全部の説明を見たね！":"");
   previous.disabled=index<=0;next.disabled=index<0||index>=catalogue.entries.length-1;
  }
  function choose(k){if(!find(catalogue,k))return;active=k;revealed=false;render();}
  function step(delta){
   if(!catalogue)return;const index=catalogue.entries.findIndex(r=>r.kanji===active);
   const target=catalogue.entries[index+delta];if(!target)return;
   choose(target.kanji);
   // Keep keyboard focus on the control when possible, or the selected character at the boundary.
   const control=delta>0?next:previous;
   if(control.disabled)$("originChoices").querySelector('[data-origin-kanji="'+active+'"]')?.focus();
  }
  previous.addEventListener("click",()=>step(-1));next.addEventListener("click",()=>step(1));
  function el(tag,value,cls){const e=document.createElement(tag);e.textContent=value??"";if(cls)e.className=cls;return e;}
  function renderScene(r){
   const question=$("originSceneQuestion"),status=$("originSceneStatus");
   // Replace the element to prevent late load/error events from a previous character.
   const img=el("img");img.id="originSceneImage";img.width=508;img.height=508;img.hidden=true;img.alt="";
   $("originSceneImage").replaceWith(img);
   question.hidden=revealed;status.hidden=true;
   $("originSceneCaption").textContent=revealed?"学習用イメージ図（GPT Images）":"答えを開いてイメージ図を見よう";
   if(!revealed)return;
   status.hidden=false;status.textContent="イメージ図を読み込んでいます。";
   img.alt=r.motif+"を描いた学習用イメージ図";
   img.dataset.sceneId=r.id;
   img.onload=()=>{if(!img.isConnected)return;img.hidden=false;status.hidden=true;};
   img.onerror=()=>{if(!img.isConnected)return;img.hidden=true;status.hidden=false;status.textContent="イメージ図は未同梱です。下の説明を読もう。";};
   img.src="./data/origins/scenes/"+r.id+".webp";
  }
  function render(){
   $("originStatus").textContent=loading?"資料を読み込んでいます。":!catalogue?"成り立ちの資料を読み込めませんでした。筆順などはそのまま使えます。":find(catalogue,selected)?"この漢字の成り立ちを学べます。":"現在の漢字の個別解説は未収録です。下の5字から選べます。";
   $("originContent").hidden=!catalogue;
   if(!catalogue)return;
   if(!find(catalogue,active))active=catalogue.entries[0].kanji;
   $("originChoices").replaceChildren(...catalogue.entries.map(r=>{
    const b=el("button",r.kanji);b.type="button";b.dataset.originKanji=r.kanji;b.setAttribute("aria-label",r.kanji+"の成り立ち");b.setAttribute("aria-pressed",String(active===r.kanji));
    b.addEventListener("click",()=>{choose(r.kanji);$("originChoices").querySelector('[data-origin-kanji="'+active+'"]')?.focus();});return b;
   }));
   const r=find(catalogue,active);
   syncProgress();
   $("originTitle").textContent=r.kanji+"の成り立ち";
   $("originModern").textContent="";
   const model=strokes?.characters[active];
   if(model){const svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 109 109");svg.setAttribute("role","img");svg.setAttribute("aria-label","今の漢字 "+active+" の筆順手本");
    for(const s of model.strokes){const p=document.createElementNS(NS,"path");for(const [key,value] of Object.entries({d:s.d,fill:"none",stroke:"#23364c","stroke-width":"3.5","stroke-linecap":"round","stroke-linejoin":"round"}))p.setAttribute(key,value);svg.append(p);} $("originModern").append(svg);
   }else $("originModern").append(el("span",active,"origin-glyph-fallback"));
   $("originModernCaption").textContent=model?"今の漢字・KanjiVGの手本":"今の漢字（端末の文字）";
   // Only load local raster copies. The original-source link is always available.
   const img=el("img");img.alt=active+"の甲骨文字の一例（資料に基づく描き起こし）";img.width=600;img.height=600;img.hidden=true;img.dataset.originAsset=r.id;
   const asset=$("originAncient");asset.replaceChildren(img);
   $("originImageStatus").hidden=false;$("originImageStatus").textContent="古い字形の画像を読み込んでいます。";
   img.addEventListener("load",()=>{if(img.isConnected){img.hidden=false;$("originImageStatus").hidden=true;}});
   img.addEventListener("error",()=>{if(img.isConnected){img.hidden=true;$("originImageStatus").hidden=false;$("originImageStatus").textContent="同梱画像がありません。下の出典から古い字形を確認できます。";}});
   img.src="./data/origins/images/"+r.id+".png";
   renderScene(r);
   $("originPrompt").textContent=r.prompt;
   $("originMotif").textContent="もとになった形："+r.motif;
   $("originSummary").textContent=r.summary;
   $("originAnswer").hidden=!revealed;
   $("originReveal").setAttribute("aria-expanded",String(revealed));$("originReveal").textContent=revealed?"説明をかくす":"何の形からできたか見る";
   $("originReference").href=r.source;$("originReference").textContent=r.sourceTitle;
   $("originAssetLink").href=r.asset.page;$("originAssetLink").textContent="古い字形："+r.asset.file;
   $("originAssetCredit").textContent="描き起こし："+r.asset.author+" ／ "+r.asset.license+"（Wikimedia Commons）";
   $("originOpenStudy").textContent=active+"の筆順を学ぶ";
  }
  $("originReveal").addEventListener("click",()=>{
   if(!catalogue)return;revealed=!revealed;if(revealed)viewed.add(active);syncProgress();renderScene(find(catalogue,active));
   $("originAnswer").hidden=!revealed;$("originReveal").setAttribute("aria-expanded",String(revealed));$("originReveal").textContent=revealed?"説明をかくす":"何の形からできたか見る";
  });
  $("originOpenStudy").addEventListener("click",()=>{if(find(catalogue,active))onNavigate(active);});
  async function load(){
   try{const res=await fetch("./data/origins/catalogue.json",{cache:"no-cache"});if(!res.ok)throw Error("missing");catalogue=validate(await res.json(),curriculum);if(find(catalogue,selected))active=selected;}
   catch{catalogue=null;}finally{loading=false;render();}
  }
  load();
  return {select(k,next){const changed=k!==selected;selected=k;strokes=next;if(changed){revealed=false;if(find(catalogue,k))active=k;}render();}};
 }
 return {validate,find,mount};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiOrigins;
