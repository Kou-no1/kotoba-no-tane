"use strict";
(()=>{
 const $=id=>document.getElementById(id),C=KanjiContrastCore,groups=C.prepare(KanjiContrastData,builtins,gradeOf),V=KanjiContrastVisuals;
 V.validate(groups,gradeOf);
 const requestedGrade=new URLSearchParams(location.search).get("grade"),initialGrade=/^[1-6]$/.test(requestedGrade||"")?Number(requestedGrade):0;
 let grade=initialGrade,scope="exact",group=null,qs=[],index=0,answered=false,tone="color",pack=[],visible=[],session=[],showVisuals=true,courseGrade=initialGrade||1,activeCourse=null,courseIndex=0,attempts=[],reviewMode=false,paperPacket=null;
 const node=(tag,text="",cls="")=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(text,click,attrs={})=>{const b=node("button",text);b.type="button";for(const [k,v] of Object.entries(attrs))b.setAttribute(k,v);b.addEventListener("click",click);return b;};
 function comparison(g,withVisuals=true){
  const cards=node("div","","comparison");
  for(const e of g.entries){
   const c=node("article","","meaning-card");c.append(node("h3",e.word),node("p",e.cue,"meaning"));
   const fig=withVisuals?V.figure(document,g.id,e.word):null;if(fig)c.append(fig);
   c.append(node("p",e.example,"example"));cards.append(c);
  }
  return cards;
 }
 function renderComparison(){
  if(!group)return;
  $("comparison").replaceChildren(...comparison(group,showVisuals).children);
  const ready=group.entries.every(e=>V.get(group.id,e.word));
  $("visualCoverage").textContent=ready?"図は意味を説明するための模式図です。":"図が表示できない場合は、例文と意味で学べます。";
  $("showVisuals").disabled=!ready;$("hideVisuals").disabled=!ready;
  $("showVisuals").setAttribute("aria-pressed",String(showVisuals));$("hideVisuals").setAttribute("aria-pressed",String(!showVisuals));
 }
 $("showVisuals").addEventListener("click",()=>{showVisuals=true;renderComparison();});
 $("hideVisuals").addEventListener("click",()=>{showVisuals=false;renderComparison();});
 function choose(g,keepCourse=false){
  if(!keepCourse)activeCourse=null;
  group=g;qs=[];index=0;answered=false;attempts=[];reviewMode=false;paperPacket=null;$("learn").hidden=false;$("quiz").hidden=true;$("paper").hidden=false;
  $("sharedReading").textContent="「"+g.reading+"」";
  $("guidanceText").textContent=g.guidance;$("teachingGuidance").open=false;
  $("prerequisiteNote").textContent=g.prerequisite;$("prerequisiteNote").hidden=!g.prerequisite;
  renderComparison();
  for(const b of $("groups").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.group===g.id));
  renderPack();renderCourseProgress();
 }
 function renderGroups(){
  $("contrastHome").href="./kanji-home.html"+(grade?"?grade="+grade:"");
  const list=groups.filter(g=>!grade||(scope==="known"?g.grade<=grade:g.grade===grade));visible=list;
  $("groups").replaceChildren(...list.map(g=>{
   const b=button(g.reading+"　"+g.entries.map(e=>e.word).join("・"),()=>choose(g),{"data-group":g.id,"aria-pressed":String(group?.id===g.id)});
   b.append(node("small",g.grade+"年配当まで"));return b;
  }));
  $("groupCount").textContent=list.length+"組";
  if(list.length)choose(list.find(g=>g.id===group?.id)||list[0]);else{group=null;$("learn").hidden=true;$("quiz").hidden=true;$("paper").hidden=true;renderPack();}
 }
 for(const g of [0,1,2,3,4,5,6])$("gradeChoices").append(button(g?g+"年":"すべて",()=>{grade=g;for(const b of $("gradeChoices").children)b.setAttribute("aria-pressed",String(Number(b.dataset.grade)===grade));renderGroups();},{"data-grade":g,"aria-pressed":String(g===grade)}));
 function renderCourseProgress(){
  $("courseProgress").hidden=!activeCourse;
  if(!activeCourse)return;
  $("coursePosition").textContent=activeCourse.grade+"年配当・第"+activeCourse.number+"回　"+(courseIndex+1)+" / "+activeCourse.groups.length+"組";
  $("coursePrev").disabled=courseIndex===0;
  $("courseNext").disabled=courseIndex===activeCourse.groups.length-1;
 }
 function openCourse(c){
  // Align free-choice filters to the course, then retain an independent in-memory course.
  grade=c.grade;scope="exact";
  for(const b of $("gradeChoices").children)b.setAttribute("aria-pressed",String(Number(b.dataset.grade)===grade));
  $("scopeExact").setAttribute("aria-pressed","true");$("scopeKnown").setAttribute("aria-pressed","false");
  renderGroups();
  activeCourse=c;courseIndex=0;choose(c.groups[0],true);
  $("learn").scrollIntoView({block:"start"});
 }
 function renderCourses(){
  for(const b of $("courseGrades").children)b.setAttribute("aria-pressed",String(Number(b.dataset.courseGrade)===courseGrade));
  $("courseCards").replaceChildren(...C.courses(groups,courseGrade).map(c=>{
   const card=node("article","","course-card");card.dataset.course=c.id;
   card.append(node("p","第"+c.number+"回　"+c.groups.length+"組・"+c.questions+"問","course-kicker"),
    node("h3",c.groups.map(g=>g.reading).join("・")),
    node("p",c.groups.map(g=>g.entries.map(e=>e.word).join("／")).join("　"),"course-words"));
   const prerequisites=c.groups.filter(g=>g.prerequisite).map(g=>g.prerequisite);
   if(prerequisites.length)card.append(node("p",prerequisites.join("　"),"prerequisite-note"));
   const actions=node("div","","buttons");
   actions.append(button("見比べて学ぶ",()=>openCourse(c),{"class":"primary","data-course-start":c.id}),
    button("まとめ練習",()=>{openCourse(c);start(c.groups);},{"data-course-quiz":c.id}),
    button("家庭学習プリント",()=>print(true,c.groups,c),{"data-course-print":c.id}));
   card.append(actions,node("p","問題 "+c.groups.length+"枚・保護者用ガイド1枚・解説 "+c.groups.length+"枚","note"));return card;
  }));
 }
 for(let g=1;g<=6;g++)$("courseGrades").append(button(g+"年",()=>{courseGrade=g;renderCourses();},{"data-course-grade":g,"aria-pressed":String(g===courseGrade)}));
 $("coursePrev").addEventListener("click",()=>{if(activeCourse&&courseIndex>0){courseIndex--;choose(activeCourse.groups[courseIndex],true);}});
 $("courseNext").addEventListener("click",()=>{if(activeCourse&&courseIndex+1<activeCourse.groups.length){courseIndex++;choose(activeCourse.groups[courseIndex],true);}});
 $("courseQuiz").addEventListener("click",()=>{if(activeCourse)start(activeCourse.groups);});
 $("courseLeave").addEventListener("click",()=>{activeCourse=null;renderCourseProgress();});
 function renderPack(){
  const selected=pack.map(id=>groups.find(g=>g.id===id));
  $("packGroups").replaceChildren(...selected.map(g=>button(g.reading+"　×",()=>{pack=pack.filter(id=>id!==g.id);renderPack();$("packStatus").textContent="選択から外しました。";},{"data-pack-remove":g.id,"aria-label":g.reading+"を外す"})));
  if(!pack.length)$("packGroups").append(node("span","まだ選んでいません。","note"));
  $("addGroup").disabled=!group||pack.includes(group.id)||pack.length>=4;
  $("addVisible").disabled=!visible.length;
  for(const id of ["clearPack","mixedQuiz","printPack","printPackStudent"])$(id).disabled=!pack.length;
  const n=selected.reduce((a,g)=>a+g.entries.length,0);
  $("packSummary").textContent=pack.length+" / 4組　｜　"+n+"問　｜　問題 "+pack.length+"ページ・解説 "+pack.length+"ページ";
 }
 function addPack(ids){
  const next=[...new Set([...pack,...ids])],plan=C.selectGroups(groups,next);
  if(plan.error){$("packStatus").textContent=plan.error+" 選択はそのままです。";return;}
  pack=plan.groups.map(g=>g.id);renderPack();$("packStatus").textContent=pack.length+"組を選びました。";
 }
 function setScope(v){scope=v;$("scopeExact").setAttribute("aria-pressed",String(v==="exact"));$("scopeKnown").setAttribute("aria-pressed",String(v==="known"));renderGroups();}
 $("scopeExact").addEventListener("click",()=>setScope("exact"));$("scopeKnown").addEventListener("click",()=>setScope("known"));
 $("addGroup").addEventListener("click",()=>{if(group)addPack([group.id]);});
 $("addVisible").addEventListener("click",()=>addPack(visible.map(g=>g.id)));
 $("clearPack").addEventListener("click",()=>{pack=[];renderPack();$("packStatus").textContent="選択を解除しました。";});
 function renderQuestion(){
  const q=qs[index];answered=false;$("progress").textContent=(index+1)+" / "+qs.length+"問";$("progress").dataset.round=reviewMode?"review":"initial";
  $("roundSummary").hidden=true;$("retryMissed").hidden=true;$("reviewPaper").hidden=true;paperPacket=null;
  $("questionReading").textContent="読み：「"+q.reading+"」";$("question").textContent=q.prompt;$("feedback").textContent="";$("feedback").className="feedback";$("feedbackVisual").replaceChildren();$("nextQuestion").hidden=true;$("retry").hidden=true;
  $("answers").replaceChildren(...q.choices.map(choice=>button(choice,()=>{
   if(answered)return;const result=C.judge(q,choice);if(!result)return;answered=true;attempts.push({id:q.id,choice});
   for(const b of $("answers").children){b.disabled=true;if(b.dataset.choice===q.answer)b.dataset.result="correct";else if(b.dataset.choice===choice)b.dataset.result="wrong";}
   $("feedback").className="feedback "+(result.correct?"correct":"wrong");
   $("feedback").textContent=(result.correct?"正解！　":"もう一度意味を確認しよう。　答え："+result.answer+"。　")+result.reason;
   if(showVisuals){const fig=V.figure(document,q.groupId,q.answer);if(fig)$("feedbackVisual").append(fig);}
   if(index+1<qs.length)$("nextQuestion").hidden=false;else finishRound();
  },{"data-choice":choice})));
 }
 function finishRound(){
  const result=C.roundSummary(qs,attempts);if(!result.complete)return;
  $("roundSummary").hidden=false;$("summaryTitle").textContent=reviewMode?"復習のふり返り":"今回のふり返り";
  $("summaryCount").textContent=result.correct+" / "+result.total+"問 正解";
  $("summaryNote").textContent=result.missed.length?"文の手がかりと、正しい語の意味を確かめよう。別の文で練習できます。":"全問正解！ 別の日や別の場面でも、意味を確かめながら使ってみよう。";
  $("missedList").replaceChildren(...result.missed.map(q=>{
   const card=node("article","","missed-card");card.dataset.reviewWord=q.answer;
   card.append(node("p","選んだことば："+q.chosen,"missed-choice"),node("h4","答え："+q.answer),node("p",q.full),node("p",q.reason,"note"));
   return card;
  }));
  paperPacket=result.missed.length?C.reviewPacket(session,qs,attempts):null;
  $("reviewPaper").hidden=!paperPacket||!!paperPacket.error;
  $("reviewPrintStatus").textContent=paperPacket?.error||"";
  if(paperPacket&&!paperPacket.error)$("reviewPaperCount").textContent=paperPacket.questions.length+"問　｜　問題 "+paperPacket.pages.length+"枚・解説 "+paperPacket.pages.length+"枚";
  $("retryMissed").hidden=!result.missed.length;$("retry").hidden=false;$("retry").textContent=reviewMode?"元の組をはじめから練習":"この組をはじめから練習";
 }
 function startRound(questions,isReview){
  if(!questions.length)return;
  qs=questions;attempts=[];index=0;reviewMode=isReview;
  $("learn").hidden=true;$("quiz").hidden=false;renderQuestion();$("question").setAttribute("tabindex","-1");$("question").focus();
 }
 function start(selected){if(!selected?.length||selected.some(g=>!g))return;session=selected.slice();startRound(C.mixedQuestions(session),false);}
 $("startQuiz").addEventListener("click",()=>start([group]));$("retry").addEventListener("click",()=>start(session));
 $("retryMissed").addEventListener("click",()=>{const next=C.reviewQuestions(session,qs,attempts);if(next.length)startRound(next,true);});
 $("mixedQuiz").addEventListener("click",()=>{const plan=C.selectGroups(groups,pack);if(!plan.error){activeCourse=null;start(plan.groups);}});$("nextQuestion").addEventListener("click",()=>{if(answered&&index+1<qs.length){index++;renderQuestion();$("question").focus();}});
 $("backLearn").addEventListener("click",()=>choose(group,!!activeCourse));
 function setTone(t){tone=t;for(const id of ["color","reviewColor"])$(id).setAttribute("aria-pressed",String(t==="color"));for(const id of ["mono","reviewMono"])$(id).setAttribute("aria-pressed",String(t==="mono"));}
 $("color").addEventListener("click",()=>setTone("color"));$("mono").addEventListener("click",()=>setTone("mono"));
 $("reviewColor").addEventListener("click",()=>setTone("color"));$("reviewMono").addEventListener("click",()=>setTone("mono"));
 function printReview(includeAnswers){
  const packet=paperPacket;
  if(!packet||packet.error||!C.roundSummary(qs,attempts).complete)return;
  const pages=[],root=$("contrastPrint");
  for(const answer of includeAnswers?[false,true]:[false]){
   for(const [i,items] of packet.pages.entries()){
    const page=node("article","","contrast-sheet review-sheet");page.dataset.kind=answer?"answer":"student";page.dataset.packetPage=String(i+1);
    page.append(node("p","ことばのたね　｜　"+packet.worksheetId,"print-brand"),
      node("h1",answer?"ことばの使い分け　復習解説":"ことばの使い分け　復習ワーク"),
      node("p",packet.questions.length+"問　"+(i+1)+" / "+packet.pages.length+"枚　"+(answer?"指導・確認用":"名前：________________"),"print-meta"),
      node("p",answer?"正答・意味・図を照らし合わせよう。理由は一つの例です。":"場面に合う語を選んで書こう。文の手がかりに線を引き、選んだ理由を一つ書こう。","print-instruction"));
    for(const q of items){
     const item=node("section","","paper-question review-question");item.dataset.reviewQuestionId=q.id;item.dataset.reviewVariant=q.variant;item.dataset.number=String(q.number);
     item.append(node("p","第"+q.number+"問　読み：「"+q.reading+"」　"+q.grade+"年配当まで","review-question-meta"));
     if(answer){
      const body=node("div","","review-answer-layout"),text=node("div","","review-answer-copy");
      text.append(node("h3",q.full),node("p","答え："+q.answer,"paper-answer"),node("p",q.reason,"paper-reason"));
      body.append(text);const fig=V.figure(document,q.groupId,q.answer);if(fig)body.append(fig);item.append(body);
     }else{
      item.append(node("h3",q.prompt));
      const bank=node("div","","print-bank review-bank");for(const w of q.choices)bank.append(node("span",w));
      const lines=node("div","","reason-lines");lines.append(node("div"),node("div"));
      item.append(bank,node("p","理由：","paper-label"),lines);
     }
     page.append(item);
    }
    page.append(node("p",answer?"指導のヒント：手がかりを言葉にできるか確かめ、別の自然な説明も認めましょう。":"選択肢ありの練習です。解説を閉じて取り組みましょう。","print-note"),
     node("p","出典：ことばのたね内蔵教材・独自の比較場面・模式図　｜　配当学年は文部科学省の教育漢字","print-credit"));
    pages.push(page);
   }
  }
  root.dataset.tone=tone;root.replaceChildren(...pages);root.hidden=false;window.print();
  $("reviewPrintStatus").textContent="印刷画面を開きました。保存された練習記録はありません。";
 }
 $("reviewPrintBoth").addEventListener("click",()=>printReview(true));$("reviewPrintStudent").addEventListener("click",()=>printReview(false));
 function print(includeAnswers,selected=[group],course=null){
  if(!selected.length||selected.some(g=>!g))return;
  const root=$("contrastPrint"),pages=[];
  for(const g of selected){
  const questions=C.questions(g,()=>.35),id="B48-CONTRAST-"+g.id.toUpperCase();
  for(const answer of includeAnswers?[false,true]:[false]){
   const page=node("article","","contrast-sheet");page.dataset.kind=answer?"answer":"student";page.dataset.printGroup=g.id;
   page.append(node("p","ことばのたね　｜　"+id,"print-brand"),node("h1","同じ読み・ちがう意味"+(answer?"　解説":"　ワーク")),node("p",g.grade+"年配当まで　「"+g.reading+"」"+(answer?"　指導・確認用":"　名前：________________"),"print-meta"));
   if(answer){page.append(node("h2","意味の比較"),node("div","「"+g.reading+"」","sound"),comparison(g));}
   else{
    page.append(node("h2","選ぶことば"));
    const bank=node("div","","print-bank");for(const e of g.entries)bank.append(node("span",e.word));
    page.append(bank,node("p","（　）に合う語を選んで書こう。文中の手がかりに線を引き、理由を一つ書こう。","print-instruction"));
   }
   for(const [i,q] of questions.entries()){
    const item=node("section","","paper-question");item.dataset.questionId=q.id;
    item.append(node("h3",(i+1)+"　"+(answer?q.full:q.prompt)));
    if(answer)item.append(node("p","答え："+q.answer,"paper-answer"),node("p",q.reason,"paper-reason"));
    else {item.append(node("p","理由：","paper-label"));const lines=node("div","","reason-lines");lines.append(node("div"),node("div"));item.append(lines);}
    page.append(item);
   }
   if(answer){page.append(node("p","理由は例です。文の手がかりと意味を結び付けた妥当な説明を認めましょう。","print-note"));page.append(node("p","指導のヒント："+g.guidance+(g.prerequisite?" "+g.prerequisite:""),"teacher-note"));}
   page.append(node("p","出典：ことばのたね内蔵教材・独自の比較場面・模式図　｜　配当学年は文部科学省の教育漢字","print-credit"));pages.push(page);
  }
  }
  pages.sort((a,b)=>Number(a.dataset.kind==="answer")-Number(b.dataset.kind==="answer"));
  if(course&&includeAnswers){
   const guide=node("article","","contrast-sheet course-guide");guide.dataset.kind="guide";
   guide.append(node("p","ことばのたね　｜　B48-COURSE-"+course.id.toUpperCase(),"print-brand"),node("h1","家庭学習の進め方"),node("p",course.grade+"年配当・第"+course.number+"回　"+course.groups.length+"組・"+course.questions+"問","print-meta"),
    node("h2","今日のことば"),node("p",course.groups.map(g=>g.reading+"："+g.entries.map(e=>e.word).join("・")).join("　")));
   for(const [n,title,body] of [["1","図と例文を見比べる","解説の図を見せ、何がちがうか子どもに話してもらいます。"],["2","問題用紙で確かめる","解説は閉じます。選んだ語を書き、手がかりに線を引きます。選択肢ありの練習です。"],["3","理由を話す","書いた理由と解説を見比べます。別の自然な理由も認めましょう。"],["4","身近な場面で使う","家庭の会話や本の中から、同じ読みの別の語を探してみます。"]]){
    const step=node("section","","guide-step");step.append(node("h3",n+"　"+title),node("p",body));guide.append(step);
   }
   guide.append(node("p","支援：必要なら解説に戻って確認します。見本を使ったか、自分で選べたかを分けて振り返りましょう。能力や学力はこの教材だけで判断できません。","print-note"),node("p","出典：ことばのたね内蔵教材・独自の比較場面・模式図　｜　配当学年は文部科学省の教育漢字","print-credit"));
   pages.splice(course.groups.length,0,guide);
  }
  root.dataset.tone=tone;root.replaceChildren(...pages);root.hidden=false;window.print();
 }
 $("printBoth").addEventListener("click",()=>print(true));$("printStudent").addEventListener("click",()=>print(false));
 function printSelected(includeAnswers){const plan=C.selectGroups(groups,pack);if(plan.error){$("packStatus").textContent=plan.error;return;}print(includeAnswers,plan.groups);}
 $("printPack").addEventListener("click",()=>printSelected(true));$("printPackStudent").addEventListener("click",()=>printSelected(false));
 window.addEventListener("afterprint",()=>{$("contrastPrint").hidden=true;});
 renderCourses();renderGroups();
})();