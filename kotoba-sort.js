"use strict";
(()=>{const C=window.KotobaSort,$=id=>document.getElementById(id);
 if(!C){$("feedback").textContent="教材を よみこめませんでした。";return;}
 let task,seed=0,stageIndex=0,selected=new Set(),solved=false,speechEpoch=0,timer=null;
 const stage=()=>C.stages[stageIndex];
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 function randomSeed(){try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}catch(_){return Date.now()>>>0;}}
 function stop(){speechEpoch++;if(timer!==null){clearTimeout(timer);timer=null;}try{window.speechSynthesis?.cancel();}catch(_){}}
 function audioNotice(text){$("audioStatus").textContent=text;$("audioStatus").hidden=!text;}
 function prompt(){if(stage()==="category")return task.label+"を ぜんぶ えらぼう。";if(stage()==="beats")return "なまえの おとが ふたつの えを ぜんぶ えらぼう。";return task.label+"で、なまえの おとが ふたつの えを ぜんぶ えらぼう。";}
 function art(item){const frame=node("span",undefined,"art"),img=document.createElement("img"),m=item.image;
  img.alt="";img.decoding="async";img.style.width=(m.cols||1)*100+"%";img.style.height=(m.rows||1)*100+"%";img.style.left=-(m.col||0)*100+"%";img.style.top=-(m.row||0)*100+"%";
  img.addEventListener("error",()=>{frame.replaceChildren(node("span",item.name+"（えが よみこめません）","missing"));},{once:true});img.src=m.src;frame.append(img);return frame;
 }
 function sync(){
  for(const b of $("cards").querySelectorAll("button")){const chosen=selected.has(b.dataset.cardId);b.setAttribute("aria-pressed",String(chosen));b.querySelector(".mark").textContent=chosen?"✓ えらんだ":"えらぶ";b.disabled=solved;}
  $("check").disabled=solved;$("reset").disabled=solved;
 }
 function showRound(){
  stop();audioNotice("");solved=false;selected=new Set();
  for(const s of document.querySelectorAll("[data-step]")){if(Number(s.dataset.step)===stageIndex)s.setAttribute("aria-current","step");else s.removeAttribute("aria-current");}
  $("roundTitle").textContent=(stageIndex+1)+" / 3　"+["なかまで わけよう","おとの かずで わけよう","ふたつの めじるしで わけよう"][stageIndex];
  $("changeNote").hidden=stageIndex===0;
  $("criteria").replaceChildren();
  if(stage()!=="beats")$("criteria").append(node("span",task.shortLabel,"criterion"));
  if(stage()!=="category")$("criteria").append(node("span","おとが ふたつ","criterion"));
  $("question").textContent=prompt();$("feedback").textContent="";$("reason").hidden=true;$("reasonRows").replaceChildren();$("next").hidden=true;
  $("cards").replaceChildren();
  for(const id of task.ids){const item=C.get(id),b=node("button",undefined,"card");b.type="button";b.dataset.cardId=id;b.setAttribute("aria-label",item.name);b.append(art(item),node("span",item.name,"name"),node("span","えらぶ","mark"));b.addEventListener("click",()=>{if(solved)return;if(selected.has(id))selected.delete(id);else selected.add(id);sync();$("feedback").textContent="";});$("cards").append(b);}
  sync();$("roundTitle").focus({preventScroll:true});
 }
 function begin(n){seed=n;task=C.make(seed);stageIndex=0;showRound();}
 $("check").addEventListener("click",()=>{
  if(solved)return;
  const result=C.evaluate(task,stage(),[...selected]);
  if(!result.correct){$("feedback").textContent=selected.size?"もういちど。めじるしに あう えを、ひとつずつ たしかめよう。":"あてはまる えを えらんでね。";return;}
  solved=true;sync();$("feedback").textContent=stageIndex===2?"できたね！ わけかたを 3つ ためせたよ。":"せいかい！ どうして えらんだか、たしかめよう。";
  for(const id of result.expected){const e=C.evidence(task,id),row=node("div",undefined,"reason-row");row.append(node("strong",C.get(id).name));
   if(stage()!=="beats")row.append(node("span","✓ "+task.shortLabel));
   if(stage()!=="category")row.append(node("span","✓ "+e.beats.join("・")+"（"+e.beats.length+"つ）"));
   $("reasonRows").append(row);
  }
  $("reason").hidden=false;$("next").hidden=false;$("next").textContent=stageIndex===2?"べつの 6まいで あそぶ":"つぎの わけかた";$("next").focus({preventScroll:true});
 });
 $("reset").addEventListener("click",()=>{if(!solved){selected.clear();sync();$("feedback").textContent="";$("cards").querySelector("button")?.focus({preventScroll:true});}});
 $("next").addEventListener("click",()=>{if(!solved)return;if(stageIndex===2)begin((seed+1)>>>0);else{stageIndex++;showRound();}});
 $("listen").addEventListener("click",()=>{
  stop();audioNotice("");const token=speechEpoch;
  const fallback=()=>{if(token!==speechEpoch)return;stop();audioNotice("おとなに、うえの ことばを よんでもらおう。");};
  try{const synth=window.speechSynthesis,voice=synth?.getVoices().find(v=>/^ja(?:-|$)/i.test(v.lang)&&v.localService===true);if(!voice||!window.SpeechSynthesisUtterance){fallback();return;}
   const u=new SpeechSynthesisUtterance(prompt());u.voice=voice;u.lang="ja-JP";u.rate=.85;u.onerror=fallback;u.onend=()=>{if(token===speechEpoch&&timer!==null){clearTimeout(timer);timer=null;}};timer=setTimeout(fallback,20000);synth.speak(u);
  }catch(_){fallback();}
 });
 $("stop").addEventListener("click",()=>{stop();audioNotice("");});document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});window.addEventListener("pagehide",stop);
 begin(randomSeed());
})();
