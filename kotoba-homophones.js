"use strict";
(()=>{const C=window.KotobaHomophones,$=id=>document.getElementById(id);if(!C){$("pairs").textContent="教材を よみこめませんでした。";return;}
 const node=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
 let kind="daily",groupId=null,variant=0,task=null,index=0,stage="meaning",chosen=null,epoch=0,timer=null;
 const seed=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}catch(_){return Date.now()>>>0;}};
 const q=()=>task.questions[index];
 function focus(id,scroll=true){$(id).focus({preventScroll:true});if(scroll)$(id).scrollIntoView({block:"start",behavior:"auto"});}
 function notice(t){$("audioStatus").textContent=t;$("audioStatus").hidden=!t;}
 function stop(){epoch++;if(timer!==null){clearTimeout(timer);timer=null;}try{window.speechSynthesis?.cancel();}catch(_){}$("stop").disabled=true;}
 function resetAudio(){stop();notice("");}
 function speak(text){resetAudio();const token=epoch;const fallback=()=>{if(token!==epoch)return;stop();notice("おとが でないときは、がめんの 文を おとなに よんでもらおう。");};try{const synth=window.speechSynthesis,voice=synth?.getVoices().find(v=>/^ja(?:[-_]|$)/i.test(v.lang)&&v.localService===true);if(!voice||!window.SpeechSynthesisUtterance){fallback();return;}const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang="ja-JP";u.rate=.85;u.onerror=fallback;u.onend=()=>{if(token===epoch)resetAudio();};timer=setTimeout(fallback,45000);$("stop").disabled=false;synth.speak(u);}catch(_){fallback();}}
 function screen(id){resetAudio();for(const k of ["menu","study","quiz","finish"])$(k).hidden=k!==id;}
 function syncVariant(){for(const b of document.querySelectorAll("button[data-variant]"))b.setAttribute("aria-pressed",String(Number(b.dataset.variant)===variant));}
 function menu(k=kind){kind=k;groupId=null;task=null;screen("menu");for(const b of document.querySelectorAll("button[data-kind]"))b.setAttribute("aria-pressed",String(b.dataset.kind===kind));syncVariant();$("homophoneWorkEntry").href="./kotoba-homophone-work.html?kind="+encodeURIComponent(kind);$("intro").textContent=kind==="daily"?"まずは 文を 読んで 意味を えらぶよ。むずかしい 漢字も、読みを 見て えらべるよ。":"既存の 学年コースの ことばを、文の 意味から たしかめるよ。";$("pairs").replaceChildren();
  for(const g of C.catalogue(kind)){const b=node("button",undefined,"pair-card");b.type="button";b.dataset.group=g.id;b.append(node("strong",g.reading),node("span",g.words.join(" ／ ")));if(g.grade)b.append(node("span",g.grade+"年の 漢字が 目安","small"));b.onclick=()=>study(g.id);$("pairs").append(b);}focus("menuTitle");
 }
 function study(id){const g=C.get(id);kind=g.kind;groupId=id;task=null;screen("study");$("studyTitle").textContent=g.reading;$("study").dataset.group=id;syncVariant();$("wordCards").replaceChildren();for(const e of g.entries){const card=node("div",undefined,"word-panel");card.append(node("strong",e[0],"word"),node("span",g.reading,"reading"),node("p",e[1],"meaning"));$("wordCards").append(card);}$("guidance").textContent=g.guidance;$("prerequisite").textContent=g.prerequisite||"";$("prerequisite").hidden=!g.prerequisite;focus("studyTitle");}
 function start(id){groupId=id;task=C.make(kind,id,variant,seed());index=0;screen("quiz");$("quiz").dataset.kind=kind;$("quiz").dataset.group=id||"";$("quiz").dataset.variant=String(task.variant);$("quiz").dataset.seed=String(task.seed);show();}
 function feedback(t,outcome=""){$("feedback").textContent=t;$("feedback").dataset.outcome=outcome;}
 function renderOptions(){const meaning=stage==="meaning",options=meaning?q().meaningOptions:q().spellingOptions;$("stage").textContent=meaning?"① 文に 合う 意味を えらぼう":stage==="spelling"?"② 意味に 合う 漢字の 表し方を えらぼう":"意味と 漢字を たしかめたね";$("quiz").dataset.step=stage;
  $("meaningChosen").hidden=meaning;$("meaningChosen").textContent=chosen?"えらんだ 意味： "+q().meaningOptions.find(o=>o.id===chosen).text:"";$("changeMeaning").hidden=stage!=="spelling";$("options").replaceChildren();
  for(const o of options){const b=node("button",o.text,"homophone-choice"+(meaning?"":" spelling"));b.type="button";b.dataset.option=o.id;b.disabled=stage==="done";if(stage==="done"&&o.id===q().answer)b.classList.add("correct");if(!meaning)b.append(node("small",q().reading));b.onclick=()=>answer(o.id);$("options").append(b);}
  $("next").hidden=stage!=="done";
 }
 function show(){resetAudio();stage="meaning";chosen=null;const item=q();$("quiz").dataset.question=String(index);$("progress").textContent=(index+1)+" / "+task.questions.length+" もん　れい文 "+(task.variant?"B":"A");$("reading").textContent="おなじ 読み："+item.reading;$("prompt").textContent=item.prompt;feedback("");$("answerDetail").hidden=true;$("answerDetail").replaceChildren();renderOptions();focus("quizTitle");}
 function answer(id){if(stage==="done")return;const r=C.check(task,index,stage,id);if(!r.correct){feedback(stage==="meaning"?"文の まえや うしろを、もういちど 読もう。":"えらんだ 意味と 漢字を くらべよう。","retry");return;}
  if(stage==="meaning"){chosen=id;stage="spelling";feedback("意味が わかったね。漢字の 表し方も えらぼう。","meaning");renderOptions();$("options").querySelector("button").focus({preventScroll:true});return;}
  resetAudio();stage="done";renderOptions();feedback("できたね！ 文の 手がかりを たしかめよう。","correct");$("answerDetail").replaceChildren(node("p",r.detail.full,"full"),node("p",r.detail.reason),node("p",r.detail.guidance));$("answerDetail").hidden=false;$("next").textContent=index+1===task.questions.length?"ふりかえりへ":"つぎの もんだい";focus("next",false);
 }
 function finish(){screen("finish");const link=$("homophoneWorkFinish");link.href="./kotoba-homophone-work.html?kind="+encodeURIComponent(task.kind)+(task.id?"&text="+encodeURIComponent(task.id)+"&variant="+task.variant+"&seed="+task.seed:"&variant="+task.variant);link.textContent=task.id?"この 組の プリント（同じ 問題） →":"組ごとの プリントを えらぶ →";$("finishText").textContent=task.questions.length+"問の 意味と 漢字を たしかめたよ。別の れい文でも 試してみよう。";focus("finishTitle");}
 for(const b of document.querySelectorAll("button[data-kind]"))b.onclick=()=>menu(b.dataset.kind);
 for(const b of document.querySelectorAll("button[data-variant]"))b.onclick=()=>{variant=Number(b.dataset.variant);syncVariant();};
 $("back").onclick=()=>menu();$("quizBack").onclick=()=>menu();$("practice").onclick=()=>start(groupId);$("mix").onclick=()=>start(null);$("finishMenu").onclick=()=>menu();$("another").onclick=()=>{variant=1-task.variant;start(task.id);};
 $("changeMeaning").onclick=()=>{if(stage==="spelling"){stage="meaning";chosen=null;feedback("");renderOptions();$("options").querySelector("button").focus();}};
 $("next").onclick=()=>{if(stage!=="done")return;if(index+1===task.questions.length)finish();else{index++;show();}};
 $("listen").onclick=()=>task&&speak(q().prompt.replaceAll("「","").replaceAll("」",""));$("stop").onclick=resetAudio;document.addEventListener("visibilitychange",()=>{if(document.hidden)resetAudio();});window.addEventListener("pagehide",resetAudio);
 const p=new URLSearchParams(location.search),k=p.get("kind"),id=p.get("group");kind=k==="school"?"school":"daily";if(C.catalogue(kind).some(g=>g.id===id))study(id);else menu(kind);
})();
