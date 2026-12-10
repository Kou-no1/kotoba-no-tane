"use strict";
(async()=>{
 const $=id=>document.getElementById(id),C=KanjiStudyCore,ns="http://www.w3.org/2000/svg",PAGE=80,WORD_PAGE=8;
 const curriculum=gradeMap,fullHash="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
 let data=null,grade=1,selected="",position=0,timer=null,page=0,wordLimit=WORD_PAGE,wordScope="known",radicalFilter="",importBusy=false;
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
 function diagram(r,n,cls){
  const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 109 109");svg.setAttribute("class",cls||"");svg.setAttribute("aria-hidden","true");
  if(!r)return svg;
  for(let i=0;i<r.strokes.length;i++)svg.append(path(r.strokes[i].d,i<n?(i===n-1?"#b64b23":"#23364c"):"#d2dae0",i===n-1?4:3.2));
  return svg;
 }
 function renderCompare(){
  const groups=C.comparisonFor(selected,curriculum);$("comparePanel").hidden=!groups.length;
  $("compareList").replaceChildren(...groups.map(g=>{
   const block=node("div","","compare-group"),cards=node("div","","compare-cards");
   for(const k of g.kanji){
    const r=data?.characters[k],card=node("div","","compare-card"),button=node("button",k);
    button.type="button";button.dataset.compare=k;button.setAttribute("aria-label",k+"の図鑑を開く");
    button.addEventListener("click",()=>{radicalFilter="";$("query").value=k;setGrade(0);});
    card.append(button,node("p","小学"+curriculum.get(k)+"年"+(r?"・"+r.strokeCount+"画":"・筆順未読込"),"note"));
    if(r)card.append(diagram(r,r.strokeCount,"compare-diagram"));
    cards.append(card);
   }
   block.append(node("p",g.hint),cards);return block;
  }));
 }
 function renderRadicals(){
  const groups=C.radicalGroups(data,curriculum,grade);
  if(radicalFilter&&!groups.some(g=>g.radical===radicalFilter))radicalFilter="";
  $("radicalScope").textContent=(data?.complete?"全件":"読込済み筆順のみ")+"の一般・伝統部首（KanjiVG分類）。異なる辞典では分類が異なる場合があります。";
  const buttons=[{radical:"",kanji:[],label:"すべて"},...groups].map(g=>{
   const b=node("button",g.label??g.radical+" "+g.kanji.length+"字");b.type="button";b.dataset.radical=g.radical;b.setAttribute("aria-pressed",String(g.radical===radicalFilter));
   b.addEventListener("click",()=>{radicalFilter=g.radical;page=0;choices();});return b;
  });
  $("radicalFilters").replaceChildren(...buttons);
 }
 function practicePrint(){
  const r=record();if(!r)return;
  stop();const sheet=$("practicePrint"),heading=node("h1","漢字の書き順・練習"),meta=node("p","小学"+r.grade+"年　"+selected+"　"+r.strokeCount+"画　　名前：________________");
  const sequence=node("div","","print-sequence");
  for(let i=1;i<=r.strokeCount;i++){
   const cell=node("div","","print-step");cell.append(diagram(r,i,"print-diagram"),node("span",i+"画目"));sequence.append(cell);
  }
  const grid=node("div","","print-grid");
  for(let i=0;i<8;i++){
   const cell=node("div","","print-cell");
   if(i<2){const svg=diagram(r,r.strokeCount,"trace-diagram");for(const p of svg.querySelectorAll("path"))p.setAttribute("stroke","#adb5bd");cell.append(svg);}
   grid.append(cell);
  }
  const words=C.examples(builtins,selected,r.grade,gradeOf).slice(0,3);
  sheet.replaceChildren(heading,meta,node("h2","書き順をたしかめよう"),sequence,node("h2","なぞってから、自分で書こう"),grid,node("p",words.map(w=>w.word+"（"+w.reading+"）").join("　")),node("p","筆順図：KanjiVG © Ulrich Apel and contributors / r20250816 / CC BY-SA 3.0 / https://kanjivg.tagaini.net/（抽出・再構成）","print-credit"));
  sheet.hidden=false;window.print();
 }
 function choose(k){
  if(!curriculum.has(k))return;
  stop();selected=k;position=0;wordLimit=WORD_PAGE;wordScope="known";const r=record();
  $("study").hidden=false;$("selectedKanji").textContent=k;$("gradeLabel").textContent="小学"+curriculum.get(k)+"年の配当漢字";
  $("strokePanel").hidden=!r;$("strokeUnavailable").hidden=!!r;$("strokeCount").textContent=r?r.strokeCount+"画":"画数：データ未読込";
  const radicals=r?[...new Set(r.radicals.filter(x=>x.kind==="general"||x.kind.includes("tradit")).map(x=>x.original&&x.original!==x.element?x.element+"（"+x.original+"）":x.element))]:[];
  $("radical").textContent=radicals.length?"部首（参考）："+radicals.join("・"):"部首情報：データ未読込";
  $("sourceLink").hidden=!r;
  $("printPractice").hidden=!r;$("sameRadical").hidden=!C.radicalKeys(r).length;
  $("sourceLink").href="https://github.com/KanjiVG/kanjivg/blob/r20250816/kanji/"+k.codePointAt(0).toString(16).padStart(5,"0")+".svg";
  for(const b of $("kanjiList").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.kanji===k));
  render();renderWords();renderCompare();
 }
 function choices(){
  stop();renderRadicals();const keys=C.catalogue(curriculum,grade,$("query").value).filter(k=>!radicalFilter||C.radicalKeys(data?.characters[k]).includes(radicalFilter)),last=Math.max(0,Math.ceil(keys.length/PAGE)-1);
  page=Math.min(Math.max(0,page),last);
  const shown=keys.slice(page*PAGE,(page+1)*PAGE);
  $("kanjiList").replaceChildren(...shown.map(k=>{const b=document.createElement("button");b.type="button";b.textContent=k;b.dataset.kanji=k;b.dataset.ready=String(!!data?.characters[k]);b.setAttribute("aria-pressed",String(k===selected));b.setAttribute("aria-label",k+(data?.characters[k]?"、筆順あり":"、筆順未読込"));b.addEventListener("click",()=>choose(k));return b;}));
  $("empty").hidden=keys.length!==0;
  $("listCount").textContent=keys.length+"字（点線は筆順データ未読込）";
  $("pageLabel").textContent=(keys.length?page+1:0)+" / "+(keys.length?last+1:0);
  $("pagePrev").disabled=page===0;$("pageNext").disabled=page>=last;
  if(!shown.length){selected="";$("study").hidden=true;$("wordPanel").hidden=true;$("comparePanel").hidden=true;return;}
  choose(shown.includes(selected)?selected:shown[0]);
 }
 function setGrade(g){
  grade=g;page=0;radicalFilter="";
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
 $("sameRadical").addEventListener("click",()=>{const key=C.radicalKeys(record())[0];if(!key)return;$("query").value="";setGrade(0);radicalFilter=key;page=0;$("radicalOptions").open=true;choices();$("radicalOptions").scrollIntoView({block:"start"});});
 $("printPractice").addEventListener("click",practicePrint);
 window.addEventListener("afterprint",()=>{$("practicePrint").hidden=true;});
 $("pagePrev").addEventListener("click",()=>{page--;choices();});$("pageNext").addEventListener("click",()=>{page++;choices();});
 $("knownWords").addEventListener("click",()=>{wordScope="known";wordLimit=WORD_PAGE;renderWords();});
 $("allWords").addEventListener("click",()=>{wordScope="all";wordLimit=WORD_PAGE;renderWords();});
 $("moreWords").addEventListener("click",()=>{wordLimit+=WORD_PAGE;renderWords();});
 const change=delta=>{const r=record();if(!r)return;stop();position=C.step(r,position,delta);render();};
 $("prev").addEventListener("click",()=>change(-1));$("next").addEventListener("click",()=>change(1));$("reset").addEventListener("click",()=>change(-100));$("all").addEventListener("click",()=>change(100));
 $("play").addEventListener("click",()=>{const r=record();if(!r)return;if(timer!==null){stop();return;}if(position===r.strokeCount)position=0;render();$("play").textContent="停止";timer=setInterval(()=>{position=C.step(r,position,1);render();if(position===r.strokeCount)stop();},650);});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
 $("fullData").addEventListener("change",async e=>{
  const input=e.currentTarget,f=input.files?.[0],msg=$("importStatus");
  if(!f||importBusy)return;
  importBusy=true;input.disabled=true;msg.dataset.state="loading";msg.textContent="ファイルを検証しています。";
  try{
   if(f.size>3000000)throw Error("ファイルが大きすぎます。");
   const bytes=await f.arrayBuffer();
   if(!globalThis.crypto?.subtle)throw Error("HTTPSまたはlocalhostで開いてください。");
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
   if(digest!==fullHash)throw Error("検証済みの全件JSONと一致しません。");
   const next=C.validate(JSON.parse(new TextDecoder().decode(bytes)),curriculum);
   if(!next.complete)throw Error("全件データではありません。");
   stop();data=next;status();choices();msg.dataset.state="success";msg.textContent="全1,026字の筆順を読み込みました。";
  }catch(error){msg.dataset.state="error";msg.textContent="読込失敗："+error.message;}
  finally{input.value="";input.disabled=false;importBusy=false;}
 });
 const requested=Array.from(new URLSearchParams(location.search).get("kanji")||"").filter(k=>curriculum.has(k)).slice(0,100).join("");
 if(requested){$("query").value=requested;grade=0;}
 try{const res=await fetch("./data/kanjivg/strokes.json",{cache:"no-cache"});if(!res.ok)throw Error("取得できません");data=C.validate(await res.json(),curriculum);}catch{}
 status();setGrade(grade);
})();
