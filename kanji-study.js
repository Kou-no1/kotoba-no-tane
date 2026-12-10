"use strict";
(async()=>{
 const $=id=>document.getElementById(id),C=KanjiStudyCore,ns="http://www.w3.org/2000/svg",PAGE=80,WORD_PAGE=8;
 const curriculum=gradeMap,fullHash="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
 let data=null,grade=1,selected="",position=0,timer=null,page=0,wordLimit=WORD_PAGE,wordScope="known";
 const record=()=>data?.characters[selected];
 const stop=()=>{if(timer!==null){clearInterval(timer);timer=null;}$("play").textContent="自動再生";};
 const path=(d,stroke,width)=>{const p=document.createElementNS(ns,"path");p.setAttribute("d",d);p.setAttribute("stroke",stroke);p.setAttribute("stroke-width",String(width));p.setAttribute("fill","none");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");return p;};
 const node=(tag,value,cls)=>{const e=document.createElement(tag);e.textContent=String(value??"");if(cls)e.className=cls;return e;};
 function render(){
  const r=record(),svg=$("diagram");
  svg.replaceChildren();
  if(!r)return;
  for(const s of r.strokes)svg.append(path(s.d,"#d2dae0",3));
  r.strokes.slice(0,position).forEach((s,i)=>svg.append(path(s.d,i===position-1?"#b64b23":"#23364c",i===position-1?4:3.5)));
  svg.setAttribute("aria-label",selected+"の筆順："+position+"画目まで表示");
  $("stepText").textContent=position===0?"まだ書いていません（0 / "+r.strokeCount+"画）":position+" / "+r.strokeCount+"画"+(position===r.strokeCount?"　完成！":"");
  $("prev").disabled=position===0;$("next").disabled=position===r.strokeCount;$("reset").disabled=position===0;
  $("all").disabled=position===r.strokeCount;
 }
 function renderWords(){
  if(!selected){$("wordPanel").hidden=true;return;}
  $("wordPanel").hidden=false;
  const g=wordScope==="known"?curriculum.get(selected):7,words=C.examples(builtins,selected,g,gradeOf);
  $("knownWords").setAttribute("aria-pressed",String(wordScope==="known"));$("allWords").setAttribute("aria-pressed",String(wordScope==="all"));
  $("wordCount").textContent=words.length+"語（"+Math.min(words.length,wordLimit)+"語表示）";
  $("wordList").replaceChildren(...words.slice(0,wordLimit).map(w=>{
   const card=node("article","","word-card");
   card.append(node("p",w.subject,"subject"),node("h3",w.word),node("p",w.reading,"reading"),node("p",w.meaning));
   if(w.example)card.append(node("p",w.example,"example"));
   return card;
  }));
  if(!words.length)$("wordList").append(node("p","この条件の教材語彙はありません。"));
  $("moreWords").hidden=wordLimit>=words.length;
 }
 function choose(k){
  if(!curriculum.has(k))return;
  stop();selected=k;position=0;wordLimit=WORD_PAGE;wordScope="known";const r=record();
  $("study").hidden=false;$("selectedKanji").textContent=k;$("gradeLabel").textContent="小学"+curriculum.get(k)+"年の配当漢字";
  $("strokePanel").hidden=!r;$("strokeUnavailable").hidden=!!r;$("strokeCount").textContent=r?r.strokeCount+"画":"画数：データ未読込";
  const radicals=r?[...new Set(r.radicals.filter(x=>x.kind==="general"||x.kind.includes("tradit")).map(x=>x.original&&x.original!==x.element?x.element+"（"+x.original+"）":x.element))]:[];
  $("radical").textContent=radicals.length?"部首（参考）："+radicals.join("・"):"部首情報：データ未読込";
  $("sourceLink").hidden=!r;
  $("sourceLink").href="https://github.com/KanjiVG/kanjivg/blob/r20250816/kanji/"+k.codePointAt(0).toString(16).padStart(5,"0")+".svg";
  for(const b of $("kanjiList").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.kanji===k));
  render();renderWords();
 }
 function choices(){
  stop();const keys=C.catalogue(curriculum,grade,$("query").value),last=Math.max(0,Math.ceil(keys.length/PAGE)-1);
  page=Math.min(Math.max(0,page),last);
  const shown=keys.slice(page*PAGE,(page+1)*PAGE);
  $("kanjiList").replaceChildren(...shown.map(k=>{const b=document.createElement("button");b.type="button";b.textContent=k;b.dataset.kanji=k;b.dataset.ready=String(!!data?.characters[k]);b.setAttribute("aria-pressed",String(k===selected));b.setAttribute("aria-label",k+(data?.characters[k]?"、筆順あり":"、筆順未読込"));b.addEventListener("click",()=>choose(k));return b;}));
  $("empty").hidden=keys.length!==0;
  $("listCount").textContent=keys.length+"字（点線は筆順データ未読込）";
  $("pageLabel").textContent=(keys.length?page+1:0)+" / "+(keys.length?last+1:0);
  $("pagePrev").disabled=page===0;$("pageNext").disabled=page>=last;
  if(!shown.length){selected="";$("study").hidden=true;$("wordPanel").hidden=true;return;}
  choose(shown.includes(selected)?selected:shown[0]);
 }
 function setGrade(g){
  grade=g;page=0;
  for(const b of $("grades").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.grade)===grade));
  choices();
 }
 function status(){
  const count=Object.keys(data?.characters??{}).length;
  $("dataStatus").textContent="教育漢字 1,026字 ｜ 筆順 "+count+" / 1,026字"+(data?.complete?"（全件）":"（一部データ）");
  $("dataOptions").hidden=!!data?.complete;
 }
 for(let g=0;g<=6;g++){
  const b=document.createElement("button");b.type="button";b.textContent=g?g+"年":"すべて";b.dataset.grade=String(g);b.setAttribute("aria-pressed",String(g===grade));
  b.addEventListener("click",()=>setGrade(g));$("grades").append(b);
 }
 $("query").addEventListener("input",()=>{page=0;choices();});
 $("pagePrev").addEventListener("click",()=>{page--;choices();});$("pageNext").addEventListener("click",()=>{page++;choices();});
 $("knownWords").addEventListener("click",()=>{wordScope="known";wordLimit=WORD_PAGE;renderWords();});
 $("allWords").addEventListener("click",()=>{wordScope="all";wordLimit=WORD_PAGE;renderWords();});
 $("moreWords").addEventListener("click",()=>{wordLimit+=WORD_PAGE;renderWords();});
 const change=delta=>{const r=record();if(!r)return;stop();position=C.step(r,position,delta);render();};
 $("prev").addEventListener("click",()=>change(-1));$("next").addEventListener("click",()=>change(1));$("reset").addEventListener("click",()=>change(-100));$("all").addEventListener("click",()=>change(100));
 $("play").addEventListener("click",()=>{const r=record();if(!r)return;if(timer!==null){stop();return;}if(position===r.strokeCount)position=0;render();$("play").textContent="停止";timer=setInterval(()=>{position=C.step(r,position,1);render();if(position===r.strokeCount)stop();},650);});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
 $("fullData").addEventListener("change",async e=>{
  const f=e.target.files?.[0];if(!f)return;
  try{
   if(f.size>3000000)throw Error("ファイルが大きすぎます。");
   const bytes=await f.arrayBuffer();
   if(!globalThis.crypto?.subtle)throw Error("HTTPSまたはlocalhostで開いてください。");
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
   if(digest!==fullHash)throw Error("検証済みの全件JSONと一致しません。");
   const next=C.validate(JSON.parse(new TextDecoder().decode(bytes)),curriculum);
   if(!next.complete)throw Error("全件データではありません。");
   stop();data=next;status();choices();$("importStatus").textContent="全1,026字の筆順を読み込みました。";
  }catch(error){$("importStatus").textContent="読込失敗："+error.message; }
  finally{e.target.value="";}
 });
 const requested=Array.from(new URLSearchParams(location.search).get("kanji")||"").filter(k=>curriculum.has(k)).slice(0,100).join("");
 if(requested){$("query").value=requested;grade=0;}
 try{const res=await fetch("./data/kanjivg/strokes.json",{cache:"no-cache"});if(!res.ok)throw Error("取得できません");data=C.validate(await res.json(),curriculum);}catch{}
 status();setGrade(grade);
})();
