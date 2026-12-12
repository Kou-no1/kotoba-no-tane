"use strict";
(()=>{const C=window.KotobaExplain,$=id=>document.getElementById(id);if(!C){$("textCards").textContent="教材を よみこめませんでした。";return;}
 const catalog=C.catalogue(),node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 let task=null,index=0,stage="answer",chosen=null,epoch=0,timer=null;
 const question=()=>task.questions[index];
 const seed=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}catch(_){return Date.now()>>>0;}};
 function focus(el,scroll=false){el.focus({preventScroll:true});if(scroll)el.scrollIntoView({block:"start",behavior:"auto"});}
 function notice(text){$("audioStatus").textContent=text;$("audioStatus").hidden=!text;}
 function stop(){epoch++;if(timer!==null){clearTimeout(timer);timer=null;}try{window.speechSynthesis?.cancel();}catch(_){}$("stop").disabled=true;}
 function speak(text){
  stop();notice("");const token=epoch;const fallback=()=>{if(epoch!==token)return;stop();notice("おとが でないときは、がめんの 文を おとなに よんでもらおう。");};
  try{const api=window.speechSynthesis,voice=api?.getVoices().find(v=>/^ja(?:[-_]|$)/i.test(v.lang)&&v.localService===true);if(!voice||!window.SpeechSynthesisUtterance){fallback();return;}const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang="ja-JP";u.rate=.85;u.onerror=fallback;u.onend=()=>{if(token===epoch){stop();notice("");}};timer=setTimeout(fallback,60000);$("stop").disabled=false;api.speak(u);}catch(_){fallback();}
 }
 function feedback(text,outcome=""){$("feedback").textContent=text;$("feedback").dataset.outcome=outcome;}
 function renderPassage(){let i=0;const groups=task.paragraphs.map((p,g)=>{const group=node("div",undefined,"passage-group");group.append(node("p",(g+1)+"だんらく","small"));for(const line of p){const pos=i++,b=node("button",undefined,"sentence");b.type="button";b.dataset.sentence=String(pos);b.setAttribute("aria-label",(pos+1)+"ばん "+line);b.append(node("span",String(pos+1),"number"),node("span",line));b.addEventListener("click",()=>selectEvidence(pos));group.append(b);}return group;});$("passage").replaceChildren(...groups);}
 function sync(){
  for(const b of $("choices").querySelectorAll("button")){b.disabled=stage!=="answer";b.setAttribute("aria-pressed",String(b.dataset.option===chosen));}
  for(const b of $("passage").querySelectorAll("button")){b.disabled=stage!=="evidence";b.dataset.ready=String(stage==="evidence");if(stage!=="done")b.classList.remove("correct","support");}
  $("stage").textContent=stage==="answer"?({topic:"① 何についての 文？",detail:"② 文の 中から さがそう",summary:"③ 大切なことを まとめよう"}[question().kind]):stage==="evidence"?"こたえが わかる 文を えらぼう":"文と こたえを たしかめたね";
  $("textHint").textContent=stage==="evidence"?"こたえが わかる 文を 1つ おしてね。":"文には ばんごうが ついているよ。";$("changeAnswer").hidden=stage!=="evidence";$("next").hidden=stage!=="done";
 }
 function showQuestion(move){
  stop();notice("");stage="answer";chosen=null;const q=question();$("activity").dataset.question=q.id;$("progress").textContent=(index+1)+" / 3　"+({topic:"話題",detail:"くわしい こと",summary:"大切なこと"}[q.kind]);$("question").textContent=q.prompt;
  $("choices").replaceChildren();$("explanation").hidden=true;$("explanation").replaceChildren();feedback("");
  for(const o of q.options){const b=node("button",o.text,"option");b.type="button";b.dataset.option=o.id;b.addEventListener("click",()=>selectAnswer(o.id));$("choices").append(b);}sync();if(move)focus($("question"),true);
 }
 function reveal(result){
  stop();notice("");stage="done";sync();
  for(const i of result.evidence)$("passage").querySelector('[data-sentence="'+i+'"]').classList.add(question().kind==="detail"?"correct":"support");
  const list=node("ul",undefined,"evidence-list");for(const i of result.evidence)list.append(node("li",(i+1)+"ばん　"+task.sentences[i]));
  $("explanation").replaceChildren(node("strong",question().kind==="detail"?"たしかめた 文":"まとめる 手がかり"),list,node("p",result.explanation));$("explanation").hidden=false;
  feedback("できたね！ 文と こたえを くらべてみよう。","correct");$("next").textContent=index===2?"じぶんの ことばで つたえる":"つぎの もんだい";focus($("next"),true);
 }
 function selectAnswer(id){if(stage!=="answer")return;const result=C.check(task,index,id);if(!result.correct){feedback("もういちど 文を よんでみよう。","retry");return;}chosen=id;if(question().kind==="detail"){stage="evidence";feedback("こたえが みつかったね。その 文を えらぼう。","answer");sync();focus($("passage").querySelector("button"),true);}else reveal(result);}
 function selectEvidence(i){if(stage!=="evidence")return;const result=C.checkEvidence(task,index,chosen,i);if(!result.correct){feedback("その こたえが わかる 文かな？ もういちど さがそう。","retry-evidence");focus($("feedback"),true);return;}reveal(result);}
 function resetWriting(){$("writingFields").replaceChildren();$("example").replaceChildren();$("example").hidden=true;$("showExample").setAttribute("aria-expanded","false");$("showExample").textContent="書き方の れいを みる";$("clearConfirm").hidden=true;$("draftNotice").textContent="";}
 function start(id,n){stop();resetWriting();task=C.make(id,n);index=0;$("menu").hidden=true;$("finish").hidden=true;$("activity").hidden=false;$("activity").dataset.text=task.id;$("activity").dataset.seed=String(task.seed);$("title").textContent=task.title;renderPassage();showQuestion(false);focus($("title"),true);}
 function menu(){stop();resetWriting();task=null;$("activity").hidden=true;$("finish").hidden=true;$("menu").hidden=false;focus($("menuTitle"),true);}
 function finish(){
  stop();resetWriting();$("activity").hidden=true;$("finish").hidden=false;
  task.writing.forEach((prompt,i)=>{const w=node("div",undefined,"writing-field"),label=node("label",(i+1)+"　"+prompt),input=node("textarea"),count=node("span","0 / 120 もじ","small");input.id="draft"+i;input.rows=3;input.maxLength=120;input.autocomplete="off";label.htmlFor=input.id;input.addEventListener("input",()=>count.textContent=input.value.length+" / 120 もじ");w.append(label,input,count);$("writingFields").append(w);});
  $("readingWorkFinish").href="./kotoba-reading-work.html?kind=explain&text="+encodeURIComponent(task.id)+"&seed="+task.seed;
  focus($("finishTitle"),true);
 }
 catalog.forEach((t,i)=>{const b=node("button",undefined,"explain-card");b.type="button";b.dataset.text=t.id;b.append(node("span",String(i+1),"chapter"),node("strong",t.title));b.addEventListener("click",()=>start(t.id,seed()));$("textCards").append(b);});
 $("feedback").tabIndex=-1;$("listen").onclick=()=>task&&speak(task.sentences.join(" "));$("hearQuestion").onclick=()=>task&&speak(question().prompt+" "+(stage==="answer"?question().options.map(o=>o.text+"。").join(" "):"こたえが わかる 文を えらぼう。"));$("stop").onclick=()=>{stop();notice("");};
 $("changeAnswer").onclick=()=>{if(stage==="evidence"){stage="answer";chosen=null;feedback("");sync();focus($("choices").querySelector("button"),true);}};
 $("next").onclick=()=>{if(stage!=="done")return;if(index===2)finish();else{index++;showQuestion(true);}};
 $("showExample").onclick=()=>{if(!task)return;const show=$("example").hidden;$("example").replaceChildren();if(show){$("example").append(node("strong","たとえば、こんな 文"));for(const s of task.example)$("example").append(node("p",s));}$("example").hidden=!show;$("showExample").setAttribute("aria-expanded",String(show));$("showExample").textContent=show?"書き方の れいを とじる":"書き方の れいを みる";};
 $("clearDraft").onclick=()=>{$("clearConfirm").hidden=false;focus($("cancelClear"));};
 $("cancelClear").onclick=()=>{$("clearConfirm").hidden=true;focus($("clearDraft"));};
 $("confirmClear").onclick=()=>{for(const x of $("writingFields").querySelectorAll("textarea")){x.value="";x.dispatchEvent(new Event("input"));}$("clearConfirm").hidden=true;$("draftNotice").textContent="書いた 文を けしたよ。";focus($("draft0"));};
 $("nextText").onclick=()=>start(catalog[(catalog.findIndex(t=>t.id===task.id)+1)%catalog.length].id,seed());$("menuBack").onclick=menu;$("returnMenu").onclick=menu;
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});window.addEventListener("pagehide",()=>{stop();resetWriting();});
 const p=new URLSearchParams(location.search),id=p.get("text"),n=p.get("seed");if(catalog.some(t=>t.id===id))start(id,/^\d{1,10}$/.test(n||"")&&Number(n)<=0xffffffff?Number(n):seed());else menu();
})();
