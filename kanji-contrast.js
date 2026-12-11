"use strict";
(()=>{
 const $=id=>document.getElementById(id),C=KanjiContrastCore,groups=C.prepare(KanjiContrastData,builtins,gradeOf),V=KanjiContrastVisuals;
 V.validate(groups,gradeOf);
 let grade=0,scope="exact",group=null,qs=[],index=0,answered=false,tone="color",pack=[],visible=[],session=[],showVisuals=true;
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
  $("visualCoverage").textContent=ready?"図は意味を説明するための模式図です。":"この組の場面図は準備中です。例文と意味で学べます。";
  $("showVisuals").disabled=!ready;$("hideVisuals").disabled=!ready;
  $("showVisuals").setAttribute("aria-pressed",String(showVisuals));$("hideVisuals").setAttribute("aria-pressed",String(!showVisuals));
 }
 $("showVisuals").addEventListener("click",()=>{showVisuals=true;renderComparison();});
 $("hideVisuals").addEventListener("click",()=>{showVisuals=false;renderComparison();});
 function choose(g){
  group=g;qs=[];index=0;answered=false;$("learn").hidden=false;$("quiz").hidden=true;$("paper").hidden=false;
  $("sharedReading").textContent="「"+g.reading+"」";
  renderComparison();
  for(const b of $("groups").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.group===g.id));
  renderPack();
 }
 function renderGroups(){
  const list=groups.filter(g=>!grade||(scope==="known"?g.grade<=grade:g.grade===grade));visible=list;
  $("groups").replaceChildren(...list.map(g=>{
   const b=button(g.reading+"　"+g.entries.map(e=>e.word).join("・"),()=>choose(g),{"data-group":g.id,"aria-pressed":String(group?.id===g.id)});
   b.append(node("small",g.grade+"年配当まで"));return b;
  }));
  $("groupCount").textContent=list.length+"組";
  if(list.length)choose(list.find(g=>g.id===group?.id)||list[0]);else{group=null;$("learn").hidden=true;$("quiz").hidden=true;$("paper").hidden=true;renderPack();}
 }
 for(const g of [0,1,2,3,4,5,6])$("gradeChoices").append(button(g?g+"年":"すべて",()=>{grade=g;for(const b of $("gradeChoices").children)b.setAttribute("aria-pressed",String(Number(b.dataset.grade)===grade));renderGroups();},{"data-grade":g,"aria-pressed":String(g===0)}));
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
  const q=qs[index];answered=false;$("progress").textContent=(index+1)+" / "+qs.length+"問";
  $("questionReading").textContent="読み：「"+q.reading+"」";$("question").textContent=q.prompt;$("feedback").textContent="";$("feedback").className="feedback";$("feedbackVisual").replaceChildren();$("nextQuestion").hidden=true;$("retry").hidden=true;
  $("answers").replaceChildren(...q.choices.map(choice=>button(choice,()=>{
   if(answered)return;answered=true;const result=C.judge(q,choice);
   for(const b of $("answers").children){b.disabled=true;if(b.dataset.choice===q.answer)b.dataset.result="correct";else if(b.dataset.choice===choice)b.dataset.result="wrong";}
   $("feedback").className="feedback "+(result.correct?"correct":"wrong");
   $("feedback").textContent=(result.correct?"正解！　":"もう一度意味を確認しよう。　答え："+result.answer+"。　")+result.reason;
   if(showVisuals){const fig=V.figure(document,q.groupId,q.answer);if(fig)$("feedbackVisual").append(fig);}
   if(index+1<qs.length)$("nextQuestion").hidden=false;else $("retry").hidden=false;
  },{"data-choice":choice})));
 }
 function start(selected){if(!selected?.length)return;session=selected.slice();qs=C.mixedQuestions(session);index=0;$("learn").hidden=true;$("quiz").hidden=false;renderQuestion();$("question").setAttribute("tabindex","-1");$("question").focus();}
 $("startQuiz").addEventListener("click",()=>start([group]));$("retry").addEventListener("click",()=>start(session));
 $("mixedQuiz").addEventListener("click",()=>{const plan=C.selectGroups(groups,pack);if(!plan.error)start(plan.groups);});$("nextQuestion").addEventListener("click",()=>{if(answered&&index+1<qs.length){index++;renderQuestion();$("question").focus();}});
 $("backLearn").addEventListener("click",()=>choose(group));
 function setTone(t){tone=t;$("color").setAttribute("aria-pressed",String(t==="color"));$("mono").setAttribute("aria-pressed",String(t==="mono"));}
 $("color").addEventListener("click",()=>setTone("color"));$("mono").addEventListener("click",()=>setTone("mono"));
 function print(includeAnswers,selected=[group]){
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
   if(answer)page.append(node("p","理由は例です。文の手がかりと意味を結び付けた妥当な説明を認めましょう。","print-note"));
   page.append(node("p","出典：ことばのたね内蔵教材・独自の比較場面・模式図　｜　配当学年は文部科学省の教育漢字","print-credit"));pages.push(page);
  }
  }
  pages.sort((a,b)=>Number(a.dataset.kind==="answer")-Number(b.dataset.kind==="answer"));
  root.dataset.tone=tone;root.replaceChildren(...pages);root.hidden=false;window.print();
 }
 $("printBoth").addEventListener("click",()=>print(true));$("printStudent").addEventListener("click",()=>print(false));
 function printSelected(includeAnswers){const plan=C.selectGroups(groups,pack);if(plan.error){$("packStatus").textContent=plan.error;return;}print(includeAnswers,plan.groups);}
 $("printPack").addEventListener("click",()=>printSelected(true));$("printPackStudent").addEventListener("click",()=>printSelected(false));
 window.addEventListener("afterprint",()=>{$("contrastPrint").hidden=true;});
 renderGroups();
})();