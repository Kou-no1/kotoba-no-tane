"use strict";
(()=>{
 const $=id=>document.getElementById(id),C=KanjiContrastCore,groups=C.prepare(KanjiContrastData,builtins,gradeOf);
 let grade=0,group=null,qs=[],index=0,answered=false,tone="color";
 const node=(tag,text="",cls="")=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(text,click,attrs={})=>{const b=node("button",text);b.type="button";for(const [k,v] of Object.entries(attrs))b.setAttribute(k,v);b.addEventListener("click",click);return b;};
 function comparison(g){
  const cards=node("div","","comparison");
  for(const e of g.entries){const c=node("article","","meaning-card");c.append(node("h3",e.word),node("p",e.cue,"meaning"),node("p",e.example,"example"));cards.append(c);}
  return cards;
 }
 function choose(g){
  group=g;qs=[];index=0;answered=false;$("learn").hidden=false;$("quiz").hidden=true;$("paper").hidden=false;
  $("sharedReading").textContent="「"+g.reading+"」";
  $("comparison").replaceChildren(...comparison(g).children);
  for(const b of $("groups").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.group===g.id));
 }
 function renderGroups(){
  const list=groups.filter(g=>!grade||g.grade===grade);
  $("groups").replaceChildren(...list.map(g=>{
   const b=button(g.reading+"　"+g.entries.map(e=>e.word).join("・"),()=>choose(g),{"data-group":g.id,"aria-pressed":String(group?.id===g.id)});
   b.append(node("small",g.grade+"年配当まで"));return b;
  }));
  $("groupCount").textContent=list.length+"組";
  if(list.length)choose(list.find(g=>g.id===group?.id)||list[0]);else{group=null;$("learn").hidden=true;$("quiz").hidden=true;$("paper").hidden=true;}
 }
 for(const g of [0,1,2,3,4,5,6])$("gradeChoices").append(button(g?g+"年":"すべて",()=>{grade=g;for(const b of $("gradeChoices").children)b.setAttribute("aria-pressed",String(Number(b.dataset.grade)===grade));renderGroups();},{"data-grade":g,"aria-pressed":String(g===0)}));
 function renderQuestion(){
  const q=qs[index];answered=false;$("progress").textContent=(index+1)+" / "+qs.length+"問";
  $("question").textContent=q.prompt;$("feedback").textContent="";$("feedback").className="feedback";$("nextQuestion").hidden=true;$("retry").hidden=true;
  $("answers").replaceChildren(...q.choices.map(choice=>button(choice,()=>{
   if(answered)return;answered=true;const result=C.judge(q,choice);
   for(const b of $("answers").children){b.disabled=true;if(b.dataset.choice===q.answer)b.dataset.result="correct";else if(b.dataset.choice===choice)b.dataset.result="wrong";}
   $("feedback").className="feedback "+(result.correct?"correct":"wrong");
   $("feedback").textContent=(result.correct?"正解！　":"もう一度意味を確認しよう。　答え："+result.answer+"。　")+result.reason;
   if(index+1<qs.length)$("nextQuestion").hidden=false;else $("retry").hidden=false;
  },{"data-choice":choice})));
 }
 function start(){if(!group)return;qs=C.questions(group);index=0;$("learn").hidden=true;$("quiz").hidden=false;renderQuestion();$("question").setAttribute("tabindex","-1");$("question").focus();}
 $("startQuiz").addEventListener("click",start);$("retry").addEventListener("click",start);$("nextQuestion").addEventListener("click",()=>{if(answered&&index+1<qs.length){index++;renderQuestion();$("question").focus();}});
 $("backLearn").addEventListener("click",()=>choose(group));
 function setTone(t){tone=t;$("color").setAttribute("aria-pressed",String(t==="color"));$("mono").setAttribute("aria-pressed",String(t==="mono"));}
 $("color").addEventListener("click",()=>setTone("color"));$("mono").addEventListener("click",()=>setTone("mono"));
 function print(includeAnswers){
  if(!group)return;
  const questions=C.questions(group,()=>.35),root=$("contrastPrint"),pages=[];
  const id="B48-CONTRAST-"+group.id.toUpperCase();
  for(const answer of includeAnswers?[false,true]:[false]){
   const page=node("article","","contrast-sheet");page.dataset.kind=answer?"answer":"student";
   page.append(node("p","ことばのたね　｜　"+id,"print-brand"),node("h1","同じ読み・ちがう意味"+(answer?"　解説":"　ワーク")),node("p",group.grade+"年配当まで　「"+group.reading+"」"+(answer?"　指導・確認用":"　名前：________________"),"print-meta"));
   if(answer){page.append(node("h2","意味の比較"),node("div","「"+group.reading+"」","sound"),comparison(group));}
   else{
    page.append(node("h2","選ぶことば"));
    const bank=node("div","","print-bank");for(const e of group.entries)bank.append(node("span",e.word));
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
   page.append(node("p","出典：ことばのたね内蔵教材・独自の比較場面　｜　配当学年は文部科学省の教育漢字","print-credit"));pages.push(page);
  }
  root.dataset.tone=tone;root.replaceChildren(...pages);root.hidden=false;window.print();
 }
 $("printBoth").addEventListener("click",()=>print(true));$("printStudent").addEventListener("click",()=>print(false));
 window.addEventListener("afterprint",()=>{$("contrastPrint").hidden=true;});
 renderGroups();
})();