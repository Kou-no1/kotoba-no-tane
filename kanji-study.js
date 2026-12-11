"use strict";
(async()=>{
 const $=id=>document.getElementById(id),C=KanjiStudyCore,ns="http://www.w3.org/2000/svg",PAGE=80,WORD_PAGE=8;
 const curriculum=gradeMap,fullHash="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
 const playbackDelays=Object.freeze({slow:1100,normal:650,fast:350});
 let playbackSpeed="normal";
 let data=null,grade=1,selected="",position=0,timer=null,page=0,wordLimit=WORD_PAGE,wordScope="known",radicalFilter="",importBusy=false,fetchBusy=false,printMode="student",printTone="color",printSize="auto",pack=[],visibleKeys=[];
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
 function worksheetPages(k){
  const r=data.characters[k];
  const size=printSize==="large"||printSize==="auto"&&r.grade<=2?"large":"standard";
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
  function fullDiagram(k){
   const v=data.characters[k],box=node("div","","worksheet-glyph");
   const svg=diagram(v,v.strokeCount,"worksheet-full");
   for(const p of svg.querySelectorAll("path")){p.setAttribute("stroke","#222222");p.setAttribute("stroke-width","3.2");}
   box.append(svg,node("p",k));return box;
  }
  function section(n,title,desc){
   const el=node("section","","worksheet-section"),head=node("h2",n+"　"+title);
   el.append(head);if(desc)el.append(node("p",desc,"worksheet-instruction"));return el;
  }
  const student=sheetPage("漢字の形・書き順ワーク","student");
  student.dataset.size=size;
  const observe=section("1","書き順をたしかめよう","太い線が、いま書く画です。番号の順に見て、指でなぞろう。");
  const sequence=node("div","","print-sequence");
  for(let i=1;i<=r.strokeCount;i++){
   const cell=node("div","","print-step"),svg=diagram(r,i,"print-diagram");
   for(const [j,p] of Array.from(svg.querySelectorAll("path")).entries()){
    p.setAttribute("stroke",j===i-1?(printTone==="mono"?"#111111":"#b64b23"):j<i-1?"#555555":"#d0d0d0");
    p.setAttribute("stroke-width",j===i-1?"5":"2.8");
   }
   cell.append(svg,node("span",i+"画目"));sequence.append(cell);
  }
  observe.append(sequence);student.append(observe);
  const write=section("2","なぞって、自分で書こう","最初の2マスはなぞり書き。あとの6マスは自分で書こう。");
  const grid=node("div","","print-grid");
  for(let i=0;i<8;i++){
   const cell=node("div","","print-cell");
   if(i<2){const svg=diagram(r,r.strokeCount,"trace-diagram");for(const p of svg.querySelectorAll("path")){p.setAttribute("stroke","#999999");p.setAttribute("stroke-width","3.2");}cell.append(svg);}
   cell.dataset.task=i<2?"trace":"independent";grid.append(cell);
  }
  write.append(grid);student.append(write);
  const think=section("3","形のちがい・気づきを書こう",comparison?"見本を見比べて、違う部分に丸をつけよう。違いを一つ書こう。":"自分の字と見本を比べよう。次に書くとき気をつけたいところを一つ書こう。");
  if(comparison){const row=node("div","","worksheet-comparison");for(const k of comparison.kanji)row.append(fullDiagram(k));think.append(row);}
  const lines=node("div","","worksheet-response");lines.append(node("div",""),node("div",""));think.append(lines);student.append(think);
  student.append(node("p",words.length?"ことば： "+words.map(w=>w.word+"（"+w.reading+"）").join("　"):"ことば： この字を使う言葉を考えよう。","worksheet-words"),node("p",credit,"print-credit"));
  const pages=[student];
  if(printMode==="both"){
   const teacher=sheetPage("漢字の形・書き順　解説","answer");
   const check=section("1","形と筆順の確認","画数は "+r.strokeCount+" 画。最初と最後の画を照らし合わせ、順序・向き・位置を確認します。");
   const pair=node("div","","worksheet-comparison");
   for(const [n,label] of [[1,"最初の画"],[r.strokeCount,"最後の画"]]){
    const item=node("div","","worksheet-glyph"),svg=diagram(r,n,"worksheet-full");
    for(const [j,p] of Array.from(svg.querySelectorAll("path")).entries()){p.setAttribute("stroke",j===n-1?(printTone==="mono"?"#111111":"#b64b23"):j<n-1?"#555555":"#d0d0d0");p.setAttribute("stroke-width",j===n-1?"5":"2.8");}
    item.append(svg,node("p",n+"画目（"+(label==="最初の画"?"最初":"最後")+"）"));pair.append(item);
   }
   check.append(pair,node("p","部首（参考）："+(C.radicalKeys(r).join("・")||"資料上の分類なし")));teacher.append(check);
   const feedback=section("2","書き方を確かめる視点","なぞり書きと自力で書いた字を別々に見ます。画の交わり、長さ、中心からの位置を見本と比べます。できない理由は一つに決めつけません。");
   feedback.append(node("p","支援例：一画ずつ見本を指でなぞる → 手本を見ながら書く → 手本を隠して書く。","worksheet-tip"));teacher.append(feedback);
   const contrast=section("3","観察の答え・解説",comparison?comparison.hint:"記述例：横画の長さや、画が交わる場所を見本と比べる。自分の字をもとにした妥当な気づきを認めます。");
   if(comparison){const row=node("div","","worksheet-comparison");for(const k of comparison.kanji)row.append(fullDiagram(k));contrast.append(row);}
   teacher.append(contrast);
   const language=section("4","別の言葉で使う","熟語全体の読みと意味を確認し、別の例文でも使えるか確かめましょう。");
   for(const w of words){const item=node("div","","worksheet-word-answer");item.append(node("strong",w.word+"（"+w.reading+"）"),node("p",w.meaning));if(w.example)item.append(node("p",w.example));language.append(item);}
   if(!words.length)language.append(node("p","教材語彙は未登録です。辞書や教科書で確認してください。"));
   teacher.append(language,node("p",credit,"print-credit"));pages.push(teacher);
  }
  return pages;
 }
 // Two separate practice sheets, followed by separate keys. Never show answers on student pages.
 function stagePages(plan){
  const pages=[],id="B48-STAGE-"+plan.keys.map(k=>k.codePointAt(0).toString(16).toUpperCase()).join("-");
  const gradeText="配当学年内の教材から出題";
  for(const [type,questions] of [["read",plan.read],["sentence",plan.sentence]]){
   for(const answer of (printMode==="both"?[false,true]:[false])){
    const p=node("article","","worksheet-page stage-worksheet"),kind=answer?"answer":"student";
    p.dataset.kind=kind;p.dataset.stage=type;p.dataset.worksheetId=id;
    const head=node("div","","worksheet-head"),title=type==="read"?"熟語の読みワーク":"文章で漢字を書こう";
    head.append(node("p","ことばのたね　｜　段階別学習パック　｜　"+id,"worksheet-brand"),
     node("h1",title+(answer?"　解説":"")),node("p",gradeText+(answer?"　指導・確認用":"　名前：________________"),"worksheet-meta"));
    p.append(head);
    const instructions=answer?"正答と意味を確認し、別の例文でも使えるか確かめよう。":type==="read"?"漢字の読みをひらがなで書こう。":"太い下線のカタカナを漢字に直そう。前のワークを閉じて、自分で書こう。";
    p.append(node("p",instructions,"worksheet-instruction"));
    const list=node("div","","stage-question-list");
    questions.forEach((q,i)=>{
     const row=node("div","","stage-question"),body=node("div","","stage-prompt"),num=node("strong",String(i+1)+".","stage-number");
     row.dataset.questionId=q.word.id;row.append(num);
     if(type==="sentence"){const prompt=node("p","","stage-sentence");for(const run of q.runs)prompt.append(node("span",run.text,run.focus?"stage-focus":""));body.append(prompt);}
     else body.append(node("p",q.prompt,"stage-read-word"));
     if(q.context)body.append(node("p",q.context,"stage-clue"));
     if(answer){
      const explanation=node("div","","stage-explanation");
      explanation.append(node("strong","答え："+q.answer,"stage-answer"),node("p",q.word.w+"（"+q.word.r+"）"),node("p",q.word.m||""));
      body.append(explanation);
     }else{
      const response=node("div","","stage-response");
      if(type==="read")response.append(node("div","","stage-reading-line"));
      else {const box=node("div","","stage-writing-cell");box.dataset.size=printSize==="large"||printSize==="auto"&&curriculum.get(q.answer)<=2?"large":"standard";response.append(box);}
      row.append(body,response);
     }
     if(answer)row.append(body);
     list.append(row);
    });
    p.append(list,node("p","語彙・例文：ことばのたね内蔵教材／出題エンジン共通。配当学年内の漢字を使用。","print-credit"));
    pages.push(p);
   }
  }
  return pages;
 }
 function printWorksheets(keys,staged=false){
  const plan=staged?C.stagedPlan(data,curriculum,keys,builtins,TestEngine,gradeOf):C.practicePlan(data,curriculum,keys);
  if(plan.error){$("packStatus").textContent=plan.error+"。選択はそのままです。";return;}
  stop();
  const pages=plan.keys.flatMap(worksheetPages),sheet=$("practicePrint");
  if(staged)pages.push(...stagePages(plan));
  // Keep the pupil's packet separate from the answer key when printing a group.
  pages.sort((a,b)=>Number(a.dataset.kind==="answer")-Number(b.dataset.kind==="answer"));
  sheet.dataset.tone=printTone;sheet.replaceChildren(...pages);
  sheet.hidden=false;window.print();
 }
 function practicePrint(){if(record())printWorksheets([selected]);}
 function renderPack(){
  $("packList").replaceChildren(...pack.map(k=>{
   const b=node("button",k+" ×","pack-chip");b.type="button";b.dataset.packRemove=k;b.setAttribute("aria-label",k+"を練習から外す");
   b.addEventListener("click",()=>{pack=pack.filter(v=>v!==k);renderPack();$("packStatus").textContent=k+"を外しました。";});return b;
  }));
  if(!pack.length)$("packList").append(node("span","まだ選んでいません。","note"));
  $("packClear").disabled=!pack.length;$("packPrint").disabled=!pack.length||!!C.practicePlan(data,curriculum,pack).error;
  $("packStages").disabled=$("packPrint").disabled;
  $("packAddCurrent").disabled=!record()||pack.includes(selected)||pack.length>=6;
  $("packAddCurrent").textContent=pack.includes(selected)?"追加済み":"まとめ練習に追加";
  $("packAddVisible").disabled=!visibleKeys.length;
  $("packSettings").textContent=pack.length+" / 6字　｜　筆順 "+pack.length*(printMode==="both"?2:1)+"ページ／段階別 "+(pack.length?(pack.length+2)*(printMode==="both"?2:1):0)+"ページ　｜　"+(printMode==="both"?"児童用＋解説":"児童用のみ")+"　｜　"+(printTone==="mono"?"白黒":"カラー")+"　｜　"+(printSize==="large"?"28mm":printSize==="standard"?"21mm":"学年に合わせる");
 }
 function addPack(keys){
  const next=[...new Set([...pack,...keys])],plan=C.practicePlan(data,curriculum,next);
  if(plan.error){$("packStatus").textContent=plan.error+"。現在の選択はそのままです。";return;}
  pack=plan.keys;renderPack();$("packStatus").textContent=pack.length+"字を選びました。";
 }
 function choose(k){
  if(!curriculum.has(k))return;
  stop();selected=k;position=0;wordLimit=WORD_PAGE;wordScope="known";const r=record();
  $("study").hidden=false;$("selectedKanji").textContent=k;$("gradeLabel").textContent="小学"+curriculum.get(k)+"年の配当漢字";
  $("strokePanel").hidden=!r;$("strokeUnavailable").hidden=!!r;$("strokeCount").textContent=r?r.strokeCount+"画":"画数：データ未読込";
  const radicals=r?[...new Set(r.radicals.filter(x=>x.kind==="general"||x.kind.includes("tradit")).map(x=>x.original&&x.original!==x.element?x.element+"（"+x.original+"）":x.element))]:[];
  $("radical").textContent=radicals.length?"部首（参考）："+radicals.join("・"):"部首情報：データ未読込";
  $("sourceLink").hidden=!r;
  $("practiceOptions").hidden=!r;$("sameRadical").hidden=!C.radicalKeys(r).length;
  updatePrintSize();renderPack();
  $("sourceLink").href="https://github.com/KanjiVG/kanjivg/blob/r20250816/kanji/"+k.codePointAt(0).toString(16).padStart(5,"0")+".svg";
  for(const b of $("kanjiList").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.kanji===k));
  render();renderWords();renderCompare();
 }
 function choices(){
  stop();renderRadicals();const keys=C.catalogue(curriculum,grade,$("query").value).filter(k=>!radicalFilter||C.radicalKeys(data?.characters[k]).includes(radicalFilter)),last=Math.max(0,Math.ceil(keys.length/PAGE)-1);
  page=Math.min(Math.max(0,page),last);
  visibleKeys=keys;
  const shown=keys.slice(page*PAGE,(page+1)*PAGE);
  $("kanjiList").replaceChildren(...shown.map(k=>{const b=document.createElement("button");b.type="button";b.textContent=k;b.dataset.kanji=k;b.dataset.ready=String(!!data?.characters[k]);b.setAttribute("aria-pressed",String(k===selected));b.setAttribute("aria-label",k+(data?.characters[k]?"、筆順あり":"、筆順未読込"));b.addEventListener("click",()=>choose(k));return b;}));
  $("empty").hidden=keys.length!==0;
  $("listCount").textContent=keys.length+"字"+(data?.complete?"（全字の筆順あり）":"（点線は筆順データ未読込）");
  $("pageLabel").textContent=(keys.length?page+1:0)+" / "+(keys.length?last+1:0);
  $("pagePrev").disabled=page===0;$("pageNext").disabled=page>=last;
  if(!shown.length){selected="";$("study").hidden=true;$("wordPanel").hidden=true;$("comparePanel").hidden=true;renderPack();return;}
  choose(shown.includes(selected)?selected:shown[0]);
 }
 function setGrade(g){
  grade=g;page=0;radicalFilter="";$("studyHome").href="./kanji-home.html"+(g?"?grade="+g:"");
  for(const b of $("grades").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.grade)===grade));
  choices();
 }
 function status(){
  const count=Object.keys(data?.characters??{}).length;
  $("dataStatus").textContent="教育漢字 1,026字 ｜ 筆順 "+count.toLocaleString("ja-JP")+" / 1,026字"+(data?.complete?"（全件）":"（一部データ）");
  $("dataOptions").hidden=!!data?.complete;
  $("fetchRecovery").hidden=!!data?.complete&&!fetchBusy;
  $("retryFetch").disabled=fetchBusy||importBusy;
  $("fullData").disabled=fetchBusy||importBusy;
 }
 for(let g=0;g<=6;g++){
  const b=document.createElement("button");b.type="button";b.textContent=g?g+"年":"すべて";b.dataset.grade=String(g);b.setAttribute("aria-pressed",String(g===grade));
  b.addEventListener("click",()=>setGrade(g));$("grades").append(b);
 }
 $("query").addEventListener("input",()=>{page=0;choices();});
 $("sameRadical").addEventListener("click",()=>{const key=C.radicalKeys(record())[0];if(!key)return;$("query").value="";setGrade(0);radicalFilter=key;page=0;$("radicalOptions").open=true;choices();$("radicalOptions").scrollIntoView({block:"start"});});
 const setPrintMode=v=>{printMode=v;$("practiceStudent").setAttribute("aria-pressed",String(v==="student"));$("practiceBoth").setAttribute("aria-pressed",String(v==="both"));renderPack();};
 const setPrintTone=v=>{printTone=v;$("practiceColor").setAttribute("aria-pressed",String(v==="color"));$("practiceMono").setAttribute("aria-pressed",String(v==="mono"));renderPack();};
 function updatePrintSize(){
  for(const [id,v] of [["practiceAutoSize","auto"],["practiceLarge","large"],["practiceStandard","standard"]])$(id).setAttribute("aria-pressed",String(printSize===v));
  const r=record(),large=printSize==="large"||printSize==="auto"&&r?.grade<=2;
  $("practiceSizeInfo").textContent=large?"28mmのマスを2段に配置します。":"21mmのマスを1段に配置します。";
 }
 for(const [id,v] of [["practiceAutoSize","auto"],["practiceLarge","large"],["practiceStandard","standard"]])$(id).addEventListener("click",()=>{printSize=v;updatePrintSize();renderPack();});
 $("practiceStudent").addEventListener("click",()=>setPrintMode("student"));$("practiceBoth").addEventListener("click",()=>setPrintMode("both"));
 $("practiceColor").addEventListener("click",()=>setPrintTone("color"));$("practiceMono").addEventListener("click",()=>setPrintTone("mono"));
 $("printPractice").addEventListener("click",practicePrint);
 $("packAddCurrent").addEventListener("click",()=>addPack([selected]));
 $("packAddVisible").addEventListener("click",()=>addPack(visibleKeys));
 $("packClear").addEventListener("click",()=>{pack=[];renderPack();$("packStatus").textContent="選択を解除しました。";});
 $("packPrint").addEventListener("click",()=>printWorksheets(pack));
 $("packStages").addEventListener("click",()=>printWorksheets(pack,true));
 window.addEventListener("afterprint",()=>{$("practicePrint").hidden=true;});
 $("pagePrev").addEventListener("click",()=>{page--;choices();});$("pageNext").addEventListener("click",()=>{page++;choices();});
 $("knownWords").addEventListener("click",()=>{wordScope="known";wordLimit=WORD_PAGE;renderWords();});
 $("allWords").addEventListener("click",()=>{wordScope="all";wordLimit=WORD_PAGE;renderWords();});
 $("moreWords").addEventListener("click",()=>{wordLimit+=WORD_PAGE;renderWords();});
 const change=delta=>{const r=record();if(!r)return;stop();position=C.step(r,position,delta);render();};
 $("prev").addEventListener("click",()=>change(-1));$("next").addEventListener("click",()=>change(1));$("reset").addEventListener("click",()=>change(-100));$("all").addEventListener("click",()=>change(100));
 for(const b of document.querySelectorAll("[data-speed]"))b.addEventListener("click",()=>{
  const speed=b.dataset.speed;if(!Object.hasOwn(playbackDelays,speed)||speed===playbackSpeed)return;
  stop();playbackSpeed=speed;
  for(const item of document.querySelectorAll("[data-speed]"))item.setAttribute("aria-pressed",String(item.dataset.speed===playbackSpeed));
 });
 $("play").addEventListener("click",()=>{const r=record();if(!r)return;if(timer!==null){stop();return;}if(position===r.strokeCount)position=0;render();$("play").textContent="停止";timer=setInterval(()=>{position=C.step(r,position,1);render();if(position===r.strokeCount)stop();},playbackDelays[playbackSpeed]);});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
 $("fullData").addEventListener("change",async e=>{
  const input=e.currentTarget,f=input.files?.[0],msg=$("importStatus");
  if(!f||importBusy||fetchBusy)return;
  importBusy=true;status();msg.dataset.state="loading";msg.textContent="ファイルを検証しています。";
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
  finally{input.value="";importBusy=false;status();}
 });
 const params=new URLSearchParams(location.search),requestedGrade=params.get("grade");
 if(/^[1-6]$/.test(requestedGrade||""))grade=Number(requestedGrade);
 const requested=Array.from(params.get("kanji")||"").filter(k=>curriculum.has(k)).slice(0,100).join("");
 if(requested){$("query").value=requested;grade=0;}
 async function fetchBundled(initial=false){
  if(fetchBusy||importBusy)return;
  fetchBusy=true;status();
  $("fetchStatus").textContent="筆順データを読み込んでいます。";
  $("fetchStatus").dataset.state="loading";
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const res=await fetch("./data/kanjivg/strokes.json",{cache:"no-cache",signal:controller.signal});
   if(!res.ok)throw Error("筆順データを取得できません（HTTP "+res.status+"）。");
   const next=C.validate(await res.json(),curriculum);
   // Never downgrade a verified full data set to a partial one.
   if(data?.complete&&!next.complete)throw Error("全件データを維持します。");
   if(data&&Object.keys(next.characters).length<Object.keys(data.characters).length)throw Error("読込済みデータを維持します。");
   stop();data=next;
   $("fetchStatus").dataset.state=next.complete?"success":"partial";
   $("fetchStatus").textContent=next.complete?"全1,026字を読み込みました。":"一部の筆順データのみ読み込まれています。再読み込み、または検証済みの全件JSONを選べます。";
  }catch(error){
   $("fetchStatus").dataset.state="error";
   $("fetchStatus").textContent=(error.name==="AbortError"?"読み込みに時間がかかりました。":"筆順データを読み込めませんでした。")+" 再読み込みを試してください。漢字の一覧と熟語は引き続き使えます。";
  }finally{
   clearTimeout(timeout);fetchBusy=false;status();
   if(initial)setGrade(grade);else choices();
  }
 }
 $("retryFetch").addEventListener("click",()=>fetchBundled());
 await fetchBundled(true);
})();
