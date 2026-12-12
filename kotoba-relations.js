"use strict";
(()=>{const C=window.KotobaRelations,$=id=>document.getElementById(id);if(!C){$("pairs").textContent="教材を 読みこめませんでした。";return;}
 const node=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
 let kind="opposite",pairId=null,task=null,index=0,solved=false,epoch=0,timer=null;
 const seed=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}catch(_){return Date.now()>>>0;}};
 const title=k=>k==="opposite"?"はんたいの 意味":"にた 意味・言いかえ";
 function focus(id,scroll=true){$(id).focus({preventScroll:true});if(scroll)$(id).scrollIntoView({block:"start",behavior:"auto"});}
 function notice(id,text){$(id).textContent=text;$(id).hidden=!text;}
 function stop(){epoch++;if(timer!==null){clearTimeout(timer);timer=null;}try{window.speechSynthesis?.cancel();}catch(_){}$("stopStudy").disabled=$("stopQuiz").disabled=true;}
 function clearAudio(){stop();notice("studyAudio","");notice("quizAudio","");}
 function speak(text,where){clearAudio();const token=epoch,noticeId=where==="study"?"studyAudio":"quizAudio",stopId=where==="study"?"stopStudy":"stopQuiz";const fallback=()=>{if(token!==epoch)return;stop();notice(noticeId,"おとが でないときは、がめんの ことばを おとなに よんでもらおう。");};
  try{const synth=window.speechSynthesis,voice=synth?.getVoices().find(v=>/^ja(?:[-_]|$)/i.test(v.lang)&&v.localService===true);if(!voice||!window.SpeechSynthesisUtterance){fallback();return;}const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang="ja-JP";u.rate=.85;u.onerror=fallback;u.onend=()=>{if(token===epoch){stop();notice(noticeId,"");}};timer=setTimeout(fallback,45000);$(stopId).disabled=false;synth.speak(u);}catch(_){fallback();}
 }
 function screen(id){clearAudio();for(const k of ["menu","study","quiz","finish"])$(k).hidden=k!==id;}
 function menu(k=kind){kind=k;pairId=null;task=null;screen("menu");for(const b of document.querySelectorAll("[data-kind]"))b.setAttribute("aria-pressed",String(b.dataset.kind===kind));$("kindIntro").textContent=kind==="opposite"?"同じ ものさしや 場面で、反対の 意味を くらべよう。":"意味が 近くても、使い方や ようすが ちがうよ。";
  $("pairs").replaceChildren();for(const p of C.catalogue(kind)){const b=node("button",undefined,"pair-card");b.type="button";b.dataset.pair=p.id;b.append(node("span",p.theme),node("strong",p.words.join(" ／ ")));b.addEventListener("click",()=>study(p.id));$("pairs").append(b);}focus("menuTitle");
 }
 function study(id){const p=C.get(id);kind=p.kind;pairId=id;task=null;screen("study");$("studyTitle").textContent=p.theme;$("relationLabel").textContent=title(kind);$("study").dataset.pair=id;$("wordCards").replaceChildren();
  for(const w of p.words){const card=node("div",undefined,"word-panel");card.append(node("strong",w.word,"word"),node("span",w.reading,"reading"),node("p",w.meaning,"meaning"),node("p",w.example,"example"));$("wordCards").append(card);}$("note").textContent=p.note;focus("studyTitle");
 }
 function start(id,n=seed()){pairId=id;task=C.make(kind,id,n);index=0;screen("quiz");$("quiz").dataset.seed=String(task.seed);$("quiz").dataset.kind=task.kind;$("quiz").dataset.pair=id||"";showQuestion();}
 function showQuestion(){clearAudio();solved=false;const q=task.questions[index],p=C.get(q.pairId);$("quiz").dataset.question=String(index);$("progress").textContent=(index+1)+" / "+task.questions.length+" もん";$("quizTheme").textContent=title(kind)+"・"+p.theme;$("prompt").textContent=q.prompt;$("options").replaceChildren();$("feedback").textContent="";$("feedback").dataset.outcome="";$("answerDetail").replaceChildren();$("answerDetail").hidden=true;$("next").hidden=true;
  for(const o of q.options){const b=node("button",undefined,"choice");b.type="button";b.dataset.option=o.id;b.append(node("strong",o.word,"word"),node("span",o.reading,"reading"));b.addEventListener("click",()=>answer(o.id));$("options").append(b);}focus("quizTitle");
 }
 function answer(id){if(solved)return;const r=C.check(task,index,id);$("feedback").dataset.outcome=r.correct?"correct":"retry";if(!r.correct){$("feedback").textContent="もういちど、文の ばめんや 意味を たしかめよう。";return;}
  clearAudio();solved=true;$("feedback").textContent="できたね！ 言い方の ちがいを たしかめよう。";$("answerDetail").append(node("strong",r.detail.answer.word+"（"+r.detail.answer.reading+"）"),node("p",r.detail.explain),node("p",r.detail.answer.example),node("p",r.detail.note));$("answerDetail").hidden=false;
  for(const b of $("options").querySelectorAll("button")){b.disabled=true;if(b.dataset.option===id)b.classList.add("correct");}$("next").hidden=false;$("next").textContent=index+1===task.questions.length?"ふりかえりへ":"つぎの もんだい";focus("next",false);
 }
 function finish(){screen("finish");$("finishText").textContent=title(task.kind)+"の "+task.questions.length+"問を たしかめたよ。";focus("finishTitle");}
 for(const b of document.querySelectorAll("[data-kind]"))b.onclick=()=>menu(b.dataset.kind);
 $("back").onclick=()=>menu();$("practice").onclick=()=>start(pairId);$("mix").onclick=()=>start(null);$("quizBack").onclick=()=>menu();$("finishMenu").onclick=()=>menu();$("retry").onclick=()=>start(task.id);$("next").onclick=()=>{if(!solved)return;if(index+1===task.questions.length)finish();else{index++;showQuestion();}};
 $("listenStudy").onclick=()=>{if(pairId){const p=C.get(pairId);speak(p.words.map(w=>w.reading+"。"+w.meaning+"。"+w.example).join(" "), "study");}};
 $("hearQuestion").onclick=()=>{if(task){const q=task.questions[index];speak(q.prompt.replace("（　）","どちらの ことばが 入るかな。")+" "+q.options.map((o,i)=>(i+1)+"ばん、"+o.reading+"。").join(" "),"quiz");}};
 $("stopStudy").onclick=$("stopQuiz").onclick=clearAudio;document.addEventListener("visibilitychange",()=>{if(document.hidden)clearAudio();});window.addEventListener("pagehide",clearAudio);
 const params=new URLSearchParams(location.search),k=params.get("kind"),id=params.get("pair");kind=k==="near"?"near":"opposite";if(C.catalogue(kind).some(p=>p.id===id))study(id);else menu(kind);
})();
