"use strict";
(async()=>{
 const $=id=>document.getElementById(id),C=KanjiStudyCore,ns="http://www.w3.org/2000/svg",PAGE=80,WORD_PAGE=8;
 const components=KanjiComponents.mount({onNavigate:k=>{setSearchMode("kanji",false);$("query").value=k;setGrade(0);$("selectedKanji").scrollIntoView({block:"start"});}});
 const writing=KanjiWriting.mount();
 const endings=KanjiEndings.mount({onNavigate:(k,n)=>{stop();setSearchMode("kanji",false);$("query").value=k;setGrade(0);position=C.step(record(),0,n);render();$("strokePanel").scrollIntoView({block:"start"});$("directionToggle").focus({preventScroll:true});}});
 const curriculum=gradeMap,fullHash="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
 const origins=KanjiOrigins.mount({curriculum,onNavigate:k=>{stop();setSearchMode("kanji",false);$("query").value=k;setGrade(0);$("strokePanel").scrollIntoView({block:"start"});}});
 const requestedGrade=new URLSearchParams(location.search).get("grade");
 let data=null,grade=/^[1-6]$/.test(requestedGrade||"")?Number(requestedGrade):1,selected="",position=0,timer=null,page=0,wordLimit=WORD_PAGE,wordScope="known",radicalFilter="",importBusy=false,printMode="student",printTone="color",printSize="auto";
 let searchMode="kanji",wordMode="study",currentKeys=[],revealedWords=new Set(),readingData=null;
 let batchItems=[],batchMode="student",batchTone="color",showDirection=true,compareGrade=grade;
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
  if(showDirection&&position>0)KanjiDirection.add(svg,r.strokes[position-1].d,{strokeNumber:position});
  if(showDirection&&KanjiEndings.examples(selected,r).some(v=>v.stroke===position))KanjiEndings.marker(svg,r.strokes[position-1].d);
  $("directionToggle").setAttribute("aria-pressed",String(showDirection));$("directionLegend").hidden=!showDirection;
  svg.setAttribute("aria-label",selected+"の筆順："+position+"画目まで表示"+(showDirection&&position>0?"、書き始めと方向の目印あり":""));
  $("stepText").textContent=position===0?"まだ書いていません（0 / "+r.strokeCount+"画）":position+" / "+r.strokeCount+"画"+(position===r.strokeCount?"　完成！":"");
  $("prev").disabled=position===0;$("next").disabled=position===r.strokeCount;$("reset").disabled=position===0;
  $("all").disabled=position===r.strokeCount;
 }
 function renderReadings(){
  const r=readingData?.characters[selected];$("readingCards").hidden=!r;
  $("readingStatus").textContent=r?"常用漢字表の読み（学校段階は未分類）":"音訓データは未読込です。原典で確認できます。";
  for(const [id,values] of [["onReadings",r?.on],["kunReadings",r?.kun]]){
   $(id).replaceChildren(...(values?.length?values.map(v=>{
    const b=node("button",v);b.type="button";b.dataset.singleReading=v;b.setAttribute("aria-label",v+"と読む教育漢字をさがす");
    b.addEventListener("click",()=>{setSearchMode("reading",false);$("query").value=v;setGrade(0);$("query").focus();});return b;
   }):[node("span","本表に掲載なし","note")]));
  }
 }
 function renderWords(){
  if(!selected){$("wordPanel").hidden=true;return;}
  $("wordPanel").hidden=false;
  const g=wordScope==="known"?curriculum.get(selected):7,words=C.examples(builtins,selected,g,gradeOf);
  $("knownWords").setAttribute("aria-pressed",String(wordScope==="known"));$("allWords").setAttribute("aria-pressed",String(wordScope==="all"));
  for(const [id,mode] of [["wordStudy","study"],["wordRecallReading","reading"],["wordRecallMeaning","meaning"]])$(id).setAttribute("aria-pressed",String(wordMode===mode));
  $("wordModeHint").textContent=wordMode==="reading"?"ことばを声に出して読み、答えを開いて確かめよう。":wordMode==="meaning"?"ことばの意味を考えてから、説明を開いて確かめよう。":"読み・意味・例文を見て、ことばの使い方を確かめよう。";
  $("wordCount").textContent=words.length+"語（"+Math.min(words.length,wordLimit)+"語表示）";
  $("wordList").replaceChildren(...words.slice(0,wordLimit).map(w=>{
   const card=node("article","","word-card");
   card.append(node("p",w.subject,"subject"),node("h3",w.word));
   if(wordMode==="meaning")card.append(node("p",w.reading,"reading"));
   const answer=node("div","","word-answer");
   if(wordMode!=="meaning")answer.append(node("p",w.reading,"reading"));
   answer.append(node("p",w.meaning,"word-meaning"));
   if(w.example)answer.append(node("p",w.example,"example"));
   if(wordMode!=="study"){
    const button=node("button","","answer-toggle");button.type="button";
    const key=w.id??w.word+"/"+w.reading;
    const sync=()=>{const open=revealedWords.has(key);answer.hidden=!open;button.textContent=open?"答えをかくす":"答えを見る";button.setAttribute("aria-expanded",String(open));button.setAttribute("aria-label",w.word+"の"+(open?"答えをかくす":"答えを見る"));};
    button.addEventListener("click",()=>{if(revealedWords.has(key))revealedWords.delete(key);else revealedWords.add(key);sync();});sync();card.append(button);
   }
   card.append(answer);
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
 function comparisonStyle(svg,focus=null,tone="color"){
  const selected=new Set(focus??[]);
  for(const [i,p] of Array.from(svg.querySelectorAll("path")).entries()){
   const emphasis=focus!==null&&selected.has(i+1);
   p.setAttribute("stroke",emphasis?(tone==="mono"?"#111111":"#17648e"):focus!==null&&selected.size?(tone==="mono"?"#b0b0b0":"#aab5be"):(tone==="mono"?"#222222":"#23364c"));
   p.setAttribute("stroke-width",emphasis?"5.5":"3.2");
   p.dataset.compareFocus=String(emphasis);
  }
 }
 function renderCompare(){
  const groups=C.comparisonFor(selected,curriculum);$("comparePanel").hidden=!groups.length;
  $("compareList").replaceChildren(...groups.map(g=>{
   const block=node("div","","compare-group"),cards=node("div","","compare-cards");
   const title=node("p","見るポイント："+g.category,"compare-category");
   const prompt=node("p",g.prompt,"compare-prompt"),answer=node("p",g.hint,"compare-answer");
   answer.hidden=true;
   const toggle=node("button","答えと注目する画を見る","compare-toggle");toggle.type="button";toggle.setAttribute("aria-expanded","false");
   const views=[];
   for(const k of g.kanji){
    const r=data?.characters[k],card=node("div","","compare-card"),button=node("button",k);
    button.type="button";button.dataset.compare=k;button.setAttribute("aria-label",k+"の図鑑を開く");
    button.addEventListener("click",()=>{setSearchMode("kanji",false);radicalFilter="";$("query").value=k;setGrade(0);});
    card.append(button,node("p","小学"+curriculum.get(k)+"年"+(r?"・"+r.strokeCount+"画":"・筆順未読込"),"note"));
    if(r){
     const svg=diagram(r,r.strokeCount,"compare-diagram"),focus=g.focus[k],caption=node("p",focus.length?"注目："+focus.join("・")+"画目":"注目する追加の画なし","compare-focus");
     comparisonStyle(svg);caption.hidden=true;card.append(svg,caption);views.push({svg,focus,caption});
    }
    cards.append(card);
   }
   toggle.addEventListener("click",()=>{
    const revealed=toggle.getAttribute("aria-expanded")!=="true";
    toggle.setAttribute("aria-expanded",String(revealed));toggle.textContent=revealed?"答えをかくす":"答えと注目する画を見る";
    answer.hidden=!revealed;block.dataset.revealed=String(revealed);
    for(const v of views){comparisonStyle(v.svg,revealed?v.focus:null);v.caption.hidden=!revealed;}
   });
   block.append(title,prompt,cards,toggle,answer);return block;
  }));
 }
 function renderComparisonCatalogue(){
  const groups=C.comparisonCatalogue(curriculum,compareGrade);
  $("compareCatalogueCount").textContent=(compareGrade?compareGrade+"年生で全字がそろう比較教材":"全学年の比較教材")+"："+groups.length+"組";
  for(const b of $("compareGradeChoices").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.compareGrade)===compareGrade));
  const available=g=>g.kanji.every(k=>!!data?.characters[k]);
  $("compareCatalogueList").replaceChildren(...groups.map(g=>{
   const card=node("article","","compare-catalogue-card");card.dataset.comparisonId=g.id;
   card.append(node("p",g.category+"・"+g.grade+"年","compare-category"));
   const chars=node("div","","compare-catalogue-glyphs");
   for(const k of g.kanji){
    const cell=node("div","","compare-catalogue-glyph"),r=data?.characters[k];
    if(r){const svg=diagram(r,r.strokeCount,"catalogue-mini-diagram");comparisonStyle(svg);cell.append(svg);}
    cell.append(node("strong",k),node("span",curriculum.get(k)+"年","note"));chars.append(cell);
   }
   card.append(chars,node("p",g.prompt,"compare-catalogue-prompt"));
   const actions=node("div","","compare-catalogue-actions"),view=node("button","見比べる"),add=node("button",g.representative+"のワークを追加");
   view.type=add.type="button";view.dataset.catalogueAction="view";add.dataset.catalogueAction="add";add.disabled=!available(g);
   view.setAttribute("aria-label",g.kanji.join("・")+"を見比べる");add.setAttribute("aria-label",g.kanji.join("・")+"の比較つき書き順ワークを追加（代表字："+g.representative+"）");
   view.addEventListener("click",()=>{setSearchMode("kanji",false);$("query").value=g.representative;setGrade(0);$("comparePanel").scrollIntoView({block:"start"});$("comparePanel").querySelector(".compare-toggle")?.focus({preventScroll:true});});
   add.addEventListener("click",()=>catalogueAdd([g]));actions.append(view,add);card.append(actions);return card;
  }));
  $("compareCatalogueAddAll").disabled=!groups.length||groups.length>12||groups.some(g=>!available(g));
  if(!groups.length)$("compareCatalogueList").append(node("p","この学年で新しくそろう比較教材はありません。","note"));
 }
 function catalogueAdd(groups){
  if(!groups.length||groups.some(g=>!g.kanji.every(k=>data?.characters[k])))return;
  // Skip an entire comparison group when any of its characters is already queued.
  const newGroups=groups.filter(g=>!g.kanji.some(k=>batchItems.includes(k)));
  if(!newGroups.length){$("compareCatalogueStatus").textContent="この比較教材はすでに印刷リストにあります。";return;}
  const ok=addToBatch(newGroups.map(g=>g.representative).join(""));
  $("compareCatalogueStatus").textContent=ok?newGroups.length+"組の比較つき書き順ワークを追加しました。印刷リストで順番・解説を設定できます。":$("batchMessage").textContent;
  if(ok)$("batchPanel").open=true;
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
 function practicePages(k,mode,tone,sizeSetting){
  const r=data?.characters[k];if(!r)return [];
  const size=sizeSetting==="large"||sizeSetting==="auto"&&r.grade<=2?"large":"standard";
  const id="B48-STROKE-"+k.codePointAt(0).toString(16).padStart(5,"0").toUpperCase(),credit="筆順図：KanjiVG © Ulrich Apel and contributors / r20250816 / CC BY-SA 3.0 / https://kanjivg.tagaini.net/（抽出・再構成）";
  const words=C.examples(builtins,k,r.grade,gradeOf).slice(0,3);
  const comparison=C.comparisonFor(k,curriculum).find(g=>g.kanji.every(v=>data?.characters[v]));
  function sheetPage(title,kind){
   const p=node("article","","worksheet-page");
   p.dataset.kind=kind;p.dataset.worksheetId=id;p.dataset.worksheetKanji=k;
   const hd=node("div","","worksheet-head");
   hd.append(node("p","ことばのたね　｜　漢字ミニ図鑑　｜　"+id,"worksheet-brand"),node("h1",title),node("p","小学"+r.grade+"年　"+k+"　"+r.strokeCount+"画"+(kind==="student"?"　　名前：________________":"　　指導・確認用"),"worksheet-meta"));
   p.append(hd);
   return p;
  }
  function fullDiagram(k,focus=null){
   const v=data.characters[k],box=node("div","","worksheet-glyph");
   const svg=diagram(v,v.strokeCount,"worksheet-full");
   comparisonStyle(svg,focus,tone);
   box.append(svg,node("p",k));return box;
  }
  function section(n,title,desc){
   const el=node("section","","worksheet-section"),head=node("h2",n+"　"+title);
   el.append(head);if(desc)el.append(node("p",desc,"worksheet-instruction"));return el;
  }
  const student=sheetPage("漢字の形・書き順ワーク","student");
  student.dataset.size=size;
  const endingExamples=KanjiEndings.examples(k,r);
  const observe=section("1","書き順をたしかめよう","太い線が今書く画。○から始め、矢印の向きへ（短い画は丸印のみの場合あり）。");
  const sequence=node("div","","print-sequence");
  for(let i=1;i<=r.strokeCount;i++){
   const cell=node("div","","print-step"),svg=diagram(r,i,"print-diagram");
   for(const [j,p] of Array.from(svg.querySelectorAll("path")).entries()){
    p.setAttribute("stroke",j===i-1?(tone==="mono"?"#111111":"#b64b23"):j<i-1?"#555555":"#d0d0d0");
    p.setAttribute("stroke-width",j===i-1?"5":"2.8");
   }
   KanjiDirection.add(svg,r.strokes[i-1].d,{tone,strokeNumber:i});
   if(endingExamples.some(v=>v.stroke===i))KanjiEndings.marker(svg,r.strokes[i-1].d,tone);
   cell.append(svg,node("span",i+"画目"));sequence.append(cell);
  }
  observe.append(sequence);
  if(endingExamples.length)observe.append(node("p","□は終わりの位置。この手本の終筆："+endingExamples.map(v=>v.stroke+"画目 "+v.label).join("／"),"ending-print-note"));
  student.append(observe);
  const write=section("2","なぞって、自分で書こう","最初の2マスはなぞり書き。あとの6マスは自分で書こう。");
  const grid=node("div","","print-grid");
  for(let i=0;i<8;i++){
   const cell=node("div","","print-cell");
   if(i<2){const svg=diagram(r,r.strokeCount,"trace-diagram");for(const p of svg.querySelectorAll("path")){p.setAttribute("stroke","#999999");p.setAttribute("stroke-width","3.2");}cell.append(svg);}
   cell.dataset.task=i<2?"trace":"independent";grid.append(cell);
  }
  write.append(grid);student.append(write);
  const think=section("3","形のちがい・気づきを書こう",comparison?comparison.prompt+" 違う部分に丸をつけて、気づきを書こう。":"自分の字と見本を比べよう。次に書くとき気をつけたいところを一つ書こう。");
  if(comparison){const row=node("div","","worksheet-comparison");for(const k of comparison.kanji)row.append(fullDiagram(k));think.append(row);}
  const lines=node("div","","worksheet-response");lines.append(node("div",""),node("div",""));think.append(lines);student.append(think);
  student.append(node("p",words.length?"ことば： "+words.map(w=>w.word+"（"+w.reading+"）").join("　"):"ことば： この字を使う言葉を考えよう。","worksheet-words"),node("p",credit,"print-credit"));
  const pages=[student];
  if(mode==="both"){
   const teacher=sheetPage("漢字の形・書き順　解説","answer");
   const check=section("1","形と筆順の確認","画数は "+r.strokeCount+" 画。○は始点、矢印は途中の進行方向。最初と最後の画を確認します。");
   const pair=node("div","","worksheet-comparison");
   for(const [n,label] of [[1,"最初の画"],[r.strokeCount,"最後の画"]]){
    const item=node("div","","worksheet-glyph"),svg=diagram(r,n,"worksheet-full");
    for(const [j,p] of Array.from(svg.querySelectorAll("path")).entries()){p.setAttribute("stroke",j===n-1?(tone==="mono"?"#111111":"#b64b23"):j<n-1?"#555555":"#d0d0d0");p.setAttribute("stroke-width",j===n-1?"5":"2.8");}
    KanjiDirection.add(svg,r.strokes[n-1].d,{tone,strokeNumber:n});
    item.append(svg,node("p",n+"画目（"+(label==="最初の画"?"最初":"最後")+"）"));pair.append(item);
   }
   check.append(pair,node("p","部首（参考）："+(C.radicalKeys(r).join("・")||"資料上の分類なし")));teacher.append(check);
   const feedback=section("2","書き方を確かめる視点","なぞり書きと自力で書いた字を別々に見ます。画の交わり、長さ、中心からの位置を見本と比べます。できない理由は一つに決めつけません。");
   feedback.append(node("p","支援例：一画ずつ見本を指でなぞる → 手本を見ながら書く → 手本を隠して書く。","worksheet-tip"));
   if(endingExamples.length)feedback.append(node("p","終筆の観察："+endingExamples.map(v=>v.stroke+"画目 "+v.label).join("／")+"。"+(KanjiEndings.variation(k)||"手本を観察する練習例です。細かな字形差だけで誤字と判断しません。"),"ending-print-note"));
   teacher.append(feedback);
   const contrast=section("3","観察の答え・解説",comparison?comparison.hint:"記述例：横画の長さや、画が交わる場所を見本と比べる。自分の字をもとにした妥当な気づきを認めます。");
   if(comparison){const row=node("div","","worksheet-comparison");for(const k of comparison.kanji)row.append(fullDiagram(k,comparison.focus[k]));contrast.append(row,node("p","太い画が注目する部分です。追加の画がない字は全体を示します。","comparison-print-note"));}
   teacher.append(contrast);
   const language=section("4","別の言葉で使う","熟語全体の読みと意味を確認し、別の例文でも使えるか確かめましょう。");
   for(const w of words){const item=node("div","","worksheet-word-answer");item.append(node("strong",w.word+"（"+w.reading+"）"),node("p",w.meaning));if(w.example)item.append(node("p",w.example));language.append(item);}
   if(!words.length)language.append(node("p","教材語彙は未登録です。辞書や教科書で確認してください。"));
   teacher.append(language,node("p",credit,"print-credit"));pages.push(teacher);
  }
  return pages;
 }
 function showPrint(pages,tone){
  if(!pages.length)return;
  stop();const sheet=$("practicePrint");sheet.dataset.tone=tone;sheet.replaceChildren(...pages);sheet.hidden=false;window.print();
 }
 KanjiOriginWork.mount({getData:()=>origins.snapshot(),onPrint:(pages,tone)=>{if(!$("practicePrint").hidden)return false;showPrint(pages,tone);return true;}});
 function practicePrint(){showPrint(practicePages(selected,printMode,printTone,printSize),printTone);}
 function renderBatch(focus=null){
  $("batchSummary").textContent=batchItems.length+"字選択中";
  $("batchPageCount").textContent=batchItems.length*(batchMode==="both"?2:1)+"ページ予定（児童用"+batchItems.length+"・解説"+(batchMode==="both"?batchItems.length:0)+"）";
  $("batchPrint").disabled=!batchItems.length||batchItems.some(k=>!data?.characters[k]);
  $("batchClear").disabled=!batchItems.length;
  for(const [id,v] of [["batchStudent","student"],["batchBoth","both"]])$(id).setAttribute("aria-pressed",String(batchMode===v));
  for(const [id,v] of [["batchColor","color"],["batchMono","mono"]])$(id).setAttribute("aria-pressed",String(batchTone===v));
  $("batchList").replaceChildren(...batchItems.map((k,i)=>{
   const row=node("div","","batch-item");row.dataset.batchKanji=k;
   const name=node("div","","batch-name");name.append(node("strong",(i+1)+". "+k),node("span",curriculum.get(k)+"年・"+(data?.characters[k]?.strokeCount??"?")+"画","note"));row.append(name);
   for(const [action,label,disabled] of [["up","前へ",i===0],["down","後ろへ",i===batchItems.length-1],["remove","外す",false]]){
    const b=node("button",label);b.type="button";b.dataset.batchAction=action;b.disabled=disabled;b.setAttribute("aria-label",k+"を"+(action==="up"?"前へ移動":action==="down"?"後ろへ移動":"選択から外す"));
    b.addEventListener("click",()=>{if(action==="remove")batchItems=batchItems.filter(v=>v!==k);else batchItems=C.moveBatch(batchItems,i,action==="up"?-1:1);$("batchMessage").textContent=action==="remove"?k+"を外しました。":"順番を変更しました。";renderBatch(action==="remove"?null:{k,action});if(action==="remove")$("batchInput").focus();});row.append(b);
   }
   return row;
  }));
  if(!batchItems.length)$("batchList").append(node("p","漢字を追加すると、ここに印刷順が表示されます。","note"));
  if(focus){const row=[...$("batchList").children].find(e=>e.dataset.batchKanji===focus.k);const b=row?.querySelector('[data-batch-action="'+focus.action+'"]');(b&&!b.disabled?b:row?.querySelector('[data-batch-action="remove"]'))?.focus();}
 }
 function addToBatch(input){
  const result=C.addBatch(input,batchItems,curriculum,data);$("batchMessage").textContent=result.ok?(result.added?result.added+"字追加しました。":"すでに選択されています。"):result.reason;
  if(result.ok){batchItems=result.items;renderBatch();}return result.ok;
 }
 function printBatch(){
  if(!batchItems.length||batchItems.some(k=>!data?.characters[k]))return;
  const pages=batchItems.flatMap(k=>practicePages(k,batchMode,batchTone,"auto"));
  showPrint([...pages.filter(p=>p.dataset.kind==="student"),...pages.filter(p=>p.dataset.kind==="answer")],batchTone);
 }
 function choose(k){
  if(!curriculum.has(k))return;
  stop();selected=k;position=0;wordLimit=WORD_PAGE;wordScope="known";revealedWords.clear();const r=record();
  $("study").hidden=false;$("selectedKanji").textContent=k;$("gradeLabel").textContent="小学"+curriculum.get(k)+"年の配当漢字";
  $("strokePanel").hidden=!r;$("strokeUnavailable").hidden=!!r;$("strokeCount").textContent=r?r.strokeCount+"画":"画数：データ未読込";
  const radicals=r?[...new Set(r.radicals.filter(x=>x.kind==="general"||x.kind.includes("tradit")).map(x=>x.original&&x.original!==x.element?x.element+"（"+x.original+"）":x.element))]:[];
  $("radical").textContent=radicals.length?"部首（参考）："+radicals.join("・"):"部首情報：データ未読込";
  $("sourceLink").hidden=!r;
  $("practiceOptions").hidden=!r;$("sameRadical").hidden=!C.radicalKeys(r).length;
  updatePrintSize();
  $("sourceLink").href="https://github.com/KanjiVG/kanjivg/blob/r20250816/kanji/"+k.codePointAt(0).toString(16).padStart(5,"0")+".svg";
  for(const b of $("kanjiList").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.kanji===k));
  updateStudyNav();render();renderReadings();renderWords();renderCompare();components.select(k);writing.select(k,r);endings.select(k,data);origins.select(k,data);
 }
 function updateStudyNav(){
  const index=currentKeys.indexOf(selected);$("studyIndex").textContent=index<0?"":(index+1)+" / "+currentKeys.length+"字";
  $("previousKanji").disabled=index<=0;$("nextKanji").disabled=index<0||index===currentKeys.length-1;
 }
 function moveKanji(delta){const index=currentKeys.indexOf(selected)+delta,k=currentKeys[index];if(!k)return;page=Math.floor(index/PAGE);choices(k);}
 function setSearchMode(mode,refresh=true){
  if(mode==="reading"&&!readingData)return;
  searchMode=mode;
  for(const [id,key] of [["searchKanji","kanji"],["searchWords","word"],["searchReadings","reading"]])$(id).setAttribute("aria-pressed",String(mode===key));
  $("queryLabel").textContent=mode==="word"?"ことば・読みをさがす":mode==="reading"?"一字の音訓をさがす（完全一致）":"漢字をさがす";$("query").placeholder=mode==="word"?"例：うみ、かいがん":mode==="reading"?"例：カイ、うみ":"例：海";
  if(refresh){page=0;choices();}
 }
 function choices(preferred=""){
  stop();renderRadicals();const q=$("query").value,lookup=searchMode==="word"&&q.trim()?C.wordLookup(builtins,q,curriculum):null;
  const readingKeys=searchMode==="reading"&&q.trim()?C.readingLookup(readingData,q):null;
  const keys=C.catalogue(curriculum,grade,searchMode==="kanji"?q:"").filter(k=>(!lookup||lookup.keys.has(k))&&(!readingKeys||readingKeys.has(k))&&(!radicalFilter||C.radicalKeys(data?.characters[k]).includes(radicalFilter))),last=Math.max(0,Math.ceil(keys.length/PAGE)-1);
  currentKeys=keys;$("wordSearchResults").hidden=searchMode==="kanji";
  const eligible=lookup?lookup.matches.filter(w=>Array.from(w.w).some(k=>keys.includes(k))):[];
  $("lookupHint").textContent=lookup?"該当する教材語："+eligible.length+"語。この言葉に含まれる漢字を表示します（一字の音訓ではありません）。":"ことば全体の読みから探します。ひらがな・カタカナで入力できます。";
  $("lookupExamples").replaceChildren(...eligible.slice(0,6).map(w=>node("span",w.w+"（"+w.r+"）")));
  if(searchMode==="reading")$("lookupHint").textContent=q.trim()?"常用漢字表の一字の音訓と完全一致："+keys.length+"字（学校段階は未分類）。":"音・訓の読みを入力してください。熟語全体の読みは「ことば・読みでさがす」を使います。";
  page=Math.min(Math.max(0,page),last);
  const shown=keys.slice(page*PAGE,(page+1)*PAGE);
  $("kanjiList").replaceChildren(...shown.map(k=>{const b=document.createElement("button");b.type="button";b.textContent=k;b.dataset.kanji=k;b.dataset.ready=String(!!data?.characters[k]);b.setAttribute("aria-pressed",String(k===selected));b.setAttribute("aria-label",k+(data?.characters[k]?"、筆順あり":"、筆順未読込"));b.addEventListener("click",()=>choose(k));return b;}));
  $("empty").hidden=keys.length!==0;
  $("listCount").textContent=keys.length+"字（点線は筆順データ未読込）";
  $("pageLabel").textContent=(keys.length?page+1:0)+" / "+(keys.length?last+1:0);
  $("pagePrev").disabled=page===0;$("pageNext").disabled=page>=last;
  if(!shown.length){selected="";$("study").hidden=true;$("wordPanel").hidden=true;$("comparePanel").hidden=true;components.select("");writing.select("",null);endings.select("",data);origins.select("",data);return;}
  choose(shown.includes(preferred)?preferred:shown.includes(selected)?selected:shown[0]);
 }
 function setGrade(g){
  grade=g;page=0;radicalFilter="";
  const backGrade=g||curriculum.get(selected)||1;
  $("libraryHome").href="./kanji-home.html?grade="+backGrade;
  $("libraryBasic").href="./kanji-study.html?grade="+backGrade;
  for(const b of $("grades").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.grade)===grade));
  choices();
 }
 function status(){
  const count=Object.keys(data?.characters??{}).length;
  $("dataStatus").textContent="教育漢字 1,026字 ｜ 筆順 "+count.toLocaleString("ja-JP")+" / 1,026字"+(data?.complete?"（全件）":"（一部データ）");
  $("dataOptions").hidden=!!data?.complete;components.setData(data);renderBatch();renderComparisonCatalogue();
 }
 for(let g=0;g<=6;g++){
  const b=document.createElement("button");b.type="button";b.textContent=g?g+"年":"すべて";b.dataset.grade=String(g);b.setAttribute("aria-pressed",String(g===grade));
  b.addEventListener("click",()=>setGrade(g));$("grades").append(b);
 }
 $("searchKanji").addEventListener("click",()=>setSearchMode("kanji"));$("searchWords").addEventListener("click",()=>setSearchMode("word"));$("searchReadings").addEventListener("click",()=>setSearchMode("reading"));
 $("previousKanji").addEventListener("click",()=>moveKanji(-1));$("nextKanji").addEventListener("click",()=>moveKanji(1));
 $("query").addEventListener("input",()=>{page=0;choices();});
 $("sameRadical").addEventListener("click",()=>{const key=C.radicalKeys(record())[0];if(!key)return;setSearchMode("kanji",false);$("query").value="";setGrade(0);radicalFilter=key;page=0;$("radicalOptions").open=true;choices();$("radicalOptions").scrollIntoView({block:"start"});});
 const setPrintMode=v=>{printMode=v;$("practiceStudent").setAttribute("aria-pressed",String(v==="student"));$("practiceBoth").setAttribute("aria-pressed",String(v==="both"));};
 const setPrintTone=v=>{printTone=v;$("practiceColor").setAttribute("aria-pressed",String(v==="color"));$("practiceMono").setAttribute("aria-pressed",String(v==="mono"));};
 function updatePrintSize(){
  for(const [id,v] of [["practiceAutoSize","auto"],["practiceLarge","large"],["practiceStandard","standard"]])$(id).setAttribute("aria-pressed",String(printSize===v));
  const r=record(),large=printSize==="large"||printSize==="auto"&&r?.grade<=2;
  $("practiceSizeInfo").textContent=large?"28mmのマスを2段に配置します。":"21mmのマスを1段に配置します。";
 }
 for(const [id,v] of [["practiceAutoSize","auto"],["practiceLarge","large"],["practiceStandard","standard"]])$(id).addEventListener("click",()=>{printSize=v;updatePrintSize();});
 $("practiceStudent").addEventListener("click",()=>setPrintMode("student"));$("practiceBoth").addEventListener("click",()=>setPrintMode("both"));
 $("practiceColor").addEventListener("click",()=>setPrintTone("color"));$("practiceMono").addEventListener("click",()=>setPrintTone("mono"));
 $("printPractice").addEventListener("click",practicePrint);
 $("batchAdd").addEventListener("click",()=>{if(addToBatch($("batchInput").value))$("batchInput").value="";});
 $("batchInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();$("batchAdd").click();}});
 $("batchAddCurrent").addEventListener("click",()=>{if(selected)addToBatch(selected);$("batchPanel").open=true;$("batchPanel").scrollIntoView({block:"start"});});
 $("batchClear").addEventListener("click",()=>{batchItems=[];$("batchMessage").textContent="選択を解除しました。";renderBatch();});
 for(const [id,v] of [["batchStudent","student"],["batchBoth","both"]])$(id).addEventListener("click",()=>{batchMode=v;renderBatch();});
 for(const [id,v] of [["batchColor","color"],["batchMono","mono"]])$(id).addEventListener("click",()=>{batchTone=v;renderBatch();});
 $("batchPrint").addEventListener("click",printBatch);renderBatch();
 for(let g=0;g<=6;g++){const b=node("button",g?g+"年生":"全学年");b.type="button";b.dataset.compareGrade=String(g);b.setAttribute("aria-pressed",String(g===compareGrade));b.addEventListener("click",()=>{compareGrade=g;$("compareCatalogueStatus").textContent="";renderComparisonCatalogue();});$("compareGradeChoices").append(b);}
 $("compareCatalogueAddAll").addEventListener("click",()=>catalogueAdd(C.comparisonCatalogue(curriculum,compareGrade)));
 $("compareCatalogueOpenBatch").addEventListener("click",()=>{$("batchPanel").open=true;$("batchPanel").scrollIntoView({block:"start"});$("batchPanel").querySelector("summary")?.focus({preventScroll:true});});
 renderComparisonCatalogue();
 window.addEventListener("afterprint",()=>{$("practicePrint").hidden=true;});
 $("pagePrev").addEventListener("click",()=>{page--;choices();});$("pageNext").addEventListener("click",()=>{page++;choices();});
 $("knownWords").addEventListener("click",()=>{wordScope="known";wordLimit=WORD_PAGE;revealedWords.clear();renderWords();});
 $("allWords").addEventListener("click",()=>{wordScope="all";wordLimit=WORD_PAGE;revealedWords.clear();renderWords();});
 for(const [id,mode] of [["wordStudy","study"],["wordRecallReading","reading"],["wordRecallMeaning","meaning"]])$(id).addEventListener("click",()=>{wordMode=mode;revealedWords.clear();renderWords();});
 $("moreWords").addEventListener("click",()=>{wordLimit+=WORD_PAGE;renderWords();});
 const change=delta=>{const r=record();if(!r)return;stop();position=C.step(r,position,delta);render();};
 $("prev").addEventListener("click",()=>change(-1));$("next").addEventListener("click",()=>change(1));$("reset").addEventListener("click",()=>change(-100));$("all").addEventListener("click",()=>change(100));
 $("directionToggle").addEventListener("click",()=>{showDirection=!showDirection;render();});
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
 // Render stroke catalogue first; a missing readings file never blocks learning.
 status();setGrade(grade);
 try{
  const res=await fetch("./data/joyo/readings.json",{cache:"no-cache"});
  if(!res.ok)throw Error("音訓データなし");
  readingData=C.validateReadings(await res.json(),curriculum);
  $("searchReadings").disabled=false;
 }catch{readingData=null;}
 renderReadings();
})();
