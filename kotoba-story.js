"use strict";
(()=>{const C=window.KotobaStory,$=id=>document.getElementById(id);
 if(!C){$("storyCards").textContent="おはなしを よみこめませんでした。";return;}
 const catalogue=C.catalogue(),node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 let task=null,index=0,selected=[],solved=false,epoch=0,timer=null;
 const question=()=>task.questions[index];
 function randomSeed(){try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}catch(_){return Date.now()>>>0;}}
 function notice(s){$("voiceStatus").textContent=s;$("voiceStatus").hidden=!s;}
 function stop(){epoch++;if(timer!==null){clearTimeout(timer);timer=null;}try{window.speechSynthesis?.cancel();}catch(_){}$("stopSpeech").disabled=true;}
 function revealText(show){$("storyText").hidden=!show;$("showText").setAttribute("aria-expanded",String(show));$("showText").textContent=show?"おはなしの ことばを とじる":"おはなしの ことばを みる";}
 function speak(text,story){
  stop();notice("");const token=epoch;
  const fallback=()=>{if(token!==epoch)return;stop();if(story)revealText(true);notice("おとが でないときは、がめんの ことばを おとなに よんでもらおう。");};
  try{const api=window.speechSynthesis,voice=api?.getVoices().find(v=>/^ja(?:[-_]|$)/i.test(v.lang)&&v.localService===true);
   if(!voice||!window.SpeechSynthesisUtterance){fallback();return;}
   const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang="ja-JP";u.rate=.85;u.onerror=fallback;u.onend=()=>{if(token===epoch){stop();notice("");}};
   timer=setTimeout(fallback,45000);$("stopSpeech").disabled=false;api.speak(u);
  }catch(_){fallback();}
 }
 function picture(id){const item=C.getItem(id),frame=node("span",undefined,"art"),img=document.createElement("img"),m=item.image;img.alt="";img.decoding="async";img.style.width=(m.cols||1)*100+"%";img.style.height=(m.rows||1)*100+"%";img.style.left=-(m.col||0)*100+"%";img.style.top=-(m.row||0)*100+"%";img.addEventListener("error",()=>frame.replaceChildren(node("span",item.name+"（えが よみこめません）","missing")),{once:true});img.src=m.src;frame.append(img);return frame;}
 function hasScenes(id){return window.KotobaStoryScenesReady===true&&Array.isArray(window.KotobaStoryIllustratedIds)&&window.KotobaStoryIllustratedIds.includes(id);}
 function scenePicture(eventId){
  if(!task||!hasScenes(task.id)||!/^e[0-2]$/.test(eventId))return null;
  const frame=node("span",undefined,"story-event-art"),img=document.createElement("img");
  // The surrounding button or slot retains the event text, including on failure.
  img.alt="";img.width=508;img.height=508;img.decoding="async";
  img.addEventListener("error",()=>{frame.replaceChildren(node("span","えが よみこめません","scene-missing"));},{once:true});
  img.src="./data/language/story-scenes/"+task.id+"-"+eventId+".webp";frame.append(img);return frame;
 }
 function focus(id){$(id).focus({preventScroll:true});$(id).scrollIntoView({block:"start",behavior:"auto"});}
 function clearReview(){$("finishReview").hidden=true;$("reviewScenes").replaceChildren();}
 function menu(){stop();clearReview();task=null;$("menu").hidden=false;$("activity").hidden=true;$("finish").hidden=true;focus("menuTitle");}
 function start(id,seed){
  stop();clearReview();task=C.make(id,seed);index=0;$("menu").hidden=true;$("activity").hidden=false;$("finish").hidden=true;$("activity").dataset.story=task.id;$("activity").dataset.seed=String(task.seed);
  $("activityTitle").textContent=task.title;$("vocabulary").replaceChildren(...task.items.map(id=>{const b=node("span",undefined,"vocab");b.append(picture(id),node("span",C.getItem(id).name));return b;}));
  $("storyText").replaceChildren(...task.sentences.map(text=>node("p",text)));revealText(document.documentElement.dataset.ktReadFirst==="true");showQuestion(false);focus("activityTitle");
 }
 function renderOrder(){
  const q=question();$("orderSlots").replaceChildren();
  for(let i=0;i<3;i++){const row=node("div",undefined,"slot");row.append(node("strong",(i+1)+"ばん"));if(selected[i]){const art=scenePicture(selected[i]);if(art)row.append(art);}row.append(node("span",selected[i]?q.options.find(o=>o.id===selected[i]).text:"ここに えらぶ"));$("orderSlots").append(row);}
  for(const b of $("options").querySelectorAll("button")){const active=selected.includes(b.dataset.option);b.disabled=solved||active;b.setAttribute("aria-pressed",String(active));}
  $("checkOrder").disabled=solved||selected.length!==3;$("resetOrder").disabled=solved;
 }
 function showQuestion(move=true){
  stop();notice("");selected=[];solved=false;const q=question();$("activity").dataset.question=q.id;
  $("progress").textContent=(index+1)+" / 4 もん";$("question").textContent=q.prompt;$("feedback").textContent="";$("feedback").dataset.outcome="";
  $("options").replaceChildren();$("evidence").replaceChildren();$("evidenceBox").hidden=true;$("nextQuestion").hidden=true;
  $("orderSlots").hidden=q.type!=="order";$("answerActions").hidden=q.type!=="order";
  const illustrated=q.type==="order"&&hasScenes(task.id);$("scenePrompt").hidden=!illustrated;$("options").classList.toggle("with-scenes",illustrated);
  q.options.forEach((o,i)=>{const b=node("button",undefined,"option");b.type="button";b.dataset.option=o.id;b.setAttribute("aria-label",o.text);b.append(node("span",(i+1)+".","number"));if(o.imageId)b.append(picture(o.imageId));if(illustrated){const art=scenePicture(o.id);if(art)b.append(art);}b.append(node("span",o.text,"option-text"));
   b.addEventListener("click",()=>{if(solved)return;if(q.type==="choice")judge([o.id]);else if(!selected.includes(o.id)){selected.push(o.id);renderOrder();$("feedback").textContent="";if(selected.length===3)$("checkOrder").focus({preventScroll:true});else $("options").querySelector("button:not(:disabled)")?.focus({preventScroll:true});}});$("options").append(b);
  });
  if(q.type==="order")renderOrder();if(move)focus("question");
 }
 function judge(answer){
  if(solved)return;const r=C.check(task,index,answer);
  $("feedback").dataset.outcome=r.correct?"correct":"retry";
  if(!r.correct){$("feedback").textContent=question().type==="order"?"もういちど、はじめ・つぎ・さいごを たしかめよう。":"もういちど、おはなしを きいて たしかめよう。";return;}
  stop();notice("");solved=true;$("feedback").textContent="できたね！ おはなしと くらべてみよう。";
  for(const b of $("options").querySelectorAll("button")){b.disabled=true;if(answer.includes(b.dataset.option))b.classList.add("correct");}
  if(question().type==="order")renderOrder();
  $("evidence").replaceChildren(...r.evidence.map(t=>node("p",t)));$("evidenceBox").hidden=false;
  $("nextQuestion").hidden=false;$("nextQuestion").textContent=index===3?"ふりかえりへ":"つぎの もんだい";$("nextQuestion").focus({preventScroll:true});
 }
 function finish(){
  stop();clearReview();
  const review=$("reviewScenes"),order=task.questions[3];
  for(const [i,id] of order.answer.entries()){
   const item=node("li",undefined,"review-scene"),label=node("strong",["はじめ","つぎ","さいご"][i],"review-stage");
   item.dataset.eventId=id;item.append(label);
   const art=scenePicture(id);if(art)item.append(art);
   item.append(node("p",task.sentences[order.evidence[i]],"review-sentence"));review.append(item);
  }
  $("finishReview").hidden=false;$("activity").hidden=true;$("finish").hidden=false;$("reflection").textContent=task.reflection;$("finishWork").href="./kotoba-story-work.html?story="+encodeURIComponent(task.id);focus("finishTitle");
 }
 for(const s of catalogue){const b=node("button",undefined,"story-card");b.type="button";b.dataset.storyId=s.id;b.append(picture(s.items[0]),node("span",s.title));if(hasScenes(s.id))b.append(node("span","3コマの えつき","small"));b.addEventListener("click",()=>start(s.id,randomSeed()));$("storyCards").append(b);}
 $("hearStory").addEventListener("click",()=>{if(task)speak(task.sentences.join(" "),true);});
 $("hearQuestion").addEventListener("click",()=>{if(task){const q=question();speak(q.prompt+" "+q.options.map((o,i)=>(i+1)+"ばん、"+o.text+"。").join(" "),false);}});
 $("stopSpeech").addEventListener("click",()=>{stop();notice("");});$("showText").addEventListener("click",()=>revealText($("storyText").hidden));
 $("checkOrder").addEventListener("click",()=>{if(!solved&&selected.length===3)judge(selected);});
 $("resetOrder").addEventListener("click",()=>{if(solved)return;selected=[];renderOrder();$("feedback").textContent="";$("options").querySelector("button")?.focus({preventScroll:true});});
 $("nextQuestion").addEventListener("click",()=>{if(!solved)return;if(index===3)finish();else{index++;showQuestion();}});
 $("nextStory").addEventListener("click",()=>{const i=catalogue.findIndex(x=>x.id===task.id);start(catalogue[(i+1)%catalogue.length].id,randomSeed());});
 $("back").addEventListener("click",menu);$("finishMenu").addEventListener("click",menu);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});window.addEventListener("pagehide",stop);
 const params=new URLSearchParams(location.search),id=params.get("story"),s=params.get("seed");if(catalogue.some(x=>x.id===id))start(id,/^\d{1,10}$/.test(s||"")&&Number(s)<=0xffffffff?Number(s):randomSeed());else menu();
})();
