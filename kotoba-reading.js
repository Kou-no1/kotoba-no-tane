"use strict";
(()=>{const C=window.KotobaReading,$=id=>document.getElementById(id);if(!C){$("readingCards").textContent="教材を よみこめませんでした。";return;}
 const catalog=C.catalogue(),node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 let task=null,index=0,stage="answer",chosen=null,epoch=0,timer=null;
 const question=()=>task.questions[index];
 const seed=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}catch(_){return Date.now()>>>0;}};
 function focus(el,scroll=false){el.focus({preventScroll:true});if(scroll)el.scrollIntoView({block:"start",behavior:"auto"});}
 function notice(text){$("audioStatus").textContent=text;$("audioStatus").hidden=!text;}
 function stop(){epoch++;if(timer!==null){clearTimeout(timer);timer=null;}try{window.speechSynthesis?.cancel();}catch(_){}$("stop").disabled=true;}
 function speak(text){stop();notice("");const token=epoch;const fallback=()=>{if(epoch!==token)return;stop();notice("おとが でないときは、がめんの 文を おとなに よんでもらおう。");};try{const api=window.speechSynthesis,voice=api?.getVoices().find(v=>/^ja(?:[-_]|$)/i.test(v.lang)&&v.localService===true);if(!voice||!window.SpeechSynthesisUtterance){fallback();return;}const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang="ja-JP";u.rate=.85;u.onerror=fallback;u.onend=()=>{if(token===epoch){stop();notice("");}};timer=setTimeout(fallback,60000);$("stop").disabled=false;api.speak(u);}catch(_){fallback();}}
 function feedback(text,outcome=""){$("feedback").textContent=text;$("feedback").dataset.outcome=outcome;}
 function renderPassage(){const groups=[];let i=0;for(const p of task.paragraphs){const group=node("div",undefined,"passage-group");group.append(node("p",(groups.length+1)+"だんらく","small"));for(const line of p){const b=node("button",undefined,"sentence");b.type="button";b.dataset.sentence=String(i);b.setAttribute("aria-label",(i+1)+"ばん "+line);b.append(node("span",String(i+1),"number"),node("span",line));const pos=i++;b.addEventListener("click",()=>selectEvidence(pos));group.append(b);}groups.push(group);}$("passage").replaceChildren(...groups);}
 function sync(){
  for(const b of $("choices").querySelectorAll("button")){b.disabled=stage!=="answer";b.setAttribute("aria-pressed",String(b.dataset.option===chosen));}
  for(const b of $("passage").querySelectorAll("button")){b.disabled=stage!=="evidence";b.dataset.ready=String(stage==="evidence");if(stage!=="done")b.classList.remove("correct");}
  $("stage").textContent=stage==="answer"?"① こたえを えらぼう":stage==="evidence"?"② 手がかりの 文を えらぼう":"こたえと 文を たしかめたね";
  $("textHint").textContent=stage==="evidence"?"こたえが わかる 文を、1つ おしてね。":"文に ばんごうが ついているよ。";
  $("changeAnswer").hidden=stage!=="evidence";$("next").hidden=stage!=="done";
 }
 function showQuestion(move){stop();notice("");stage="answer";chosen=null;const q=question();$("activity").dataset.question=q.id;$("progress").textContent=(index+1)+" / 3　"+({fact:"できごと",reason:"りゆう",feeling:"きもち・ようす"}[q.kind]);$("question").textContent=q.prompt;$("choices").replaceChildren();$("explanation").hidden=true;$("explanation").replaceChildren();feedback("");for(const o of q.options){const b=node("button",o.text,"option");b.type="button";b.dataset.option=o.id;b.addEventListener("click",()=>selectAnswer(o.id));$("choices").append(b);}sync();if(move)focus($("question"),true);}
 function selectAnswer(id){if(stage!=="answer")return;const r=C.checkAnswer(task,index,id);if(!r.correct){feedback("もういちど おはなしを よんでみよう。","retry");return;}chosen=id;stage="evidence";feedback("こたえが みつかったね。つぎは、その 文を えらぼう。","answer");sync();focus($("passage").querySelector("button"),true);}
 function selectEvidence(i){if(stage!=="evidence")return;const r=C.checkEvidence(task,index,chosen,i);if(!r.correct){feedback("その こたえが わかる 文かな？ もういちど さがそう。","retry-evidence");focus($("feedback"),true);return;}stage="done";stop();notice("");feedback("できたね！ こたえの 手がかりが みつかったよ。","correct");sync();$("passage").querySelector('[data-sentence="'+i+'"]').classList.add("correct");$("explanation").replaceChildren(node("strong","たしかめた 文"),node("p",task.sentences[i]),node("p",r.explanation));$("explanation").hidden=false;$("next").textContent=index===2?"ふりかえりへ":"つぎの もんだい";focus($("next"),true);}
 function start(id,n){stop();task=C.make(id,n);index=0;$("menu").hidden=true;$("finish").hidden=true;$("activity").hidden=false;$("activity").dataset.story=task.id;$("activity").dataset.seed=String(task.seed);$("title").textContent=task.title;renderPassage();showQuestion(false);focus($("title"),true);}
 function menu(){stop();task=null;$("activity").hidden=true;$("finish").hidden=true;$("menu").hidden=false;focus($("menuTitle"),true);}
 function finish(){stop();$("activity").hidden=true;$("finish").hidden=false;$("reflection").textContent=task.reflection;$("simpleStory").href="./kotoba-story.html?story="+encodeURIComponent(task.source);focus($("finishTitle"),true);}
 for(const s of catalog){const b=node("button",undefined,"reading-card");b.type="button";b.dataset.reading=s.id;const img=document.createElement("img");img.alt="";img.width=76;img.height=76;img.addEventListener("error",()=>img.remove(),{once:true});img.src="./data/language/story-scenes/"+s.source+"-e0.webp";b.append(img,node("span",s.title));b.addEventListener("click",()=>start(s.id,seed()));$("readingCards").append(b);}
 $("feedback").tabIndex=-1;$("listen").onclick=()=>task&&speak(task.sentences.join(" "));$("hearQuestion").onclick=()=>task&&speak(question().prompt+" "+(stage==="answer"?question().options.map(o=>o.text+"。").join(" "):"こたえの 手がかりの 文を えらぼう。"));$("stop").onclick=()=>{stop();notice("");};
 $("changeAnswer").onclick=()=>{if(stage==="evidence"){stage="answer";chosen=null;feedback("");sync();focus($("choices").querySelector("button"),true);}};$("next").onclick=()=>{if(stage!=="done")return;if(index===2)finish();else{index++;showQuestion(true);}};
 $("nextStory").onclick=()=>start(catalog[(catalog.findIndex(s=>s.id===task.id)+1)%catalog.length].id,seed());$("menuBack").onclick=menu;$("returnMenu").onclick=menu;
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});window.addEventListener("pagehide",stop);
 const p=new URLSearchParams(location.search),id=p.get("story"),n=p.get("seed");if(catalog.some(s=>s.id===id))start(id,/^\d{1,10}$/.test(n||"")&&Number(n)<=0xffffffff?Number(n):seed());else menu();
})();
