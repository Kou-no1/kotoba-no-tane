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
 // Keep the original five-character catalogue locked. This second collection has its own provenance.
 function validateSecond(data,curriculum){
  const expected=[["木","tree","Yug"],["水","water","Wargaz"],["人","person","Wargaz"],["目","eye","Wargaz"],["口","mouth","Wargaz"]];
  if(data?.schemaVersion!==1||data.collectionId!=="02"||data.status!=="review"||data.category!=="象形文字"||data.title!=="身近な形"||!Array.isArray(data.entries)||data.entries.length!==5)throw Error("第2集の形式が違います。");
  for(const [i,r] of data.entries.entries()){
   const [k,id,author]=expected[i],asset=r.asset;
   if(r.kanji!==k||r.id!==id||r.grade!==1||curriculum.get(k)!==1||!["motif","summary","prompt","sourceTitle"].every(field=>typeof r[field]==="string"&&r[field].trim().length>0&&r[field].length<500))throw Error("第2集の漢字データが違います。");
   const source="https://humanum.arts.cuhk.edu.hk/Lexis/lexi-mf/"+(k==="木"?"oraclePiece.php?piece=":"search.php?word=")+encodeURIComponent(k);
   if(r.source!==source||!asset||asset.file!==k+"-oracle.svg"||asset.author!==author||!["CC0 1.0 / public domain","Public domain (ancient script)"].includes(asset.license)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(asset.revision)||!Number.isFinite(Date.parse(asset.revision)))throw Error("第2集の出典が違います。");
   const prefix="https://commons.wikimedia.org/w/index.php?title=File:"+encodeURIComponent(k)+"-oracle.svg&oldid=";
   if(!asset.page.startsWith(prefix)||!/^[1-9]\d*$/.test(asset.page.slice(prefix.length))||!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\//.test(asset.url)||!asset.url.endsWith("/"+encodeURIComponent(k)+"-oracle.svg"))throw Error("第2集の画像出典が違います。");
   if(asset.sha1!==undefined&&!/^[0-9a-f]{40}$/.test(asset.sha1))throw Error("画像のハッシュが違います。");
  }
  return data;
 }
 function find(data,k){return data?.entries.find(r=>r.kanji===k)??null;}
 // Each question retains its actual collection and asset path. Mixed review never depends on scene images.
 function shuffle(rows,random=Math.random){
  const out=[...rows];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
 }
 function makeQuizQuestions(sets,random=Math.random){
  const rows=sets.flatMap(({pack,data})=>data.entries.map(entry=>({pack,entry})));
  if(![5,10].includes(rows.length)||new Set(rows.map(r=>r.entry.kanji)).size!==rows.length||new Set(rows.map(r=>r.entry.id)).size!==rows.length||rows.some(r=>!["01","02"].includes(r.pack)))throw Error("クイズの資料がそろっていません。");
  return shuffle(rows,random).map(row=>({
   ...row,
   choices:rows.length===5?rows.map(r=>r.entry):shuffle([row,...shuffle(rows.filter(r=>r!==row),random).slice(0,4)],random).map(r=>r.entry)
  }));
 }
 // Local, untimed visual recognition practice; uses only reviewed historical raster copies.
 function mountQuiz(){
  const $=id=>document.getElementById(id),root=$("originQuiz");
  if(!root)return {setPack(){}};
  const start=$("originQuizStart"),mixed=$("originQuizMixed"),body=$("originQuizBody"),picture=$("originQuizPicture"),choices=$("originQuizChoices"),status=$("originQuizStatus"),progress=$("originQuizProgress"),next=$("originQuizNext"),explain=$("originQuizExplain");
  let data=null,pack="",first=null,second=null,queue=[],index=0,learned=0,skipped=0,phase="idle",mixedMode=false;
  function clear(){
   picture.replaceChildren();choices.replaceChildren();explain.textContent="";next.hidden=true;
   body.hidden=true;progress.textContent="";status.textContent="";start.textContent="5もん チャレンジ";
   mixed.textContent="10もん まとめて";queue=[];index=learned=skipped=0;phase="idle";mixedMode=false;
  }
  function setPack(id,set,one,two){
   const changed=id!==pack||set!==data;
   first=one;second=two;mixed.hidden=!first||!second;mixed.disabled=mixed.hidden;
   if(!changed&&!(mixedMode&&(!first||!second)))return;
   pack=id;data=set;clear();root.hidden=!set;start.disabled=!set;
  }
  function show(){
   picture.replaceChildren();choices.replaceChildren();explain.textContent="";next.hidden=true;body.hidden=false;
   if(index===queue.length){
    phase="done";progress.textContent="おわり！";
    status.textContent=skipped?queue.length+"もん おわり！ "+learned+"もん かくにんできたよ。"+skipped+"もんは がぞうが よめませんでした。":queue.length+"もん ぜんぶ かくにんできたよ！";
    const again=mixedMode?mixed:start;again.textContent="もういちど "+queue.length+"もん";again.focus();return;
   }
   phase="loading";const question=queue[index],row=question.entry;progress.textContent=(index+1)+" / "+queue.length+" もん";
   status.textContent="むかしの 字を よみこんでいます。";
   const img=document.createElement("img");img.width=600;img.height=600;img.alt="むかしの字の形（甲骨文字の一例）";img.hidden=true;picture.append(img);
   for(const entry of question.choices){
    const b=document.createElement("button");b.type="button";b.textContent=entry.kanji;b.disabled=true;b.dataset.quizKanji=entry.kanji;
    b.addEventListener("click",()=>{
     if(phase!=="answering")return;
     if(entry.kanji!==row.kanji){status.textContent="もういちど、形を よく見よう。";return;}
     phase="solved";learned++;status.textContent="せいかい！ "+row.kanji+" だね。";explain.textContent=row.motif+" ｜ "+row.summary;
     for(const choice of choices.children)choice.disabled=true;
     b.classList.add("origin-quiz-correct");next.hidden=false;next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";next.focus();
    });choices.append(b);
   }
   const currentImage=()=>img.isConnected&&picture.firstElementChild===img&&phase==="loading";
   img.onload=()=>{if(!currentImage())return;if(img.naturalWidth!==600||img.naturalHeight!==600){img.onerror();return;}phase="answering";img.hidden=false;status.textContent="どの かん字かな？";for(const b of choices.children)b.disabled=false;};
   img.onerror=()=>{if(!currentImage())return;phase="unavailable";skipped++;status.textContent="がぞうが よめませんでした。この もんだいは とばせます。";next.hidden=false;next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";};
   img.src=(question.pack==="02"?"./data/origins/collection-02/images/":"./data/origins/images/")+row.id+".png";
  }
  function begin(mix){
   if(!data||(mix&&(!first||!second)))return;
   const sets=mix?[{pack:"01",data:first},{pack:"02",data:second}]:[{pack,data}];
   const questions=makeQuizQuestions(sets);
   clear();mixedMode=mix;queue=questions;
   (mix?mixed:start).textContent=mix?"10もん はじめから":"5もん はじめから";show();
  }
  start.addEventListener("click",()=>begin(false));
  mixed.addEventListener("click",()=>begin(true));
  next.addEventListener("click",()=>{if(!["solved","unavailable"].includes(phase))return;index++;show();});
  return {setPack};
 }
 function mount({curriculum,onNavigate=()=>{}}){
  const $=id=>document.getElementById(id);
  let catalogue=null,second=null,pack="01",strokes=null,selected="",active="",revealed=false,loading=true,secondLoading=true,secondScenesReady=false;
  const current=()=>pack==="02"&&second?second:catalogue;
  const quiz=mountQuiz();
  function choosePack(next,k=""){if(next==="02"&&!second)return;pack=next;active=find(current(),k)?k:current()?.entries[0]?.kanji||"";revealed=false;}
  function el(tag,value,cls){const e=document.createElement(tag);e.textContent=value??"";if(cls)e.className=cls;return e;}
  function renderScene(r){
   const question=$("originSceneQuestion"),status=$("originSceneStatus");
   // Replace the element to prevent late load/error events from a previous character.
   const img=el("img");img.id="originSceneImage";img.width=508;img.height=508;img.hidden=true;img.alt="";
   $("originSceneImage").replaceWith(img);
   question.hidden=revealed;status.hidden=true;
   $("originSceneCaption").textContent=revealed?"学習用イメージ図（GPT Images）":"答えを開いてイメージ図を見よう";
   if(!revealed)return;
   if(pack==="02"&&!secondScenesReady){status.hidden=false;status.textContent="第2集の情景イラストは準備中です。";$("originSceneCaption").textContent="学習用イメージ図・未同梱";return;}
   status.hidden=false;status.textContent="イメージ図を読み込んでいます。";
   img.alt=r.motif+"を描いた学習用イメージ図";
   img.dataset.sceneId=r.id;
   img.onload=()=>{if(!img.isConnected)return;img.hidden=false;status.hidden=true;};
   img.onerror=()=>{if(!img.isConnected)return;img.hidden=true;status.hidden=false;status.textContent="イメージ図は未同梱です。下の説明を読もう。";};
   img.src=(pack==="02"?"./data/origins/collection-02/scenes/":"./data/origins/scenes/")+r.id+".webp";
  }
  function render(){
   const set=current();
   quiz.setPack(pack,catalogue?set:null,catalogue,secondLoading?null:second);
   $("originContent").hidden=!catalogue;
   $("originStatus").textContent=loading?"資料を読み込んでいます。":!catalogue?"成り立ちの資料を読み込めませんでした。筆順などはそのまま使えます。":find(catalogue,selected)||find(second,selected)?"この漢字の成り立ちを学べます。":"現在の漢字の個別解説は未収録です。収録済みの漢字から選べます。";
   $("originCollectionCount").textContent=second?"古字形・解説10字／情景"+(secondScenesReady?10:5)+"字":"5字の成り立ち教材";
   $("originPack02").disabled=!second||secondLoading;
   $("originPack02").textContent=secondLoading?"第2集 読み込み中":second?"第2集 身近な形":"第2集 未読込";
   for(const id of ["01","02"])$("originPack"+id).setAttribute("aria-pressed",String(pack===id));
   $("originPackStatus").textContent=pack==="02"?(secondScenesReady?"第2集：古字形・情景イラスト・2種類のワークを収録。":"第2集：古字形・解説・古字形くらべワークを収録。情景イラストつき教材は準備中です。"):"第1集：画像・解説・印刷ワークが利用できます。";
   $("originWorkControls").hidden=pack!=="01"&&!secondScenesReady;
   $("originWorkPending").hidden=pack!=="02"||secondScenesReady;
   $("originGlyphWorkControls").hidden=pack!=="02"||!second;
   if(!catalogue||!set)return;
   if(!find(set,active))active=set.entries[0].kanji;
   $("originChoices").replaceChildren(...set.entries.map(r=>{
    const b=el("button",r.kanji);b.type="button";b.dataset.originKanji=r.kanji;b.setAttribute("aria-label",r.kanji+"の成り立ち");b.setAttribute("aria-pressed",String(active===r.kanji));
    b.addEventListener("click",()=>{active=r.kanji;revealed=false;render();$("originChoices").querySelector('[data-origin-kanji="'+active+'"]')?.focus();});return b;
   }));
   const r=find(set,active);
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
   img.src=(pack==="02"?"./data/origins/collection-02/images/":"./data/origins/images/")+r.id+".png";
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
   if(!current())return;revealed=!revealed;renderScene(find(current(),active));
   $("originAnswer").hidden=!revealed;$("originReveal").setAttribute("aria-expanded",String(revealed));$("originReveal").textContent=revealed?"説明をかくす":"何の形からできたか見る";
  });
  $("originOpenStudy").addEventListener("click",()=>{if(find(current(),active))onNavigate(active);});
  async function load(){
   try{const res=await fetch("./data/origins/catalogue.json",{cache:"no-cache"});if(!res.ok)throw Error("missing");catalogue=validate(await res.json(),curriculum);if(find(catalogue,selected))active=selected;}
   catch{catalogue=null;}finally{loading=false;render();}
  }
  async function loadSecond(){
   try{const res=await fetch("./data/origins/collection-02.json",{cache:"no-cache"});if(!res.ok)throw Error("missing");second=validateSecond(await res.json(),curriculum);if(catalogue&&find(second,selected))choosePack("02",selected);}
   catch{second=null;}
   if(second){
    try{const response=await fetch("./data/origins/collection-02-scenes-ready.json",{cache:"no-cache"});if(!response.ok)throw Error("missing");const marker=await response.json();secondScenesReady=marker.schemaVersion===1&&marker.collectionId==="02"&&marker.lockSha256==="b4e69997976c051c1519902511abcb90f2ed3702a50305cabc6d09e700c047e2"&&Array.isArray(marker.ids)&&marker.ids.join(",")==="tree,water,person,eye,mouth";}
    catch{secondScenesReady=false;}
   }
   secondLoading=false;render();
  }
  $("originPack01").addEventListener("click",()=>{if(!catalogue)return;choosePack("01");render();});
  $("originPack02").addEventListener("click",()=>{if(!second||!catalogue)return;choosePack("02");render();});
  load().then(loadSecond);
  return {snapshot(){return {catalogue:pack==="01"?catalogue:secondScenesReady?second:null,secondCatalogue:pack==="02"?second:null,strokes};},select(k,next){const changed=k!==selected;selected=k;strokes=next;if(changed&&find(catalogue,k))choosePack("01",k);else if(changed&&find(second,k))choosePack("02",k);render();}};
 }
 return {validate,validateSecond,find,makeQuizQuestions,mount};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiOrigins;
