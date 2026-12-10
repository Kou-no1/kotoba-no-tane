"use strict";
// Test studio UI, snapshots, page measurement and print.
(function initTestStudio(){
 "use strict";
 const E=TestEngine,$=id=>document.getElementById(id),DRAFT="kotoba-test-draft-v1",LIB="kotoba-test-library-v1",SCHEMA="kotoba-test-v1";
 const jsonCopy=x=>JSON.parse(JSON.stringify(x));
 const unique=a=>[...new Set(a)],chars=s=>Array.from(s);
 const text=(v,n=60)=>typeof v==="string"?chars(v).slice(0,n).join(""):"";
 const safe=(v,options,fallback)=>options.includes(v)?v:fallback;
 const formatName={read:"読み",write:"書き取り",mix:"読み＋書き",target:"指定漢字",sentence:"文章書き取り"};
 const defaults={paper:"A4",orientation:"portrait",direction:"vertical",density:"compact",cell:13,output:"both",font:"school",name:true,date:true,score:true,guide:true,title:"",support:false};
 function normalizeLayout(l={}){
  return {paper:safe(l.paper,["A4","A3"],"A4"),orientation:safe(l.orientation,["portrait","landscape"],"portrait"),direction:safe(l.direction,["vertical","horizontal"],"vertical"),density:safe(l.density,["compact","roomy"],"compact"),cell:[10,13,17].includes(Number(l.cell))?Number(l.cell):13,output:safe(l.output,["both","problems","answers"],"both"),font:safe(l.font,["school","mincho","gothic"],"school"),name:l.name!==false,date:l.date!==false,score:l.score!==false,guide:l.guide!==false,title:text(l.title),support:l.support===true};
 }
 function read(key,fallback){try{const v=JSON.parse(localStorage.getItem(key));return v??fallback;}catch{return fallback;}}
 function cleanWords(a,limit=2000){if(!Array.isArray(a))return [];const map=new Map();for(const raw of a.slice(0,limit)){const w=E.normalizeWord(raw);if(w)map.set(w.id,w);}return [...map.values()];}
 function cleanQuiz(raw){
  if(!raw||typeof raw!=="object"||!Array.isArray(raw.questions)||!Array.isArray(raw.targets))return null;
  const config=E.normalize(raw.config),range=new Set(E.targetRange(config)),targets=unique(raw.targets.filter(k=>range.has(k))).slice(0,1026);
  if(raw.questions.length!==config.count||!targets.length&&raw.questions.some(Boolean))return null;
  const types=E.typeList(config),used=new Set(),questions=[];
  for(let i=0;i<config.count;i++){
   const old=raw.questions[i];if(old==null){questions.push(null);continue;}
   const word=E.normalizeWord(old.word);if(!word||used.has(word.w)||types[i]!==old.type)return null;
   const candidate=E.restoreQuestion(config,old,targets);
   if(!candidate)return null;
   questions.push(candidate);used.add(word.w);
  }
  return {config,targets,questions,available:Number.isFinite(raw.available)?Math.max(0,Math.min(100000,raw.available)):used.size,targetShortage:config.kanjiMode==="quantity"?Math.max(0,config.kanjiCount-targets.length):0,variant:raw.variant==="B"?"B":"A"};
 }
 function cleanSnapshot(raw){
  if(!raw||typeof raw!=="object")return null;
  const config=E.normalize(raw.config),layout=normalizeLayout(raw.layout),quiz=raw.quiz==null?null:cleanQuiz(raw.quiz);
  if(raw.quiz!=null&&!quiz)return null;
  return {config,layout,quiz,custom:cleanWords(raw.custom),dictionary:cleanWords(raw.dictionary).filter(w=>w.source==="辞書候補"),saveName:text(raw.saveName),review:E.reviewQuestions(quiz,raw.review).map(E.reviewKey)};
 }
 function uid(){return typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10);}
 function cleanEntry(raw){
  if(!raw||typeof raw!=="object")return null;
  const snapshot=cleanSnapshot(raw.snapshot);
  if(!snapshot)return null;
  const kind=raw.kind==="question"?"question":raw.kind==="range"?"range":raw.kind==="template"?"template":"test";
  if((kind==="test"||kind==="question")&&!snapshot.quiz)return null;
  if(kind==="question"&&(snapshot.quiz.config.count!==1||!E.check(snapshot.quiz).complete))return null;
  if(kind==="range"||kind==="template"){snapshot.quiz=null;snapshot.review=[];}
  if(kind==="range"&&!E.unitConfig(snapshot.config))return null;
  return {id:text(raw.id,100)||uid(),kind,name:text(raw.name)||"名称未設定",updated:text(raw.updated,32),snapshot};
 }
 const restored=cleanSnapshot(read(DRAFT,null));
 const state=restored||{config:E.normalize({}),layout:normalizeLayout(defaults),quiz:null,custom:[],dictionary:[],saveName:"",review:[]};
 let library=(Array.isArray(read(LIB,[]))?read(LIB,[]):[]).slice(0,200).map(cleanEntry).filter(Boolean);
 let editSession=null,bankSearch="",moveMode=false,moveFrom=-1,pdfBusy=false,pdfUrl="",pdfSnapshotKey="";
 let countFree=![10,50].includes(state.config.count),pageIndex=0,previewTotal=0,paperWidth=210,paperHeight=297,layoutOverflow=false,dictionaryBusy=false,visibleWords=[];
 const practiceData=()=>read("kotoba-v1",{});
 function allWords(config=state.config,includeDictionary=config.wordMode==="manual"){
  const p=practiceData(),map=new Map();
  for(const w of [...(state.quiz?.questions.filter(Boolean).map(q=>q.word)||[]),...(includeDictionary?cleanWords(p.external):[]),...(includeDictionary?state.dictionary:[]),...builtins,...cleanWords(p.custom),...state.custom]){
   const n=E.normalizeWord(w);if(n&&(includeDictionary||n.source!=="辞書候補"))map.set(n.id,n);
  }
  return [...map.values()];
 }
 function setStatus(id,message,warning=false){const el=$(id);el.textContent=message;el.classList.toggle("warn",warning);}
 function persist(){
  try{localStorage.setItem(DRAFT,JSON.stringify(state));return true;}catch{setStatus("saveStatus","端末への自動保存に失敗しました。JSONでバックアップしてください。",true);return false;}
 }
 function persistLibrary(next){
  try{localStorage.setItem(LIB,JSON.stringify(next));library=next;return true;}catch{setStatus("saveStatus","保存できませんでした。空き容量を確認し、JSONでバックアップしてください。",true);return false;}
 }
 function dirty(){return !!state.quiz&&JSON.stringify(E.normalize(state.config))!==JSON.stringify(state.quiz.config);}
 const C={
  countChoices:["count",[[10,"10問"],[50,"50問"],["free","自由設定"]]],
  scopeChoices:["scope",[["exact","選んだ学年のみ"],["known","既習学年すべて"]]],
  kanjiModeChoices:["kanjiMode",[["manual","自分で選ぶ","漢字一覧・一括入力"],["random","ランダム","範囲全体から自動抽出"],["quantity","文字数指定","異なる漢字を指定数抽出"]]],
  quantityChoices:["kanjiCount",[[5,"5字"],[10,"10字"],[20,"20字"],[30,"30字"],[50,"50字"]]],
  wordModeChoices:["wordMode",[["auto","おまかせ","教材語彙から自動抽出"],["manual","自分で選ぶ","出題したい熟語を選択"]]],
  lengthChoices:["length",[["any","すべて"],["1","1文字"],["2","2文字"],["3","3文字"],["4+","4文字以上"]]],
  subjectChoices:["subject",[["all","全教科"],...["国語","理科","社会","算数","生活","その他"].map(x=>[x,x])]],
  formatChoices:["format",[["read","読み","海岸 → かいがん"],["write","書き取り","かいがん → 海岸"],["mix","ミックス","読み＋書き取り"],["target","指定漢字","□岸（かいがん）"],["sentence","文章書き取り","下線のカタカナを漢字に"]]],
  paperChoices:["paper",[["A4","A4"],["A3","A3"]]],
  orientationChoices:["orientation",[["portrait","用紙たて"],["landscape","用紙よこ"]]],
  directionChoices:["direction",[["vertical","たて書き"],["horizontal","よこ書き"]]],
  densityChoices:["density",[["compact","1枚優先"],["roomy","ゆったり"]]],
  cellChoices:["cell",[[10,"小 10mm"],[13,"中 13mm"],[17,"大 17mm"]]],
  outputChoices:["output",[["both","問題＋解答"],["problems","問題のみ"],["answers","解答のみ"]]],
  fontChoices:["font",[["school","教科書体優先"],["mincho","明朝体"],["gothic","ゴシック体"]]]
 };
 const layoutKeys=new Set(["paper","orientation","direction","density","cell","output","font"]);
 function initControls(){
  for(const [id,[key,opts]] of Object.entries(C))$(id).innerHTML=opts.map(([v,label,desc])=>'<button type="button" data-'+(layoutKeys.has(key)?"layout":"cfg")+'="'+key+'" data-value="'+esc(v)+'" aria-pressed="false">'+esc(label)+(desc?"<small>"+esc(desc)+"</small>":"")+"</button>").join("");
  $("gradeChoices").innerHTML=[1,2,3,4,5,6].map(g=>'<button type="button" data-grade="'+g+'" aria-pressed="false">'+g+'年</button>').join("");
  $("mixChoices").innerHTML='<button data-mix="half">半分ずつ</button><button data-mix="one">読み少なめ</button><button data-mix="two">読み多め</button>';
 }
 function setInput(id,value){const el=$(id);if(document.activeElement!==el)el.value=value;}
 function renderWorkState(){
  const c=state.config,l=state.layout,q=state.quiz,filled=q?q.questions.filter(Boolean).length:0;
  $("workSummary").textContent=c.grades.join("・")+"年 ｜ "+c.count+"問 ｜ "+formatName[c.format]+" ｜ "+l.paper+(l.orientation==="landscape"?"横":"縦")+"・"+(l.direction==="vertical"?"縦書き":"横書き");
  const status=!q?"未作成":dirty()?"条件変更・再作成が必要":!E.check(q).complete?"作成済み "+filled+"/"+q.config.count+"問":"作成済み "+filled+"問";
  $("workState").textContent=status;$("workState").classList.toggle("warn",!!q&&(dirty()||!E.check(q).complete));
  $("previewOutputChoices").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.previewOutput===l.output)));
 }
 function renderControls(){
  const c=state.config,l=state.layout;
  for(const [id,[key]] of Object.entries(C)){
   const v=key==="count"&&countFree?"free":layoutKeys.has(key)?l[key]:c[key];
   $(id).querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(String(v)===b.dataset.value)));
  }
  $("gradeChoices").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(c.grades.includes(Number(b.dataset.grade)))));
  $("customCountField").hidden=!countFree;setInput("customCount",c.count);
  $("quantityBox").hidden=c.kanjiMode!=="quantity";setInput("kanjiQuantity",c.kanjiCount);
  $("manualKanjiBox").hidden=c.kanjiMode!=="manual";setInput("kanjiInput",c.kanji.join(""));
  $("wordPicker").hidden=c.wordMode!=="manual";
  $("knownOnly").checked=c.knownOnly;
  $("mixBox").hidden=c.format!=="mix";$("readCount").max=c.count;$("readCount").value=c.readCount;$("mixLabel").textContent="読み "+c.readCount+"問・書き "+(c.count-c.readCount)+"問";
  setInput("testTitle",l.title);setInput("saveName",state.saveName);
  document.querySelectorAll("[data-layout-check]").forEach(b=>b.checked=!!l[b.dataset.layoutCheck]);
  document.querySelector('[data-action="dictionary"]').disabled=dictionaryBusy;
  renderWorkState();
 }
 function renderKanji(){
  if(state.config.kanjiMode!=="manual")return;
  const c=state.config,range=E.targetRange(c),query=$("kanjiFilter").value.trim(),chosen=new Set(c.kanji);
  $("kanjiGrid").innerHTML=range.filter(k=>!query||query.includes(k)).map(k=>'<button data-kanji="'+esc(k)+'" aria-label="'+esc(k)+' '+gradeMap.get(k)+'年" aria-pressed="'+chosen.has(k)+'">'+esc(k)+'</button>').join("")||'<p class="hint">該当する漢字がありません。</p>';
  $("pickedKanji").innerHTML=c.kanji.map(k=>'<button data-kanji="'+esc(k)+'" aria-label="'+esc(k)+'を解除">'+esc(k)+' ×</button>').join("");
  const valid=c.kanji.filter(k=>range.includes(k));$("kanjiHint").textContent="選択 "+c.kanji.length+"字"+(valid.length<c.kanji.length?"（範囲外 "+(c.kanji.length-valid.length)+"字：学年を調整してください）":"");
  $("kanjiHint").classList.toggle("warn",valid.length<c.kanji.length);
 }
 function targetForPicker(){
  const c=state.config,range=E.targetRange(c);
  return c.kanjiMode==="manual"?c.kanji.filter(k=>range.includes(k)):range;
 }
 function renderWords(){
  const c=state.config,targets=targetForPicker(),all=allWords(c,true),selected=new Set(c.wordIds);
  const options={...c,wordMode:"auto"};
  const sentenceCandidates=c.format==="sentence"?new Map(E.candidates(options,all,targets).map(q=>[q.word.id,q])):null;
  const list=E.filterWords(options,all,targets).filter(w=>!sentenceCandidates||sentenceCandidates.has(w.id));
  const q=$("wordSearch").value.trim().toLowerCase(),only=$("selectedWordsOnly").checked;
  visibleWords=list.filter(w=>(!only||selected.has(w.id))&&(!q||(w.w+w.r+w.m).toLowerCase().includes(q))).sort((a,b)=>Number(a.source==="辞書候補")-Number(b.source==="辞書候補")||gradeOf(a.w)-gradeOf(b.w)||a.w.localeCompare(b.w,"ja"));
  if(c.wordMode==="manual"){
   $("wordList").innerHTML=visibleWords.slice(0,1000).map(w=>'<label class="word-row"><input type="checkbox" data-word="'+esc(encodeURIComponent(w.id))+'" '+(selected.has(w.id)?"checked":"")+'><span><b>'+esc(w.w)+'</b> <small>'+esc(w.r)+(sentenceCandidates?" ｜ "+esc(sentenceCandidates.get(w.id).prompt):w.m?" ｜ "+esc(w.m):" ｜ 意味未登録")+'</small></span><span class="word-source">'+esc(gradeLabel(gradeOf(w.w)))+'<br>'+esc(w.source)+'</span></label>').join("")||'<p class="empty">候補がありません。範囲・絞り込み・自作語彙を確認してください。</p>';
   $("wordSelectionCount").textContent="選択 "+list.filter(w=>selected.has(w.id)).length+"語 / 候補 "+list.length+"語"+(visibleWords.length>1000?"（先頭1000語を表示）":"");
  }
  const eligible=E.candidates(c,allWords(c),targets),r=unique(eligible.filter(x=>x.type==="read").map(x=>x.word.w)).length,w=unique(eligible.filter(x=>x.type!=="read").map(x=>x.word.w)).length,available=unique(eligible.map(x=>x.word.w)).length;
  const required=E.typeList(c);let shortage=available<c.count||r<required.filter(t=>t==="read").length||w<required.filter(t=>t!=="read").length;
  setStatus("candidateStatus","出題候補 "+available+"語"+(c.format==="mix"?"（読み "+r+"・書き "+w+"）":"")+(c.kanjiMode==="quantity"?" ／ 抽出前":"")+(shortage?"：問題数に不足しています。範囲や条件を広げてください。":""),shortage);
  $("sentenceInfo").hidden=c.format!=="sentence";
  const report=$("coverageBox"),summary=$("coverageSummary"),grid=$("coverageGrid");
  if(c.kanjiMode==="manual"&&targets.length){
   const coverage=E.coverage(c,allWords(c),targets),none=coverage.filter(x=>!x.count).length,one=coverage.filter(x=>x.count===1).length;
   report.hidden=false;summary.textContent=coverage.length+"字中 "+(coverage.length-none)+"字に候補あり"+(none?" ／ 候補なし "+none+"字":"")+(one?" ／ 1語のみ "+one+"字":"");
   grid.innerHTML=coverage.map(x=>'<span class="coverage-chip'+(!x.count?' missing':x.count===1?' limited':'')+'"><b>'+esc(x.kanji)+'</b> '+x.count+'語</span>').join("");
  }else{report.hidden=true;grid.innerHTML="";}
 
 }
 function renderReview(){
  const quiz=state.quiz,qs=E.reviewQuestions(quiz,state.review);
  state.review=qs.map(E.reviewKey);
  const disabled=!quiz||dirty()||!E.check(quiz).complete;
  const targets=new Set(qs.flatMap(q=>q.covered.map(k=>JSON.stringify([q.type,k]))));
  $("reviewStatus").textContent=qs.length+"問を復習対象に選択中"+(targets.size?" ｜ 類題 "+targets.size+"問":"");
  if(!qs.length||disabled)$("relatedStatus").textContent="";
  const studyLink=$("review-study"),studyKanji=[...new Set(qs.flatMap(q=>q.covered))];
  if(studyLink){studyLink.hidden=disabled||!studyKanji.length;studyLink.href="./kanji-study.html?kanji="+encodeURIComponent(studyKanji.join(""));}
  for(const action of ["review-test","review-related","review-practice","review-clear"])document.querySelector('[data-action="'+action+'"]').disabled=disabled||!qs.length;
  document.querySelector('[data-action="review-all"]').disabled=disabled||qs.length===quiz?.questions.length;
 }
 function renderMove(){
  const quiz=state.quiz,enabled=!!quiz&&!dirty();
  $("moveToggle").disabled=!enabled;
  if(!enabled){moveMode=false;moveFrom=-1;}
  if(moveFrom>=0&&!quiz?.questions?.[moveFrom])moveFrom=-1;
  $("moveToggle").setAttribute("aria-pressed",String(moveMode));
  $("moveToggle").textContent=moveMode?"並べ替えを終了":"問題を並べ替える";
  $("moveBar").hidden=!moveMode;
  $("moveSelection").textContent=moveFrom>=0?(moveFrom+1)+"問目を移動":"移動する問題を選んでください。";
  $("moveDestination").max=quiz?.config.count||1;
  $("moveDestination").disabled=moveFrom<0;
  document.querySelector('[data-action="move-go"]').disabled=moveFrom<0;
 }
 function moveQuestion(from,to){
  if(!state.quiz||dirty())return;
  if(editSession&&!confirm("編集中の入力を破棄して、問題を並べ替えますか？"))return;
  const result=E.moveQuestion(state.quiz,from,to);
  if(!result.questions){setStatus("moveStatus",result.error,true);return;}
  closeEditor();
  const top=$("questionList").scrollTop;state.quiz.questions=result.questions;
  state.quiz.missing=result.questions.map((q,i)=>q?null:i+1).filter(i=>i!==null);
  moveFrom=to;renderAll();$("questionList").scrollTop=top;
  $("moveDestination").value=String(to+1);
  document.querySelector('[data-move-pick="'+to+'"]')?.focus({preventScroll:true});
  setStatus("moveStatus",(from+1)+"問目を "+(to+1)+"問目に移動しました。");
 }
 function moveButtons(q,i,quiz){
  if(!moveMode)return "";
  const types=E.typeList(quiz.config),up=i===0||types[i-1]!==types[i],down=i===quiz.questions.length-1||types[i+1]!==types[i];
  return '<button data-move-pick="'+i+'" aria-pressed="'+(moveFrom===i)+'" aria-label="'+(i+1)+'問目を移動対象に選ぶ">'+(moveFrom===i?"選択中":"移動先指定")+'</button><button data-move-up="'+i+'" '+(up?"disabled":"")+' aria-label="'+(i+1)+'問目を一つ上へ">↑ 上へ</button><button data-move-down="'+i+'" '+(down?"disabled":"")+' aria-label="'+(i+1)+'問目を一つ下へ">↓ 下へ</button>';
 }
 function renderQuiz(){
  const quiz=state.quiz;
  renderReview();renderMove();
  if(!quiz){closeEditor();$("questionList").innerHTML='<p class="empty">テストを作成すると、ここで問題を編集できます。</p>';setStatus("quizWarnings","");for(const action of ["reroll","variant","practice"])document.querySelector('[data-action="'+action+'"]').disabled=true;return;}
  if(editSession&&(editSession.quiz!==quiz||dirty()))closeEditor();
  const check=E.check(quiz),n=quiz.questions.filter(Boolean).length;
  const external=quiz.questions.filter(q=>q?.word.source==="辞書候補").length;
  const messages=[n+" / "+quiz.config.count+"問",quiz.variant==="B"?"Bパターン":"Aパターン",quiz.config.kanjiMode==="quantity"?"対象 "+quiz.targets.length+"字":""];
  if(dirty())messages.push("条件を変更しました。再作成するまで前回の問題を表示しています。");
  if(check.missing)messages.push("不足 "+check.missing+"問（PDF出力不可）");
  if(quiz.targetShortage)messages.push("指定した漢字数に "+quiz.targetShortage+"字不足");
  if(check.uncovered.length)messages.push("未出題漢字："+check.uncovered.join("・"));
  if(external)messages.push("未校閲辞書語 "+external+"問：読みを確認してください。");
  const unclear=quiz.questions.filter(q=>q?.legacyUnclear).length;
  if(unclear)messages.push("旧版の意味未登録の一文字読み "+unclear+"問：正答を確認してください。");
  const edited=quiz.questions.filter(q=>q?.teacherEdited).length;if(edited)messages.push("手動編集 "+edited+"問");
  setStatus("quizWarnings",messages.filter(Boolean).join(" ｜ "),dirty()||!!check.missing||!!check.uncovered.length||!!quiz.targetShortage||!!external);
  $("questionList").innerHTML=quiz.questions.map((q,i)=>q?'<div class="q-edit'+(state.review.includes(E.reviewKey(q))?' needs-review':'')+'"><div><span class="q-label">'+(i+1)+'　'+esc(formatName[q.type])+'　'+esc(q.teacherEdited?"手動編集":q.word.source)+'</span><b>'+esc(q.prompt)+'</b><small class="q-label">答え：'+esc(q.answer)+(q.context?" ｜ "+esc(q.context):"")+'</small></div><div class="q-control">'+(moveMode?moveButtons(q,i,quiz):'<button data-edit-question="'+i+'" '+(dirty()?"disabled":"")+'>編集</button><button data-bank-save="'+i+'" '+(dirty()?"disabled":"")+'>問題保存</button><button class="review-toggle" data-review="'+i+'" aria-pressed="'+state.review.includes(E.reviewKey(q))+'" '+(dirty()||!check.complete?"disabled":"")+'>'+ (state.review.includes(E.reviewKey(q))?"復習 ✓":"復習")+'</button><button data-lock="'+i+'" aria-pressed="'+q.locked+'" '+(q.locked?'class="locked"':'')+(dirty()?" disabled":"")+'>'+ (q.locked?"固定中":"固定")+'</button><button data-replace="'+i+'" '+(q.locked||dirty()?"disabled":"")+' >入れ替え</button>')+'</div></div>':'<div class="q-edit"><span>'+(i+1)+'　未設定 ｜ '+esc(formatName[E.typeList(quiz.config)[i]])+'</span><div class="q-control"><button data-edit-question="'+i+'" '+(dirty()?"disabled":"")+'>問題を入力</button></div></div>').join("");
  document.querySelector('[data-action="reroll"]').disabled=dirty();
  document.querySelector('[data-action="variant"]').disabled=dirty()||!check.complete;
  document.querySelector('[data-action="practice"]').disabled=dirty()||!check.complete;
 }
 function renderLibrary(){
  const rangeList=library.filter(e=>e.kind==="range");
  $("unitList").innerHTML=rangeList.length?rangeList.map(e=>'<div class="unit-item"><div><b>'+esc(e.name)+'</b><small>'+esc(e.snapshot.config.grades.join("・"))+'年 ｜ '+e.snapshot.config.kanji.length+'字</small><small class="unit-kanji">'+esc(e.snapshot.config.kanji.join(" "))+'</small></div><div class="q-control"><button data-unit-load="'+esc(e.id)+'">使う</button><button data-unit-append="'+esc(e.id)+'">追加</button><button data-export-entry="'+esc(e.id)+'">JSON</button><button data-delete="'+esc(e.id)+'">削除</button></div></div>').join(""):'<p class="hint">保存した単元がありません。</p>';
  document.querySelector('[data-action="save-unit"]').disabled=!E.unitConfig(state.config);
  renderBank();
  const materials=library.filter(e=>e.kind==="test"||e.kind==="template");
  $("libraryList").innerHTML=materials.length?materials.map(entry=>'<div class="save-row"><div><b>'+esc(entry.name)+'</b><small>'+esc(entry.kind==="template"?"テンプレート":entry.snapshot.quiz.config.count+"問・"+formatName[entry.snapshot.quiz.config.format])+' ｜ '+esc(entry.updated.slice(0,10))+'</small></div><div class="q-control"><button data-load="'+esc(entry.id)+'">開く</button><button data-export-entry="'+esc(entry.id)+'">JSON</button><button data-delete="'+esc(entry.id)+'" aria-label="'+esc(entry.name)+'を削除">削除</button></div></div>').join(""):'<p class="hint">保存したテスト・テンプレートはありません。</p>';
 }
 function renderBank(){
  const list=library.filter(e=>e.kind==="question"),query=bankSearch.trim().toLowerCase();
  const items=list.filter(e=>{const q=e.snapshot.quiz.questions[0];return !query||(e.name+q.word.w+q.word.r+q.prompt+q.answer).toLowerCase().includes(query);});
  $("bankCount").textContent=list.length+"問保存済み"+(query?" / "+items.length+"問表示":"");
  $("bankList").innerHTML=items.length?items.map(e=>{const q=e.snapshot.quiz.questions[0];return '<div class="bank-item"><div><b>'+esc(q.prompt)+'</b><small>'+esc(formatName[q.type])+' ｜ 答え：'+esc(q.answer)+'</small></div><div class="q-control"><button data-bank-pick="'+esc(e.id)+'" '+(!editSession||editSession.type!==q.type?"disabled":"")+'>編集中の枠に使う</button><button data-export-entry="'+esc(e.id)+'">JSON</button><button data-delete="'+esc(e.id)+'">削除</button></div></div>';}).join(""):'<p class="hint">'+(list.length?"該当する問題がありません。":"「問題保存」で、作成した問題を登録できます。")+'</p>';
 }
 function saveBank(index){
  if(dirty())return;
  const quiz=E.questionEntry(state.quiz,index);
  if(!quiz){setStatus("bankStatus","保存できる問題がありません。",true);return;}
  const q=quiz.questions[0],same=library.find(e=>e.kind==="question"&&JSON.stringify(e.snapshot.quiz.questions[0])===JSON.stringify(q));
  if(same){setStatus("bankStatus","同じ問題はすでに保存されています。");return;}
  if(library.length>=200){setStatus("bankStatus","保存上限200件に達しました。バックアップ後に不要な項目を削除してください。",true);return;}
  const snapshot={config:quiz.config,layout:normalizeLayout(defaults),quiz,custom:[],dictionary:[],saveName:"",review:[]};
  const entry={id:uid(),kind:"question",name:text(q.word.w+" ｜ "+formatName[q.type]),updated:new Date().toISOString(),snapshot};
  if(persistLibrary([entry,...library])){renderBank();$("bankBox").open=true;setStatus("bankStatus","「"+entry.name+"」を問題集に保存しました。");setStatus("editStatus","問題集に保存しました。");}
  else setStatus("bankStatus","問題集への保存に失敗しました。",true);
 }
 function closeEditor(){
  if(!editSession)return;
  editSession=null;$("questionEditor").hidden=true;
  renderBank();
 }
 function fillEditor(q){
  const word=q?.word||{};
  $("editWord").value=word.w||"";$("editReading").value=word.r||"";$("editMeaning").value=word.m||"";
  $("editParts").value=word.sentence?.mode==="whole"?"一括":word.sentence?.parts.join("/")||"";$("editSentence").value=word.sentence?.template||"";
  const subject=state.config.subject==="all"?(word.subject||"国語"):state.config.subject;
  editSession.subject=["国語","理科","社会","算数","生活","その他"].includes(subject)?subject:"その他";
  editSession.focus=q?.focusKanji?.slice()||q?.covered?.slice()||[];
  editSession.initialWord=word.w||"";editSession.initialReading=word.r||"";
  updateEditor(true);
 }
 function openEditor(index){
  const quiz=state.quiz;if(!quiz||dirty()||index<0||index>=quiz.config.count)return;
  if(editSession&&!confirm("編集中の入力を破棄して別の問題を開きますか？"))return;
  const q=quiz.questions[index],type=E.typeList(quiz.config)[index];
  editSession={quiz,index,type,focus:[],subject:state.config.subject==="all"?"国語":state.config.subject,initialWord:""};
  $("questionEditor").hidden=false;
  $("editHeading").textContent=(index+1)+"問目 ｜ "+formatName[type];
  $("editSentenceFields").hidden=type!=="sentence";
  $("editFocusBox").hidden=type!=="target"&&type!=="sentence";
  $("editMeaningHint").textContent=type==="sentence"?"任意。語彙一覧や他の形式で使用できます。":type==="read"?"一文字の読み問題は必須。入力すると読みの区別に使われます。":"書き取りのヒントです。答えの漢字は○で隠します。";
  fillEditor(q);
  renderBank();
  $("questionEditor").scrollIntoView({block:"nearest",behavior:"smooth"});
  $("editWord").focus({preventScroll:true});
 }
 function editorWord(){
  const w=$("editWord").value.trim(),r=$("editReading").value.trim(),m=$("editMeaning").value.trim(),parts=$("editParts").value.trim(),template=$("editSentence").value.trim();
  const keepSentence=editSession.type==="sentence"||w===editSession.initialWord&&r===editSession.initialReading&&!!parts&&!!template;
  return {w,r,m,subject:editSession.subject,source:"自作",...(keepSentence&&(parts||template)?{sentence:parts==="一括"?{mode:"whole",parts:[],template}:{parts:parts.split("/").map(x=>x.trim()),template}}:{})};
 }
 function updateEditor(resetFocus=false){
  if(!editSession)return;
  const e=editSession,raw=editorWord(),available=unique(chars(raw.w).filter(k=>e.quiz.targets.includes(k)));
  const whole=e.type==="sentence"&&raw.sentence?.mode==="whole";
  $("editWholeWord").setAttribute("aria-pressed",String(whole));
  if(whole)e.focus=available.slice();
  else if(resetFocus){const selected=e.focus.filter(k=>available.includes(k));e.focus=selected.length?selected:available.slice(0,1);}
  else e.focus=e.focus.filter(k=>available.includes(k));
  $("editFocusChoices").innerHTML=available.map(k=>'<button data-edit-focus="'+esc(k)+'" aria-pressed="'+e.focus.includes(k)+'" '+(whole?'disabled':'')+'>'+esc(k)+'</button>').join("")||'<span class="hint">範囲内の漢字を含む語を入力してください。</span>';
  $("editSubjectChoices").innerHTML=["国語","理科","社会","算数","生活","その他"].map(v=>'<button data-edit-subject="'+esc(v)+'" aria-pressed="'+(e.subject===v)+'" '+(state.config.subject!=="all"&&v!==state.config.subject?"disabled":"")+'>'+esc(v)+'</button>').join("");
  const result=E.editQuestion(e.quiz,e.index,raw,e.focus);
  const q=result.question;
  $("editPreview").innerHTML=q?'<b>問題：</b> '+(q.runs?q.runs.map(x=>x.focus?'<span class="sentence-focus">'+esc(x.text)+'</span>':esc(x.text)).join(""):esc(q.prompt))+(q.context?'<p class="hint">'+esc(q.context)+'</p>':"")+'<p><b>正答：</b> '+esc(q.answer)+'</p>':'<p class="hint">入力内容を確認してください。</p>';
  setStatus("editStatus",result.error||"入力内容は現在の出題条件に合っています。",!!result.error);
  for(const action of ["edit-apply","edit-apply-bank"])document.querySelector('[data-action="'+action+'"]').disabled=!q||dirty();
 }
 function applyEdit(save=false){
  if(!editSession||editSession.quiz!==state.quiz||dirty())return;
  const e=editSession,result=E.editQuestion(e.quiz,e.index,editorWord(),e.focus);
  if(!result.question){setStatus("editStatus",result.error,true);return;}
  const old=e.quiz.questions[e.index],wasReviewed=old&&state.review.includes(E.reviewKey(old)),top=$("questionList").scrollTop;
  e.quiz.questions[e.index]=result.question;e.quiz.config=result.config;state.config=jsonCopy(result.config);
  e.quiz.missing=e.quiz.questions.map((q,i)=>q?null:i+1).filter(x=>x!==null);
  if(wasReviewed)state.review=unique([...state.review.filter(k=>k!==E.reviewKey(old)),E.reviewKey(result.question)]);
  closeEditor();renderAll();$("questionList").scrollTop=top;
  setStatus("generationStatus",(e.index+1)+"問目を編集しました。再抽選でも保持されるよう固定しました。");
  if(save)saveBank(e.index);
  document.querySelector('[data-edit-question="'+e.index+'"]')?.focus({preventScroll:true});
 }
 function pickBank(id){
  const entry=library.find(e=>e.id===id&&e.kind==="question");if(!entry||!editSession)return;
  const q=entry.snapshot.quiz.questions[0];if(q.type!==editSession.type)return;
  if(!confirm("編集中の入力を保存済みの問題で置き換えますか？"))return;
  fillEditor(q);$("questionEditor").scrollIntoView({block:"nearest",behavior:"smooth"});
 }
 function startEmpty(){
  if(state.quiz&&!confirm("現在の問題を空のテストで置き換えます。元のテストを残す場合は先に保存してください。続けますか？"))return;
  const quiz=E.emptyQuiz(state.config,allWords());
  if(!quiz.targets.length){setStatus("generationStatus","出題範囲の漢字を選んでください。",true);return;}
  closeEditor();state.quiz=quiz;moveMode=false;moveFrom=-1;state.review=[];pageIndex=0;renderAll();
  setStatus("generationStatus",quiz.config.count+"問の空欄を用意しました。各枠の「問題を入力」から作成してください。");
  openEditor(0);
 }
 function renderAll(){
  renderControls();renderKanji();renderWords();renderQuiz();renderLibrary();renderPreview();persist();
 }
 function setConfig(key,value){
  if(editSession){closeEditor();setStatus("generationStatus","出題条件を変更したため、手動編集画面を閉じました。");}
  const old=state.config,next={...old,[key]:value};
  if(key==="count")next.readCount=Math.round(old.readCount/old.count*Number(value));
  state.config=E.normalize(next);
  renderControls();renderKanji();renderWords();renderQuiz();renderLibrary();renderPreview();persist();
 }
 function setLayout(key,value){state.layout=normalizeLayout({...state.layout,[key]:value});renderControls();renderPreview();persist();}
 function generate({reroll=false,targets=null,exclude=null,quiet=false}={}){
  if(reroll&&state.quiz&&dirty()){setStatus("generationStatus","条件が変わったため、先にテストを作成してください。",true);return false;}
  const c=state.config,range=E.targetRange(c);
  if(c.kanjiMode==="manual"&&(!c.kanji.length||c.kanji.some(k=>!range.includes(k)))){setStatus("generationStatus","対象の漢字を選び、範囲外の漢字がないか確認してください。",true);return false;}
  if(c.wordMode==="manual"&&!c.wordIds.length){setStatus("generationStatus","出題する熟語を1語以上選んでください。",true);return false;}
  closeEditor();
  const previous=state.quiz,words=allWords(c);
  const options={targets:targets??(reroll&&previous?previous.targets:null),fixed:reroll&&previous?previous.questions:[]};
  let quiz=E.generate(c,exclude?words.filter(w=>!exclude.has(w.w)):words,options),reused=false;
  if(exclude&&!E.check(quiz).complete){quiz=E.generate(c,words,options);reused=true;}
  quiz.variant="A";state.quiz=quiz;moveMode=false;moveFrom=-1;state.review=reroll?E.reviewQuestions(quiz,state.review).map(E.reviewKey):[];pageIndex=0;
  const check=E.check(quiz);
  renderAll();
  setStatus("generationStatus",(check.complete?c.count+"問を作成しました。":(c.count-check.missing)+"問を作成。あと"+check.missing+"問不足しています。条件を変更してください。")+(reused?"（新しい語だけでは不足したため、前回の語も使用）":""),!check.complete);
  if(!quiet&&window.innerWidth<=940&&check.complete)document.querySelector(".preview").scrollIntoView({block:"start",behavior:"smooth"});
  return check.complete;
 }
 function quick(mode){
  const n=mode==="50"?50:10;
  countFree=false;
  state.config=E.normalize({...state.config,count:n,readCount:Math.floor(n/2),scope:mode==="review"?"known":state.config.scope,format:mode==="review"?"mix":state.config.format});
  state.layout=normalizeLayout({...state.layout,paper:n===50?"A3":"A4",orientation:n===50?"landscape":"portrait"});
  renderAll();generate();
 }
 function retry(){
  const q=state.quiz;
  if(!q){setStatus("generationStatus","先にテストを1つ作成してください。",true);return;}
  if(!confirm("前回の出題漢字から別の熟語を優先した再テストを作成します。元の問題は先に保存しておけます。続けますか？"))return;
  const tested=unique(q.questions.filter(Boolean).flatMap(x=>x.covered)),old=new Set(q.questions.filter(Boolean).map(x=>x.word.w));
  if(!tested.length)return;
  state.config=E.normalize({...q.config,kanjiMode:"manual",kanji:tested,wordMode:"auto",wordIds:[]});
  countFree=![10,50].includes(state.config.count);generate({targets:tested,exclude:old});
 }
 function variant(){
  const q=state.quiz;if(!q||dirty()||!E.check(q).complete)return;
  if(!confirm("固定していない問題を、読み・書きの区分ごとに並べ替えます。元の問題順を残すには先に保存してください。続けますか？"))return;
  let changed=false;
  for(const type of unique(q.questions.map(x=>x.type))){
   const indices=q.questions.map((x,i)=>x.type===type&&!x.locked?i:-1).filter(i=>i>=0);
   if(indices.length<2)continue;
   const before=indices.map(i=>q.questions[i]),after=E.shuffle(before);
   if(after.every((x,i)=>x===before[i]))after.push(after.shift());
   indices.forEach((index,i)=>q.questions[index]=after[i]);changed=true;
  }
  if(!changed){setStatus("generationStatus","並べ替え可能な問題が2問以上必要です。",true);return;}
  q.variant="B";renderAll();setStatus("generationStatus","Bパターンに変更しました。");
 }
 async function dictionary(){
  if(dictionaryBusy)return;
  const c=state.config;let targets=targetForPicker();
  if(c.kanjiMode==="quantity"){
   if(state.quiz&&!dirty())targets=state.quiz.targets;
   else targets=E.shuffle(targets).slice(0,Math.min(c.kanjiCount,20));
  }
  if(!targets.length||targets.length>20){setStatus("dictionaryStatus","漢字の選び方を「自分で選ぶ」にして、1〜20字に絞ってください。",true);return;}
  dictionaryBusy=true;renderControls();
  const collected=[],failed=[];
  for(let i=0;i<targets.length;i+=3){
   const chunk=targets.slice(i,i+3);
   setStatus("dictionaryStatus","検索中 "+Math.min(i+chunk.length,targets.length)+"/"+targets.length+"字");
   await Promise.all(chunk.map(async k=>{try{collected.push(...parseDictionaryRows(await getDictionaryJSON("words/"+encodeURIComponent(k)),k));}catch{failed.push(k);}}));
  }
  state.dictionary=cleanWords([...state.dictionary,...collected]);
  dictionaryBusy=false;state.config=E.normalize({...state.config,wordMode:"manual"});
  renderAll();setStatus("dictionaryStatus","辞書候補 "+unique(collected.map(w=>w.id)).length+"語："+targets.join("・")+(failed.length?" ／ 取得失敗 "+failed.join("・"):"")+"。熟語を選択してください。",!!failed.length);
 }
 function addWords(){
  const rows=$("customWords").value.split(/\r?\n/).filter(s=>s.trim()),added=[],bad=[];
  for(let i=0;i<rows.length;i++){
   const [w,r,m="",subject="その他",parts="",template=""]=rows[i].split(/[,，\t]/).map(x=>x.trim()),word=E.normalizeWord({w,r,m,subject,source:"自作",...(parts&&template?{sentence:parts==="一括"?{mode:"whole",parts:[],template}:{parts:parts.split("/"),template}}:{})});
   if(!word||((parts||template)&&!word.sentence)){bad.push(i+1);continue;}added.push(word);
  }
  if(!added.length){setStatus("dictionaryStatus","追加できる語がありません。熟語・読みを確認してください。",true);return;}
  state.custom=cleanWords([...state.custom,...added]);state.config=E.normalize({...state.config,wordMode:"manual",wordIds:unique([...state.config.wordIds,...added.map(w=>w.id)])});
  if(!bad.length)$("customWords").value="";
  renderAll();setStatus("dictionaryStatus",added.length+"語を追加しました。"+(bad.length?" 入力エラー "+bad.join("・")+"行目":"")+" 範囲外の語は学年設定を調整してください。",!!bad.length);
 }
 function snapshot(template=false){return jsonCopy({config:state.config,layout:state.layout,quiz:template?null:state.quiz,custom:state.custom,dictionary:state.dictionary,saveName:state.saveName,review:template?[]:state.review});}
 function saveUnit(){
  const range=E.unitConfig(state.config),name=$("unitName").value.trim();
  if(!range){setStatus("unitStatus","範囲内の漢字を任意選択してください。",true);return;}
  if(!name){setStatus("unitStatus","単元名を入力してください。",true);return;}
  if(library.length>=200){setStatus("unitStatus","保存上限200件に達しました。",true);return;}
  const snapshot={config:E.normalize(range),layout:normalizeLayout(defaults),quiz:null,custom:[],dictionary:[],saveName:"",review:[]};
  const entry={id:uid(),kind:"range",name:text(name),updated:new Date().toISOString(),snapshot};
  if(persistLibrary([entry,...library])){$("unitName").value="";renderLibrary();setStatus("unitStatus",entry.name+"（"+range.kanji.length+"字）を保存しました。");}
  else setStatus("unitStatus","保存できませんでした。",true);
 }
 function useUnit(id,append){
  const entry=library.find(e=>e.id===id&&e.kind==="range");if(!entry)return;
  const next=E.applyUnit(state.config,entry.snapshot.config,append);
  if(!next)return;
  state.config=next;renderAll();
  setStatus("unitStatus",entry.name+"の範囲を"+(append?"追加":"適用")+"しました。合計 "+state.config.kanji.length+"字。");
 }
 function saveEntry(kind){
  if(kind==="test"&&!state.quiz){setStatus("saveStatus","先にテストを作成してください。",true);return;}
  if(kind==="test"&&dirty()){setStatus("saveStatus","出題条件が変更されています。先にテストを作り直してください。",true);return;}
  if(library.length>=200){setStatus("saveStatus","保存上限200件です。バックアップ後に不要なテストを削除してください。",true);return;}
  const name=state.saveName.trim()||state.layout.title.trim()||(kind==="template"?"設定テンプレート":state.quiz.config.count+"問テスト "+state.quiz.variant);
  const entry={id:uid(),kind,name,updated:new Date().toISOString(),snapshot:snapshot(kind==="template")};
  if(persistLibrary([entry,...library])){renderLibrary();setStatus("saveStatus",name+" を保存しました（新規保存）。");}
 }
 function loadEntry(entry){
  if(!entry)return;
  if(entry.kind==="range"){useUnit(entry.id,false);return;}
  if(entry.kind==="question"){pickBank(entry.id);return;}
  if(!confirm("現在の作業中の内容を置き換えて「"+entry.name+"」を開きますか？"))return;
  closeEditor();moveMode=false;moveFrom=-1;
  const s=jsonCopy(entry.snapshot);Object.assign(state,s);state.saveName=entry.name;
  countFree=![10,50].includes(state.config.count);pageIndex=0;renderAll();setStatus("saveStatus","「"+entry.name+"」を開きました。");
 }
 function downloadJSON(payload,name){
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=(name.replace(/[\\/:*?"<>|\x00-\x1f]/g,"_")||"ことばのたね")+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function exportEntry(entry){downloadJSON({schema:SCHEMA,kind:"entry",entry},entry.name);}
 async function importFile(file){
  if(!file)return;
  try{
   if(file.size>8*1024*1024)throw Error("ファイルが大きすぎます（8MBまで）。");
   const p=JSON.parse(await file.text());
   if(p.schema!==SCHEMA)throw Error("ことばのたねのテストJSONではありません。");
   if(p.kind==="backup"){
    if(!Array.isArray(p.entries)||p.entries.length>200)throw Error("保存データの形式が不正です。");
    const imported=p.entries.map(cleanEntry);
    if(imported.some(x=>!x))throw Error("読み込めないテストがあります。");
    if(imported.length+library.length>200)throw Error("保存上限200件を超えます。");
    if(!confirm(imported.length+"件を現在のマイテストに追加しますか？"))return;
    const next=[...imported.map(e=>({...e,id:uid()})),...library];if(persistLibrary(next)){renderLibrary();setStatus("saveStatus",imported.length+"件を復元しました。");}
   }else if(p.kind==="entry"){
    const entry=cleanEntry(p.entry);if(!entry)throw Error("テスト内容・正答の形式が不正です。");
    if(library.length>=200)throw Error("保存上限200件です。");
    if(persistLibrary([{...entry,id:uid()},...library])){renderLibrary();setStatus("saveStatus","「"+entry.name+"」をマイテストに追加しました。");}
   }else if(p.kind==="draft"){
    const s=cleanSnapshot(p.snapshot);if(!s)throw Error("問題データを復元できません。");
    if(!confirm("作業中のテストを置き換えますか？"))return;
    closeEditor();moveMode=false;moveFrom=-1;Object.assign(state,s);countFree=![10,50].includes(state.config.count);pageIndex=0;renderAll();setStatus("saveStatus","作業中のテストを復元しました。");
   }else throw Error("未対応のデータ形式です。");
  }catch(e){setStatus("saveStatus","読み込み失敗："+e.message,true);}finally{$("importFile").value="";}
 }
 function reviewTest(){
  if(dirty()||!E.check(state.quiz).complete)return;
  const q=E.reviewSubset(state.quiz,state.review);
  if(!q)return;
  if(!confirm("選んだ "+q.config.count+" 問で復習テストを作成します。元のテストを残すには先に保存してください。続けますか？"))return;
  const oldTitle=state.layout.title.trim();
  moveMode=false;moveFrom=-1;state.quiz=q;state.config=jsonCopy(q.config);state.review=[];state.saveName="";countFree=![10,50].includes(q.config.count);pageIndex=0;
  state.layout=normalizeLayout({...state.layout,title:oldTitle?text(oldTitle+"（復習）"):"漢字 復習テスト",output:"both"});
  renderAll();setStatus("generationStatus",q.config.count+"問の復習テストを作成しました。");document.querySelector(".preview").scrollIntoView({block:"start",behavior:"smooth"});
 }
 function reviewRelated(){
  if(dirty()||!E.check(state.quiz).complete)return;
  const result=E.reviewRelated(state.quiz,state.review,allWords({...state.quiz.config,wordMode:"auto"},false));
  if(!result.quiz){
   const details=result.missing?.map(r=>r.kanji+"（"+formatName[r.type]+"）").join("、");
   setStatus("relatedStatus",result.error+(details?" 対象："+details+"。":"")+" 元のテストはそのままです。条件を変更するか、同じ問題で復習してください。",true);
   return;
  }
  const q=result.quiz;
  if(!confirm("選んだ問題の漢字から別の熟語で "+q.config.count+" 問の類題を作成します。元のテストを残すには先に保存してください。続けますか？"))return;
  const oldTitle=state.layout.title.trim();
  closeEditor();moveMode=false;moveFrom=-1;state.quiz=q;state.config=jsonCopy(q.config);state.review=[];state.saveName="";countFree=![10,50].includes(q.config.count);pageIndex=0;
  state.layout=normalizeLayout({...state.layout,title:oldTitle?text(oldTitle+"（類題）"):"漢字 類題復習テスト",output:"both"});
  renderAll();setStatus("generationStatus",q.config.count+"問の類題を作成しました。前回と異なる語を使い、選んだ出題漢字をすべて復習します。");
  document.querySelector(".preview").scrollIntoView({block:"start",behavior:"smooth"});
 }
 function practice(onlyReview=false){
  const q=state.quiz;if(!q||dirty()||!E.check(q).complete)return;
  const selected=onlyReview?E.reviewQuestions(q,state.review):q.questions;
  if(!selected.length)return;
  if(!confirm((onlyReview?"選択した復習問題 "+selected.length+" 問から":"このテスト全体から")+"練習プリントを作ります。練習側の現在の選択を置き換えますが、登録済み自作語彙は保持します。続けますか？"))return;
  const words=selected.map(x=>x.word),kanji=unique(selected.flatMap(x=>x.covered)),grade=Math.max(...q.config.grades),p=practiceData(),builtinIds=new Set(builtins.map(w=>w.id));
  const custom=cleanWords([...cleanWords(p.custom),...words.filter(w=>(!builtinIds.has(w.id)||w.source==="自作")&&w.source!=="辞書候補")]),external=cleanWords([...cleanWords(p.external),...words.filter(w=>w.source==="辞書候補")]);
  try{localStorage.setItem("kotoba-v1",JSON.stringify({...p,grade,learner:grade,kanji,focus:kanji[0]||"",selected:unique(words.map(w=>w.id)),custom,external,modes:["mixed"],config:{...p.config,learner:String(grade),selectionMode:"multi",scope:"all",range:"all",subject:"all",layout:"compact"}}));location.href="./index.html";}catch{setStatus("generationStatus","練習プリントへの引き継ぎに失敗しました。端末の保存設定を確認してください。",true);}
 }
 const fonts={school:'"UD Digi Kyokasho N-R","UD デジタル 教科書体 N-R","Yu Kyokasho","Hiragino Mincho ProN","Yu Mincho",serif',mincho:'"Yu Mincho","Hiragino Mincho ProN",serif',gothic:'"Yu Gothic","Hiragino Kaku Gothic ProN",sans-serif'};
 function geometry(){
  const l=state.layout,[w,h]=l.paper==="A3"?[297,420]:[210,297];[paperWidth,paperHeight]=l.orientation==="landscape"?[h,w]:[w,h];
  $("testPageStyle").textContent="@page{size:"+paperWidth+"mm "+paperHeight+"mm;margin:0}";
  return {width:paperWidth,height:paperHeight};
 }
 function verticalHTML(runs,cls,maxChars){
  const lines=E.verticalLines(runs,maxChars);
  return '<span class="'+cls+' v-text" aria-label="'+esc(runs.map(x=>x.text).join(""))+'">'+lines.map(line=>'<span class="v-column">'+line.map(({ch,focus})=>'<span class="v-glyph'+(focus?' v-focus':'')+'" aria-hidden="true">'+(ch==="ー"?'<span class="v-long-mark">ー</span>':esc(({ "、":"︑","。":"︒","（":"︵","）":"︶","「":"﹁","」":"﹂","『":"﹃","』":"﹄","…":"︙" })[ch]||ch))+'</span>').join("")+'</span>').join("")+'</span>';
 }
 function questionHTML(q,i,answer,rowHeight=240){
  const l=state.layout,vertical=l.direction==="vertical",pts=E.points(state.quiz.config.count);
  const mixed=state.quiz.config.format==="mix",mark=mixed?'<span class="q-type">'+(q.type==="read"?"読":"書")+'</span>':"";
  const number='<span class="q-number"><span>'+(i+1)+(l.score&&100%state.quiz.config.count!==0?"（"+pts[i]+"点）":"")+'</span>'+mark+'</span>';
  const answerSpace=answer?Math.max(12,Math.min(60,chars(q.answer).length*(l.support?6.35:4.23)*1.15)):q.type==="read"?Math.max(24,Math.min(130,chars(q.answer).length*(l.support?5:3.8))):q.cells*l.cell;
  const mm=Math.max(18,rowHeight-answerSpace-13);
  const promptSize=l.support?18:12,contextSize=l.support?12:9,maxPrompt=Math.max(4,Math.floor(mm/(promptSize*25.4/72*1.17))),maxContext=Math.max(5,Math.floor(mm/(contextSize*25.4/72*1.17)));
  const runs=q.type==="sentence"&&Array.isArray(q.runs)?q.runs:[{text:q.prompt,focus:false}];
  const context=q.context?(vertical?verticalHTML([{text:q.context,focus:false}],"q-context",maxContext):'<span class="q-context">'+esc(q.context)+'</span>'):"";
  const prompt=vertical?verticalHTML(runs,"q-prompt"+(q.type==="sentence"?" sentence-prompt":""),maxPrompt):'<span class="q-prompt'+(q.type==="sentence"?' sentence-prompt':'')+'">'+runs.map(run=>run.focus?'<span class="sentence-focus">'+esc(run.text)+'</span>':esc(run.text)).join("")+'</span>';
  let result;
  if(answer){
   result=vertical?verticalHTML([{text:q.answer,focus:false}],"q-answer-text",Math.max(4,Math.floor(Math.max(20,rowHeight*.4)/(promptSize*25.4/72*1.17)))):'<span class="q-answer-text">'+esc(q.answer)+'</span>';
  }else if(q.type==="read"){
   result='<span class="read-line" style="--read-length:'+Math.max(24,Math.min(130,chars(q.answer).length*(l.support?5:3.8)))+'mm"></span>';
  }else{
   result='<span class="q-cells">'+Array.from({length:q.cells},()=>'<span class="answer-cell'+(l.guide?' guide':'')+'"></span>').join("")+'</span>';
  }
  return '<div class="q-item '+(vertical?"q-v":"q-h")+'" data-index="'+i+'">'+number+'<div class="q-main">'+prompt+context+'</div>'+result+'</div>';
 }
 function makeSheet(answer,columns,questionCount){
  const l=state.layout,q=state.quiz,title=l.title.trim()||"漢字"+(q.config.format==="read"?"読み":q.config.format==="write"?"書き取り":"")+"テスト",grade=q.config.grades.join("・"),uniform=100%q.config.count===0;
  const article=document.createElement("article");article.className="sheet"+(l.support?" support":"");
  article.style.setProperty("--pw",paperWidth+"mm");article.style.setProperty("--ph",paperHeight+"mm");article.style.setProperty("--cell",l.cell+"mm");article.style.setProperty("--face",fonts[l.font]);article.style.setProperty("--columns",String(columns));article.style.setProperty("--qfont",l.support?"18pt":"12pt");article.style.setProperty("--contextfont",l.support?"12pt":"9pt");
  const rows=Math.max(1,Math.ceil(questionCount/columns)),rowHeight=(paperHeight-48)/rows;
  article.style.setProperty("--context-max",Math.min(110,Math.max(40,rowHeight-(answer?24:42)))+"mm");
  article.style.setProperty("--prompt-max",Math.min(110,Math.max(45,rowHeight-(answer?20:35)))+"mm");
  article.dataset.kind=answer?"answers":"problems";article.dataset.columns=String(columns);
  const external=q.questions.some(x=>x?.word.source==="辞書候補");
  const name=!answer&&l.name?"<span>　年　組　番　名前 __________________</span>":"",date=!answer&&l.date?"<span>　　　月　　　日</span>":"",score=!answer&&l.score?"<span>得点 ______ / 100点</span>":"";
  const masked=q.questions.some(x=>x&&x.type!=="read"&&x.context.includes("○"));
  const instruction=(q.config.format==="read"?"漢字の読みを書きましょう。":q.config.format==="write"?"読みと意味を見て、漢字を書きましょう。":q.config.format==="target"?"□に入る漢字を書きましょう。":q.config.format==="sentence"?"下線のカタカナを漢字に直して書きましょう。":"「読」は読みを、「書」は意味に合う漢字を書きましょう。")+(masked?"（意味の○は出題漢字です）":"");
  article.innerHTML='<header class="sheet-head"><div><h2>'+esc(title)+(q.variant==="B"?" B":"")+(answer?"（解答）":"")+'</h2><p>小学'+esc(grade)+'年 ｜ '+q.config.count+'問 ｜ '+esc(formatName[q.config.format])+'</p></div><div class="sheet-ident">'+name+date+score+'</div></header><div class="sheet-meta"><span>'+esc(answer?"解答例（問題番号に対応）":instruction)+'</span>'+(l.score?'<span>'+ (uniform?"各 "+100/q.config.count+" 点":"問題ごとの配点を表示")+'</span>':"")+'</div><div class="questions '+(l.direction==="vertical"?"vertical":"horizontal")+'"></div><footer class="sheet-foot"><span>ことばのたね｜まなびたね'+(external?"｜JMdict / EDRDG CC BY-SA 4.0 (kanjiapi.dev)":"")+'</span><span class="page-num"></span></footer>';
  $("testPages").append(article);
  return {article,body:article.querySelector(".questions")};
 }
 function doesOverflow(body){
  if(!body.clientWidth||!body.clientHeight)return true;
  const br=body.getBoundingClientRect(),tol=2;
  if(body.scrollHeight>body.clientHeight+tol||body.scrollWidth>body.clientWidth+tol)return true;
  for(const item of body.children){
   const ir=item.getBoundingClientRect();
   if(ir.left<br.left-tol||ir.right>br.right+tol||ir.top<br.top-tol||ir.bottom>br.bottom+tol||item.scrollWidth>item.clientWidth+tol||item.scrollHeight>item.clientHeight+tol)return true;
   for(const child of item.querySelectorAll(".q-number,.q-main,.q-prompt,.q-context,.q-cells,.read-line,.q-answer-text,.v-column")){
    const cr=child.getBoundingClientRect();
    if(cr.left<ir.left-tol||cr.right>ir.right+tol||cr.top<ir.top-tol||cr.bottom>ir.bottom+tol||child.clientWidth>0&&child.scrollWidth>child.clientWidth+tol||child.clientHeight>0&&child.scrollHeight>child.clientHeight+tol)return true;
   }
   const main=item.querySelector(".q-main"),ctx=item.querySelector(".q-context"),prompt=item.querySelector(".q-prompt"),response=item.querySelector(".q-cells,.read-line,.q-answer-text");
   if(main&&response){const a=main.getBoundingClientRect(),b=response.getBoundingClientRect();if(item.classList.contains("q-v")&&a.bottom>b.top+tol)return true;}
   if(item.classList.contains("q-v")&&ctx&&prompt){const a=ctx.getBoundingClientRect(),b=prompt.getBoundingClientRect();if(a.right>b.left+tol&&a.left<b.right-tol)return true;}
  }
  return false;
 }
 // Measure the full block, not just the sum of estimated question heights.
 // Try balanced and maximum column counts first; keep cells at their requested size.
 function paginateSection(answer,items){
  const l=state.layout;let at=0,pages=0;
  function trial(start,count,columns){
   const current=makeSheet(answer,columns,count),rows=Math.max(1,Math.ceil(count/columns)),rowHeight=(paperHeight-48)/rows;
   current.body.innerHTML=items.slice(start,start+count).map(({q,i})=>questionHTML(q,i,answer,rowHeight)).join("");
   const ok=!doesOverflow(current.body)&&current.article.scrollHeight<=current.article.clientHeight+2&&current.article.scrollWidth<=current.article.clientWidth+2;
   return {...current,ok};
  }
  while(at<items.length){
   const remaining=items.length-at,columns=E.printColumnOptions(state.quiz.config.format==="sentence"?{...l,density:"roomy"}:l,paperWidth,remaining);
   let whole=false;
   for(const col of columns){
    const candidate=trial(at,remaining,col);
    if(candidate.ok){whole=true;pages++;at+=remaining;break;}
    candidate.article.remove();
   }
   if(whole)continue;
   let best={count:0,columns:columns[0]||1};
   for(const col of columns){
    // The estimated prompt height can change with row count, so verify the chosen prefix again.
    // Work from row-sized blocks, then use a small binary search inside the first failing band.
    let low=0,high=remaining-1;
    while(low<high){
     const mid=Math.ceil((low+high)/2),candidate=trial(at,mid,col);
     const ok=candidate.ok;candidate.article.remove();
     if(ok)low=mid;else high=mid-1;
    }
    if(low>best.count)best={count:low,columns:col};
    if(best.count===remaining-1)break;
   }
   if(!best.count){const fallback=trial(at,1,1);layoutOverflow=layoutOverflow||!fallback.ok;at++;pages++;continue;}
   let selected=trial(at,best.count,best.columns);
   // Layout can change when fonts are loaded; never keep a clipped multi-question page.
   while(!selected.ok&&best.count>1){selected.article.remove();best.count--;selected=trial(at,best.count,best.columns);}
   if(!selected.ok&&best.columns!==1){selected.article.remove();selected=trial(at,best.count,1);}
   layoutOverflow=layoutOverflow||!selected.ok;at+=best.count;pages++;
  }
  return pages;
 }
 function outputKey(){
  const q=state.quiz;
  return JSON.stringify([state.layout,state.config,q&&q.config,q&&q.variant,q&&q.questions.map(x=>x&&[x.type,x.word.source,x.prompt,x.context,x.answer,x.cells,x.runs])]);
 }
 function clearPDFLink(){
  if(pdfUrl){URL.revokeObjectURL(pdfUrl);pdfUrl="";}
  const link=$("pdfDownloadLink");link.hidden=true;link.removeAttribute("href");
  pdfSnapshotKey="";
 }
 function renderPreview(){
  renderWorkState();
  if(pdfUrl&&pdfSnapshotKey!==outputKey()){clearPDFLink();if(!pdfBusy)setStatus("pdfStatus","設定または問題が変わりました。新しいPDFを作成してください。");}
  const pages=$("testPages"),print=$("printTest"),pdf=$("pdfTest");pages.style.zoom="1";pages.style.visibility="hidden";pages.innerHTML="";layoutOverflow=false;previewTotal=0;
  if(!state.quiz||!state.quiz.questions.some(Boolean)){
   pages.innerHTML='<p class="empty">テストを作成すると<br>ここにプレビューが表示されます。</p>';pages.style.visibility="";$("pageInfo").textContent="未作成";$("pagePosition").textContent="0 / 0";print.disabled=true;pdf.disabled=true;setStatus("printWarning","");navState();return;
  }
  geometry();const sections=state.layout.output==="both"?[false,true]:[state.layout.output==="answers"],counts=[];
  const items=state.quiz.questions.map((q,i)=>({q,i})).filter(x=>x.q);
  for(const answer of sections)counts.push((answer?"解答":"問題")+" "+paginateSection(answer,items)+"枚");
  const sheets=[...pages.querySelectorAll(".sheet")];previewTotal=sheets.length;
  sheets.forEach((s,i)=>s.querySelector(".page-num").textContent=(i+1)+" / "+previewTotal);
  if(sheets.some(s=>doesOverflow(s.querySelector(".questions"))||s.scrollHeight>s.clientHeight+2||s.scrollWidth>s.clientWidth+2))layoutOverflow=true;
  pages.style.visibility="";const check=E.check(state.quiz);
  $("pageInfo").textContent=state.layout.paper+" "+(state.layout.orientation==="portrait"?"たて":"よこ")+"・"+(state.layout.direction==="vertical"?"たて書き":"よこ書き")+" ｜ "+counts.join(" / ");
  print.disabled=!check.complete||dirty()||layoutOverflow;
  pdf.disabled=print.disabled||pdfBusy;
  const messages=[];
  if(dirty())messages.push("出題条件を変更したため、テストを再作成してください。");
  if(!check.complete)messages.push("問題が不足しています。条件を変更して再作成してください。");
  if(layoutOverflow)messages.push("用紙内に収まらない問題があります。用紙・マス・配置を変更してください。");
  if(check.uncovered.length||state.quiz.targetShortage)messages.push("未出題・不足の対象漢字があります。編集欄を確認してください。");
  if(!messages.length&&state.layout.density==="compact"&&state.layout.output!=="answers"&&sheets.filter(s=>s.dataset.kind==="problems").length>1)messages.push("問題用紙は複数枚です。マスを小さくするか、A3よこを選ぶと1枚に収まる場合があります。");
  setStatus("printWarning",messages.join(" "),dirty()||!check.complete||layoutOverflow||!!check.uncovered.length||!!state.quiz.targetShortage);
  showPage(pageIndex);
 }
 function fit(){
  if(!previewTotal)return;
  const view=$("previewViewport"),pages=$("testPages"),header=view.getBoundingClientRect().top-document.querySelector(".preview").getBoundingClientRect().top,px=96/25.4;
  const height=window.innerWidth>940?Math.max(120,window.innerHeight-header-55):Math.max(160,window.innerHeight*.73);
  const scale=Math.max(.05,Math.min(1,Math.max(20,view.clientWidth-22)/(paperWidth*px),height/(paperHeight*px)));
  if(pages.style.zoom!==String(scale))pages.style.zoom=String(scale);
 }
 function navState(){
  const values={first:!previewTotal||pageIndex===0,prev:!previewTotal||pageIndex===0,next:!previewTotal||pageIndex===previewTotal-1,last:!previewTotal||pageIndex===previewTotal-1};
  for(const [key,v] of Object.entries(values))document.querySelector('[data-action="'+key+'"]').disabled=v;
 }
 function showPage(index){
  pageIndex=previewTotal?Math.max(0,Math.min(previewTotal-1,index)):0;
  $("testPages").querySelectorAll(".sheet").forEach((s,i)=>{s.classList.toggle("inactive",i!==pageIndex);s.setAttribute("aria-hidden",String(i!==pageIndex));});
  $("pagePosition").textContent=previewTotal?(pageIndex+1)+" / "+previewTotal:"0 / 0";navState();fit();
 }
 function confirmOutput(){
  const q=state.quiz,check=E.check(q);
  return !((check.uncovered.length||q.targetShortage||q.questions.some(x=>x.word.source==="辞書候補"||x.legacyUnclear))&&!confirm("未出題・不足の漢字、未校閲の辞書候補、または旧版の意味未登録の問題があります。問題・正答を確認しましたか？"));
 }
 async function downloadPDF(){
  if(pdfBusy)return;
  pdfBusy=true;$("pdfTest").disabled=true;
  try{
   if(document.fonts?.ready)await document.fonts.ready;
   renderPreview();
   if($("printTest").disabled||!confirmOutput())return;
   const label=state.layout.title.trim()||"ことばのたね_"+state.quiz.config.count+"問漢字テスト",kind=state.layout.output==="answers"?"_解答":state.layout.output==="problems"?"_問題":"_問題と解答",file=(label+kind).replace(/[\\/:*?"<>|\x00-\x1f]/g,"_")+".pdf";
   const sheets=[...$("testPages").querySelectorAll(".sheet")],w=paperWidth,h=paperHeight;
   clearPDFLink();const key=outputKey();
   const result=await TestPDF.exportPages(sheets,w,h,(i,total,dpi)=>setStatus("pdfStatus","PDF作成中 "+i+" / "+total+"ページ（"+dpi+" dpi）"));
   if(key!==outputKey()){setStatus("pdfStatus","作成中に設定が変わったため、古いPDFの保存を中止しました。再度PDFを作成してください。",true);return;}
   pdfUrl=URL.createObjectURL(result.blob);pdfSnapshotKey=key;
   const link=$("pdfDownloadLink");link.href=pdfUrl;link.download=file;link.hidden=false;
   setStatus("pdfStatus",result.pages+"ページのPDFを作成しました（"+result.dpi+" dpi）。");
   link.click();
  }catch(error){setStatus("pdfStatus","直接PDF保存に失敗しました。印刷からPDF保存をお試しください。",true);console.warn("PDF export",error);}
  finally{pdfBusy=false;$("pdfTest").disabled=$("printTest").disabled;}
 }
 function print(){
  renderPreview();if($("printTest").disabled||!confirmOutput())return;
  const q=state.quiz;
  const old=document.title;document.title=state.layout.title.trim()||"ことばのたね_"+q.config.count+"問漢字テスト";try{window.print();}finally{document.title=old;}
 }
 const actions={
  generate:()=>generate(),"empty-test":startEmpty,"edit-close":closeEditor,"edit-apply":()=>applyEdit(false),"edit-apply-bank":()=>applyEdit(true),"open-bank":()=>{$("bankBox").open=true;$("bankBox").scrollIntoView({block:"nearest",behavior:"smooth"});$("bankSearch").focus({preventScroll:true});},reroll:()=>generate({reroll:true}),retry,variant,practice:()=>practice(false),dictionary,"add-words":addWords,
  "review-test":reviewTest,"review-related":reviewRelated,"review-practice":()=>practice(true),
  "review-clear":()=>{state.review=[];renderQuiz();persist();},
  "review-all":()=>{if(!dirty()&&E.check(state.quiz).complete){state.review=state.quiz.questions.map(E.reviewKey);renderQuiz();persist();}},
  "clear-kanji":()=>setConfig("kanji",[]),"select-words":()=>setConfig("wordIds",unique([...state.config.wordIds,...visibleWords.slice(0,1000).map(w=>w.id)])),"clear-words":()=>setConfig("wordIds",[]),
  support:()=>{state.layout=normalizeLayout({...state.layout,support:true,density:"roomy",cell:17});renderAll();},
  save:()=>saveEntry("test"),template:()=>saveEntry("template"),"save-unit":saveUnit,
  export:()=>downloadJSON({schema:SCHEMA,kind:"draft",snapshot:snapshot()},state.saveName||state.layout.title||"ことばのたね_作業中"),
  backup:()=>downloadJSON({schema:SCHEMA,kind:"backup",entries:library},"ことばのたね_全保存"),
  import:()=>$("importFile").click(),print,"download-pdf":downloadPDF,
  "move-toggle":()=>{if(!state.quiz||dirty())return;if(editSession&&!confirm("編集中の入力を破棄して並べ替えますか？"))return;moveMode=!moveMode;moveFrom=-1;if(moveMode)closeEditor();renderQuiz();setStatus("moveStatus","");},
  "move-go":()=>{if(moveFrom>=0)moveQuestion(moveFrom,Number($("moveDestination").value)-1);},first:()=>showPage(0),prev:()=>showPage(pageIndex-1),next:()=>showPage(pageIndex+1),last:()=>showPage(previewTotal-1)
 };
 document.addEventListener("click",event=>{
  const b=event.target.closest("button");if(!b||b.disabled)return;
  const d=b.dataset;
  if(d.cfg){
   if(d.cfg==="count"){countFree=d.value==="free";if(countFree){if([10,50].includes(state.config.count))setConfig("count",20);else renderControls();$("customCount").focus();return;}}
   const v=["count","kanjiCount"].includes(d.cfg)?Number(d.value):d.value;setConfig(d.cfg,v);
  }else if(d.layout){if(d.layout==="cell"||d.layout==="density")state.layout.support=false;setLayout(d.layout,d.layout==="cell"?Number(d.value):d.value);}
  else if(d.previewOutput){setLayout("output",d.previewOutput);}
  else if(d.grade){const n=Number(d.grade),list=state.config.grades.includes(n)?state.config.grades.filter(x=>x!==n):[...state.config.grades,n];if(list.length)setConfig("grades",list);}
  else if(d.kanji){const k=d.kanji;setConfig("kanji",state.config.kanji.includes(k)?state.config.kanji.filter(x=>x!==k):[...state.config.kanji,k]);}
  else if(d.mix){const ratio=d.mix==="one"?.3:d.mix==="two"?.7:.5;setConfig("readCount",Math.round(state.config.count*ratio));}
  else if(d.quick)quick(d.quick);
  else if(d.movePick!==undefined){moveFrom=Number(d.movePick);$("moveDestination").value=String(moveFrom+1);renderQuiz();$("moveDestination").focus();}
  else if(d.moveUp!==undefined)moveQuestion(Number(d.moveUp),Number(d.moveUp)-1);
  else if(d.moveDown!==undefined)moveQuestion(Number(d.moveDown),Number(d.moveDown)+1);
  else if(d.editQuestion!==undefined)openEditor(Number(d.editQuestion));
  else if(d.bankSave!==undefined)saveBank(Number(d.bankSave));
  else if(d.bankPick)pickBank(d.bankPick);
  else if(d.editFocus&&editSession){const k=d.editFocus;editSession.focus=editSession.focus.includes(k)?editSession.focus.filter(x=>x!==k):[...editSession.focus,k];updateEditor();}
  else if(d.editSubject&&editSession){editSession.subject=d.editSubject;updateEditor();}
  else if(d.review!==undefined){const q=state.quiz?.questions[Number(d.review)];if(q&&!dirty()&&E.check(state.quiz).complete){const key=E.reviewKey(q);state.review=state.review.includes(key)?state.review.filter(k=>k!==key):[...state.review,key];const top=$("questionList").scrollTop;renderQuiz();$("questionList").scrollTop=top;document.querySelector('[data-review="'+Number(d.review)+'"]')?.focus({preventScroll:true});persist();}}
  else if(d.lock!==undefined){const q=state.quiz?.questions[Number(d.lock)];if(q&&!dirty()){q.locked=!q.locked;renderQuiz();persist();}}
  else if(d.replace!==undefined){if(!state.quiz||dirty())return;const i=Number(d.replace),q=E.replace(state.quiz,allWords(state.quiz.config),i);if(q){closeEditor();state.quiz.questions[i]=q;renderAll();setStatus("generationStatus",(i+1)+"問目を入れ替えました。");}else setStatus("generationStatus","入れ替え候補がありません。範囲や熟語の選択を広げてください。",true);}
  else if(d.unitLoad)useUnit(d.unitLoad,false);
  else if(d.unitAppend)useUnit(d.unitAppend,true);
  else if(d.load)loadEntry(library.find(e=>e.id===d.load));
  else if(d.exportEntry){const e=library.find(x=>x.id===d.exportEntry);if(e)exportEntry(e);}
  else if(d.delete){const e=library.find(x=>x.id===d.delete);if(e&&confirm("「"+e.name+"」を削除しますか？")&&persistLibrary(library.filter(x=>x.id!==e.id))){renderLibrary();setStatus(e.kind==="question"?"bankStatus":e.kind==="range"?"unitStatus":"saveStatus","削除しました。");}}
  else if(d.action&&actions[d.action])actions[d.action]();
 });
 $("editWord").addEventListener("input",()=>updateEditor(true));
 $("editWholeWord").addEventListener("click",()=>{if(!editSession)return;const field=$("editParts");field.value=field.value==="一括"?"":"一括";updateEditor(true);if(!field.value)field.focus();});
 for(const id of ["editReading","editMeaning","editParts","editSentence"])$(id).addEventListener("input",()=>updateEditor());
 $("bankSearch").addEventListener("input",e=>{bankSearch=e.target.value;renderBank();});
 $("customCount").addEventListener("change",e=>{setConfig("count",e.target.value===""?state.config.count:Number(e.target.value));e.target.value=state.config.count;});
 $("kanjiQuantity").addEventListener("change",e=>{setConfig("kanjiCount",e.target.value===""?state.config.kanjiCount:Number(e.target.value));e.target.value=state.config.kanjiCount;});
 $("kanjiInput").addEventListener("input",e=>setConfig("kanji",unique(chars(e.target.value).filter(k=>gradeMap.has(k)))));
 $("kanjiFilter").addEventListener("input",renderKanji);
 $("wordSearch").addEventListener("input",renderWords);
 $("selectedWordsOnly").addEventListener("change",renderWords);
 $("wordList").addEventListener("change",e=>{if(!e.target.matches("[data-word]"))return;const id=decodeURIComponent(e.target.dataset.word);setConfig("wordIds",e.target.checked?unique([...state.config.wordIds,id]):state.config.wordIds.filter(x=>x!==id));});
 $("knownOnly").addEventListener("change",e=>setConfig("knownOnly",e.target.checked));
 $("readCount").addEventListener("input",e=>setConfig("readCount",Number(e.target.value)));
 $("testTitle").addEventListener("input",e=>{state.layout.title=text(e.target.value);renderPreview();persist();});
 $("saveName").addEventListener("input",e=>{state.saveName=text(e.target.value);persist();});
 $("importFile").addEventListener("change",e=>importFile(e.target.files[0]));
 document.querySelectorAll("[data-layout-check]").forEach(b=>b.addEventListener("change",()=>setLayout(b.dataset.layoutCheck,b.checked)));
 window.addEventListener("resize",fit);
 window.addEventListener("pagehide",clearPDFLink);
 if(typeof ResizeObserver!=="undefined")new ResizeObserver(fit).observe($("previewViewport"));
 initControls();renderAll();
 if(document.fonts?.ready)document.fonts.ready.then(()=>{if(state.quiz)renderPreview();});
 if(!state.quiz&&state.config.kanjiMode==="random"&&state.config.wordMode==="auto")generate({quiet:true});
})();
