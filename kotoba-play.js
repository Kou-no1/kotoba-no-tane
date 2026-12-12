"use strict";
(() => {
 const D=window.KotobaPlayData,C=window.KotobaPlayCore,$=id=>document.getElementById(id);
 if(!D||!C){$("modeCards").textContent="あそびを よみこめませんでした。ページを ひらきなおしてください。";return;}
 const modeById=new Map(D.modes.map(m=>[m.id,m]));
 const safeStorage=(()=>{try{return window.localStorage;}catch(_){return null;}})();
 const loaded=C.readProgress(safeStorage);
 let progress=loaded.state,storageBlocked=!!loaded.warning,storageWarning=loaded.warning||"";
 let activity=null,epoch=0,selectedId=null,placements=[],groupSelection=new Set(),storyOrder=[],soundSelection=null;
 let help={},attempts=0,completed=false,sessionRecords=[],sessionMode=null,sessionLevel=1,beat=0,pendingImport=null,importEpoch=0;
 let utterance=null,speechEpoch=0,speechTimer=null,speechCount=0,rate=1;
 const voiceApi=window.speechSynthesis;
 const modeTitle=id=>modeById.get(id)?.title||"ことばあそび";
 const element=(tag,text,className)=>{const el=document.createElement(tag);if(text!==undefined&&text!==null)el.textContent=String(text);if(className)el.className=className;return el;};
 const clear=el=>el.replaceChildren();
 const freshHelp=()=>({hint:false,caption:false,replay:false,adultRead:false});
 const validSeed=value=>/^\d{1,10}$/.test(value||"")&&Number(value)>=0&&Number(value)<=4294967295;
 function randomSeed(){try{const a=new Uint32Array(1);window.crypto.getRandomValues(a);return a[0];}catch(_){return Date.now()>>>0;}}
 const nextSeed=seed=>(seed+1)>>>0;
 function persist(){
  if(!progress.saveEnabled||storageBlocked)return;
  const result=C.writeProgress(safeStorage,progress);
  if(!result.ok)storageWarning=result.warning||"この端末には保存できません。この回はそのまま遊べます。";
  renderProgress();
 }
 function rememberNext(next){progress.lastActivity=next?{mode:next.mode,seed:next.seed,level:next.level}:null;persist();}
 function picture(item,{learning=false,token=epoch}={}){
  const frame=element("span",null,"picture"),img=document.createElement("img"),meta=item.image;
  img.src=meta.src;img.alt="";img.decoding="async";img.width=512;img.height=512;
  img.style.width=(meta.cols||1)*100+"%";img.style.height=(meta.rows||1)*100+"%";
  img.style.left=-(meta.col||0)*100+"%";img.style.top=-(meta.row||0)*100+"%";
  img.addEventListener("error",()=>{
   const fallback=element("span",null,"picture-fallback");fallback.append(element("b",item.name),element("small","えが よみこめません"));frame.replaceChildren(fallback);
   if(learning&&token===epoch&&!completed){help.hint=true;$("mediaNotice").hidden=false;$("mediaNotice").textContent="えが よみこめませんでした。おとなに なまえを よんでもらうか、ほかの あそびを えらべます。";}
  },{once:true});
  frame.append(img);return frame;
 }
 function renderModes(){
  clear($("modeCards"));
  for(const mode of D.modes){
   const b=element("button",null,"mode-card");b.type="button";b.dataset.mode=mode.id;
   const ids=(mode.previewIds||[]).slice(0,2),preview=element("span",null,"mode-preview"+(ids.length>1?" two":""));preview.setAttribute("aria-hidden","true");
   for(const id of ids){const item=C.getItem(id);if(item)preview.append(picture(item));}
   if(mode.id==="listen"){const slots=element("span",null,"mini-slots");for(let n=0;n<3;n++)slots.append(element("span"));preview.append(slots);}
   const copy=element("span",null,"mode-copy");copy.append(element("strong",mode.title),element("span",mode.description,"mode-description"),element("span","この あそびを はじめる →","mode-action"));b.append(preview,copy);
   b.addEventListener("click",()=>startSession(mode.id,randomSeed(),1));$("modeCards").append(b);
  }
 }
 function scrollToHeading(el){el.focus({preventScroll:true});el.scrollIntoView({block:"start",behavior:"auto"});}
 function showModes(){stopSpeech();epoch++;activity=null;$("activity").hidden=true;$("summary").hidden=true;$("welcome").hidden=false;renderProgress();$("modeCards").querySelector("button")?.focus({preventScroll:true});$("welcome").scrollIntoView({block:"start"});}
 function startSession(mode,seed,level){
  if(!modeById.has(mode))return showModes();
  sessionMode=mode;sessionLevel=mode==="listen"&&Number(level)===2?2:1;sessionRecords=[];
  startActivity(mode,seed,sessionLevel);
 }
 function startActivity(mode,seed,level){
  stopSpeech();epoch++;activity=C.makeActivity(mode,seed,{level});
  selectedId=null;placements=[];groupSelection=new Set();storyOrder=[];soundSelection=null;attempts=0;completed=false;beat=0;help=freshHelp();speechCount=0;
  const modeDef=modeById.get(mode);
  $("welcome").hidden=true;$("summary").hidden=true;$("activity").hidden=false;
  Object.assign($("activity").dataset,{mode:activity.mode,seed:String(activity.seed),level:String(activity.level),activityId:activity.id});
  $("activityTitle").textContent=modeDef.title;$("sessionProgress").textContent=(sessionRecords.length+1)+" / 3　すきな ときに おわれるよ";
  $("question").textContent=activity.question;$("activityIntro").textContent=modeDef.goal||"";
  $("levelControls").hidden=mode!=="listen";for(const b of $("levelControls").querySelectorAll("button"))b.setAttribute("aria-pressed",String(Number(b.dataset.level)===activity.level));
  $("captionText").textContent=activity.speech;$("captionText").hidden=true;$("captionToggle").setAttribute("aria-expanded","false");$("captionToggle").textContent="ことばを みる";$("adultRead").setAttribute("aria-pressed","false");
  $("hintPanel").hidden=true;clear($("hintPanel"));$("hintButton").setAttribute("aria-expanded","false");$("hintButton").textContent="てがかりを みる";
  $("result").textContent="";delete $("result").dataset.result;delete $("result").dataset.outcome;
  $("mediaNotice").hidden=true;$("mediaNotice").textContent="";$("nextActivity").hidden=true;$("nextActivity").textContent=sessionRecords.length===2?"ふりかえりを みる →":"つぎの あそびへ →";
  $("checkAnswer").hidden=mode==="describe"||mode==="story";$("checkAnswer").disabled=true;$("finishShared").hidden=!(mode==="describe"||mode==="story");$("finishShared").disabled=mode==="story";
  $("resetAnswer").hidden=mode==="describe";$("hintButton").disabled=false;$("resetAnswer").disabled=false;$("beatTap").disabled=false;$("beatReset").disabled=false;
  $("placementArea").hidden=!(mode==="listen"||mode==="story");$("soundArea").hidden=mode!=="sounds";$("conversation").hidden=!(mode==="describe"||mode==="story");
  $("choiceCards").classList.toggle("single",mode==="describe"||mode==="sounds");
  if(mode==="listen"){$("placementInstruction").textContent="えを おしてから、おく ばしょを おそう。";$("conversationLead").textContent="";}
  if(mode==="story"){$("placementInstruction").textContent="おはなしの じゅんばんに、3まいの えを おそう。";$("conversationLead").textContent="きみだけの おはなしを つくろう。";$("conversationNote").textContent="えは、おはなしの たね。ならべかたに、ひとつの こたえは ないよ。";}
  if(mode==="describe"){$("conversationLead").textContent="なまえを いわずに、どんな ものか つたえよう。";$("conversationNote").textContent="おとなや おともだちに きいてもらおう。いいかたは いろいろ あって いいよ。";}
  clear($("conversationPrompts"));if(mode==="describe"){["どんな かたち？","どこで みる？　なにを する？","どんな ところで わかった？"].forEach(t=>$("conversationPrompts").append(element("li",t)));}else if(mode==="story"){(activity.prompts||["だれが なにを した？","どうして？","つぎは どうなる？"]).forEach(t=>$("conversationPrompts").append(element("li",t)));}
  renderChoices();renderBoard();renderSound();renderVoice();rememberNext(activity);scrollToHeading($("activityTitle"));
 }
 function renderChoices(){
  clear($("choiceCards"));
  for(const id of activity.choiceIds){const item=C.getItem(id);if(!item)continue;
   const b=element("button",null,"choice-card");b.type="button";b.dataset.itemId=id;b.setAttribute("aria-label",item.name);
   const selected=activity.mode==="listen"?selectedId===id:activity.mode==="group"?groupSelection.has(id):activity.mode==="story"?storyOrder.includes(id):false;
   b.setAttribute("aria-pressed",String(selected));b.disabled=completed;
   if(activity.mode==="describe"||activity.mode==="sounds"){b.setAttribute("aria-label",item.name+"の え");b.removeAttribute("aria-pressed");b.tabIndex=-1;}
   b.append(picture(item,{learning:true}),element("span",item.name,"choice-label"));
   b.addEventListener("click",()=>selectItem(id));$("choiceCards").append(b);
  }
 }
 function selectItem(id){
  if(!activity||completed)return;
  if(activity.mode==="listen"){selectedId=id;$("placementInstruction").textContent=C.getItem(id).name+"を、どこに おく？";}
  else if(activity.mode==="group"){if(groupSelection.has(id))groupSelection.delete(id);else groupSelection.add(id);$("checkAnswer").disabled=groupSelection.size===0;}
  else if(activity.mode==="story"){const i=storyOrder.indexOf(id);if(i>=0)storyOrder.splice(i,1);else if(storyOrder.length<3)storyOrder.push(id);$("finishShared").disabled=storyOrder.length!==3;renderBoard();}
  else return;
  for(const b of $("choiceCards").querySelectorAll("button")){const value=activity.mode==="listen"?b.dataset.itemId===selectedId:activity.mode==="group"?groupSelection.has(b.dataset.itemId):storyOrder.includes(b.dataset.itemId);b.setAttribute("aria-pressed",String(value));}
  if(activity.mode==="story")focusAfterPlacement();
 }
 function focusAfterPlacement(){
  const choices=[...$("choiceCards").querySelectorAll("button:not(:disabled)")];
  const used=activity.mode==="listen"?placements.map(p=>p.itemId):storyOrder;
  const ready=activity.mode==="listen"?placements.length===activity.answer.length:storyOrder.length===3;
  const next=ready?$(activity.mode==="listen"?"checkAnswer":"finishShared"):choices.find(b=>!used.includes(b.dataset.itemId))||choices[0];
  next?.focus({preventScroll:true});
 }
 function renderBoard(){
  clear($("placementBoard"));if(!activity||!["listen","story"].includes(activity.mode))return;
  const names=activity.mode==="listen"?["ひだり","まんなか","みぎ"]:["はじめに","それから","さいごに"];
  for(let slot=0;slot<3;slot++){
   const b=element("button",null,"placement-slot");b.type="button";b.dataset.slot=String(slot);b.disabled=completed;
   const placed=activity.mode==="listen"?placements.find(p=>p.slot===slot):storyOrder[slot]?{itemId:storyOrder[slot]}:null;
   const order=activity.mode==="listen"&&placed?placements.indexOf(placed)+1:slot+1;
   b.append(element("span",names[slot],"slot-label"));
   if(placed){const item=C.getItem(placed.itemId);b.append(picture(item,{learning:true}),element("span",item.name),element("span",order+"ばんめ","slot-order"));b.setAttribute("aria-label",names[slot]+"、"+item.name+"、"+order+"ばんめ");}
   else{b.append(element("span","ここに おく","slot-order"));b.setAttribute("aria-label",names[slot]+"に おく");}
   b.addEventListener("click",()=>{
    if(completed)return;
    if(activity.mode==="story"){if(storyOrder[slot]){storyOrder.splice(slot,1);renderChoices();renderBoard();$("finishShared").disabled=true;focusAfterPlacement();}return;}
    if(!selectedId){$("placementInstruction").textContent="さきに、えの カードを おそう。";$("choiceCards").querySelector("button")?.focus({preventScroll:true});return;}
    placements=placements.filter(p=>p.itemId!==selectedId&&p.slot!==slot);placements.push({itemId:selectedId,slot});selectedId=null;
    $("placementInstruction").textContent="えを おしてから、おく ばしょを おそう。";renderChoices();renderBoard();$("checkAnswer").disabled=placements.length!==activity.answer.length;focusAfterPlacement();
   });$("placementBoard").append(b);
  }
  $("placementHistory").textContent=activity.mode==="listen"?placements.map((p,i)=>(i+1)+"ばんめ："+C.getItem(p.itemId).name+" → "+names[p.slot]).join("　／　"):storyOrder.map((id,i)=>(i+1)+"："+C.getItem(id).name).join(" → ");
 }
 function renderSound(){
  $("beatCount").textContent=String(beat);clear($("soundChoices"));
  for(let n=1;n<=6;n++){const b=element("button",String(n));b.type="button";b.dataset.count=String(n);b.setAttribute("aria-label",n+"こ");b.setAttribute("aria-pressed",String(soundSelection===n));b.disabled=completed;b.addEventListener("click",()=>{soundSelection=n;renderSound();$("checkAnswer").disabled=false;$("soundChoices").querySelector('[data-count="'+n+'"]').focus({preventScroll:true});});$("soundChoices").append(b);}
 }
 function resetAnswer(){
  if(!activity||completed)return;selectedId=null;placements=[];groupSelection.clear();storyOrder=[];soundSelection=null;beat=0;
  $("checkAnswer").disabled=true;$("finishShared").disabled=activity.mode==="story";$("placementInstruction").textContent=activity.mode==="story"?"おはなしの じゅんばんに、3まいの えを おそう。":"えを おしてから、おく ばしょを おそう。";
  renderChoices();renderBoard();renderSound();$("result").textContent="えらびなおせるよ。";delete $("result").dataset.result;delete $("result").dataset.outcome;
 }
 function showCaption(){
  if(!activity)return;help.caption=true;$("captionText").hidden=false;$("captionToggle").setAttribute("aria-expanded","true");$("captionToggle").textContent="ことばを とじる";
 }
 function hint(){
  if(!activity)return;help.hint=true;$("hintPanel").hidden=false;$("hintButton").setAttribute("aria-expanded","true");clear($("hintPanel"));
  if(activity.mode==="sounds"){
   const row=element("div",null,"morae");for(const token of activity.tokens){const span=element("span",token,/^[っんーッン]$/.test(token)?"special":"");row.append(span);}$("hintPanel").append(element("p","ひとつの まとまりで、1かい とん。"),row,element("p","のばす おとも、つまる おとも、1つぶん。"));
  }else if(activity.mode==="listen"){
   $("hintPanel").append(element("p","がめんを みている きみから みて、ひだり・まんなか・みぎ。"));for(const [i,p] of activity.answer.entries())$("hintPanel").append(element("p",(i+1)+"ばんめ："+C.getItem(p.itemId).name+"を「"+["ひだり","まんなか","みぎ"][p.slot]+"」へ。"));
  }else if(activity.mode==="group"){
   const rule=(D.rules||[]).find(r=>r.id===activity.ruleId);$("hintPanel").append(element("p",rule?.explanation||activity.explanation||"えの かたちや、どこに あるかを くらべてみよう。"));
  }else{for(const t of activity.prompts||[])$("hintPanel").append(element("p",t));}
 }
 function resultText(text,outcome){$("result").textContent=text;$("result").dataset.result=outcome;$("result").dataset.outcome=outcome;}
 function makeRecord(result){return {id:activity.id,mode:activity.mode,seed:activity.seed,level:activity.level,result,attempts,help:{...help},completedAt:new Date().toISOString()};}
 function record(result){
  const row=makeRecord(result);sessionRecords.push(row);progress.records.push(row);progress.records=progress.records.slice(-100);completed=true;
  rememberNext(result==="retry"?activity:sessionRecords.length>=3?null:{mode:activity.mode,seed:nextSeed(activity.seed),level:activity.level});renderProgress();
  $("checkAnswer").hidden=true;$("finishShared").hidden=true;$("nextActivity").hidden=false;$("nextActivity").textContent=sessionRecords.length>=3?"ふりかえりを みる →":"つぎの あそびへ →";
  $("hintButton").disabled=true;$("resetAnswer").disabled=true;$("beatTap").disabled=true;$("beatReset").disabled=true;
  for(const b of $("choiceCards").querySelectorAll("button"))b.disabled=true;for(const b of $("placementBoard").querySelectorAll("button"))b.disabled=true;for(const b of $("soundChoices").querySelectorAll("button"))b.disabled=true;
 }
 function check(){
  if(!activity||completed)return;attempts=Math.min(100,attempts+1);
  const answer=activity.mode==="listen"?placements:activity.mode==="group"?[...groupSelection]:soundSelection;
  const r=C.checkAnswer(activity,answer);
  if(r.correct){resultText(r.feedback||"たしかめられたね！", "correct");record("correct");}
  else{resultText(r.feedback||"もういちど、てがかりを たしかめよう。","retry");}
 }
 function shared(){
  if(!activity||completed||(activity.mode==="story"&&storyOrder.length!==3))return;
  attempts=1;resultText("おはなし できたね。おもしろかった ことを、もうひとつ つたえてみよう。","shared");record("shared");
 }
 function showSummary(){
  stopSpeech();epoch++;$("activity").hidden=true;$("welcome").hidden=true;$("summary").hidden=false;clear($("summaryRows"));
  if(!sessionRecords.length)$("summaryRows").append(element("li","きょうは ここまで。つづきは、いつでも あそべるよ。"));
  for(const [i,r] of sessionRecords.entries()){
   const li=element("li");li.append(element("strong",(i+1)+"　"+modeTitle(r.mode)),element("span",recordLabel(r)));$("summaryRows").append(li);
  }
  const current=modeById.get(sessionMode),next=modeById.get(current?.nextMode)||D.modes[0];
  $("recommendedAction").dataset.mode=next.id;$("recommendedAction").textContent="つぎは「"+next.title+"」→";
  $("recommendationReason").textContent="いまの あそびから、べつの つたえかたを ためす おすすめです。すきな あそびも えらべます。";
  const item=activity?.targetId?C.getItem(activity.targetId):activity?.choiceIds?.length?C.getItem(activity.choiceIds[0]):null;
  $("homeActivity").textContent=item?.homePrompt||"おうちでも、みぢかな ものを ひとつ えらんで、とくちょうを つたえてみよう。";
  $("relatedKanji").href=item?.kanji?"./kanji-library.html?kanji="+encodeURIComponent(item.kanji):"./kanji-library.html";
  scrollToHeading($("summaryTitle"));
 }
 function recordLabel(r){
  const labels=[];if(r.help.hint)labels.push("ヒント");if(r.help.caption)labels.push("ことばの表示");if(r.help.replay)labels.push("くり返し再生");if(r.help.adultRead)labels.push("大人の読み上げ");
  const outcome=r.result==="shared"?"お話した（本人・保護者の振り返り）":r.result==="retry"?"途中まで取り組んだ":r.attempts>1?"選び直して確かめた":"確かめた";
  return outcome+" ／ "+(labels.length?labels.join("・")+"を使用":"ヒント・字幕等の使用なし")+(r.result!=="shared"?" ／ "+r.attempts+"回確かめた":"");
 }
 function renderProgress(){
  $("saveEnabled").checked=progress.saveEnabled;$("saveEnabled").disabled=storageBlocked;
  $("progressStatus").textContent=storageWarning||(progress.saveEnabled?"この端末に保存します。記録は最大100件です。":"この回だけの記録です。ページを閉じると、この回の変更は残りません。");
  $("continueActivity").hidden=!progress.lastActivity;
  clear($("records"));if(progress.records.length){$("records").append(element("p","活動の記録："+progress.records.length+"件（最近の5件）"));const ul=element("ul");for(const r of progress.records.slice(-5).reverse()){const li=element("li");li.append(element("strong",modeTitle(r.mode)+"　"),element("span",recordLabel(r)));ul.append(li);}$("records").append(ul);}else $("records").append(element("p","まだ活動の記録はありません。","small"));
 }
 function localVoice(){try{return voiceApi?.getVoices().find(v=>v.localService===true&&/^ja(?:[-_]|$)/i.test(v.lang))||null;}catch(_){return null;}}
 function renderVoice(){
  $("speechStop").disabled=!utterance;
  if(!activity)return;
  if(localVoice())$("voiceStatus").textContent="「きく」で はじまり、「とめる」で とまるよ。";
  else $("voiceStatus").textContent="おとが でないときは、おとなに よんでもらおう。";
 }
 function stopSpeech(){
  speechEpoch++;if(speechTimer)clearTimeout(speechTimer);speechTimer=null;utterance=null;
  try{voiceApi?.cancel();}catch(_){}$("speechStop").disabled=true;$("speechPlay").removeAttribute("aria-busy");
 }
 function speechFallback(message){
  if(!activity)return;$("voiceStatus").textContent=message||"おとを だせませんでした。ことばを みて、おとなに よんでもらおう。";showCaption();
 }
 function playSpeech(){
  if(!activity)return;const voice=localVoice();stopSpeech();speechCount++;if(speechCount>1)help.replay=true;
  if(!voice||!window.SpeechSynthesisUtterance){speechFallback();return;}
  const token=speechEpoch,activityToken=epoch,u=new SpeechSynthesisUtterance(activity.speech);utterance=u;u.voice=voice;u.lang="ja-JP";u.rate=rate;u.pitch=1;u.volume=1;
  $("speechPlay").setAttribute("aria-busy","true");$("speechStop").disabled=false;$("voiceStatus").textContent="よみあげています。";
  const current=()=>token===speechEpoch&&activityToken===epoch&&utterance===u;
  u.onend=()=>{if(!current())return;if(speechTimer)clearTimeout(speechTimer);speechTimer=null;utterance=null;$("speechPlay").removeAttribute("aria-busy");renderVoice();};
  u.onerror=()=>{if(!current())return;stopSpeech();speechFallback();};
  speechTimer=setTimeout(()=>{if(!current())return;stopSpeech();speechFallback("よみあげが とまりました。おとなに よんでもらって つづけられます。");},45000);
  try{voiceApi.speak(u);}catch(_){if(current()){stopSpeech();speechFallback();}}
 }
 $("speechPlay").addEventListener("click",playSpeech);$("speechStop").addEventListener("click",()=>{stopSpeech();renderVoice();});
 $("captionToggle").addEventListener("click",()=>{if($("captionText").hidden)showCaption();else{$("captionText").hidden=true;$("captionToggle").textContent="ことばを みる";$("captionToggle").setAttribute("aria-expanded","false");}});
 $("adultRead").addEventListener("click",()=>{if(!activity)return;stopSpeech();help.adultRead=true;$("adultRead").setAttribute("aria-pressed","true");showCaption();$("voiceStatus").textContent="おとなに よんでもらって、あそぼう。";});
 for(const b of $("rateControls").querySelectorAll("button"))b.addEventListener("click",()=>{stopSpeech();rate=Number(b.dataset.rate);for(const other of $("rateControls").querySelectorAll("button"))other.setAttribute("aria-pressed",String(other===b));renderVoice();});
 for(const b of $("levelControls").querySelectorAll("button"))b.addEventListener("click",()=>{if(!activity)return;startSession("listen",nextSeed(activity.seed),Number(b.dataset.level));});
 $("hintButton").addEventListener("click",hint);$("resetAnswer").addEventListener("click",resetAnswer);$("checkAnswer").addEventListener("click",check);$("finishShared").addEventListener("click",shared);
 $("beatTap").addEventListener("click",()=>{beat=Math.min(6,beat+1);$("beatCount").textContent=String(beat);});$("beatReset").addEventListener("click",()=>{beat=0;$("beatCount").textContent="0";});
 $("backToModes").addEventListener("click",showModes);$("modeMenu").addEventListener("click",showModes);
 $("nextActivity").addEventListener("click",()=>{if(!activity||!completed)return;if(sessionRecords.length>=3)showSummary();else startActivity(sessionMode,nextSeed(activity.seed),sessionLevel);});
 $("takeBreak").addEventListener("click",()=>{if(activity&&!completed&&attempts>0)record("retry");showSummary();});
 $("recommendedAction").addEventListener("click",()=>startSession($("recommendedAction").dataset.mode,randomSeed(),1));
 $("continueActivity").addEventListener("click",()=>{const p=progress.lastActivity;if(p)startSession(p.mode,p.seed,p.level);});
 $("saveEnabled").addEventListener("change",()=>{
  const enabled=$("saveEnabled").checked;if(storageBlocked){renderProgress();return;}
  const r=C.setSavePreference(safeStorage,progress,enabled);progress=r.state||{...progress,saveEnabled:enabled};storageWarning=r.ok?"":r.warning||"この端末には保存できません。この回は遊べます。";renderProgress();
 });
 $("exportProgress").addEventListener("click",()=>{
  try{const blob=new Blob([C.exportProgress(progress)],{type:"application/json"}),url=URL.createObjectURL(blob),a=element("a");a.href=url;a.download="kotoba-play-records.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);$("progressStatus").textContent="記録ファイルを作りました。端末のダウンロードを確認してください。";}catch(_){$("progressStatus").textContent="記録ファイルを作れませんでした。画面の記録は残っています。";}
 });
 $("importFile").addEventListener("change",async()=>{
  const file=$("importFile").files?.[0],token=++importEpoch;pendingImport=null;$("importPreview").hidden=true;if(!file)return;
  try{if(file.size>200*1024)throw Error("ファイルが大きすぎます。");const text=await file.text();if(token!==importEpoch)return;pendingImport=C.importProgress(text);$("importDescription").textContent="この遊びの記録 "+pendingImport.records.length+"件を取り込みます。現在のこの遊びの記録と置き換わります。"+(storageBlocked?"読み込めなかった端末の保存記録も、このファイルの内容に置き換えます。":"")+"今後の自動保存の設定は現在のままです。";$("importPreview").hidden=false;}catch(_){if(token===importEpoch)$("progressStatus").textContent="このファイルは取り込めません。ことばであそぶから保存した記録ファイルを選んでください。今の記録は変わっていません。";}
  if(token===importEpoch)$("importFile").value="";
 });
 $("cancelImport").addEventListener("click",()=>{importEpoch++;pendingImport=null;$("importPreview").hidden=true;});
 $("confirmImport").addEventListener("click",()=>{
  if(!pendingImport)return;const save=progress.saveEnabled;progress={...pendingImport,saveEnabled:save};pendingImport=null;$("importPreview").hidden=true;
  // Replacing a corrupt saved file requires the visible confirmation above.
  let recovered=false;
  if(storageBlocked){try{safeStorage.setItem(C.STORAGE_KEY,C.exportProgress(progress));storageBlocked=false;storageWarning="";recovered=true;}catch(_){storageWarning="記録はこの回に取り込みましたが、端末へは保存できませんでした。";}}
  else persist();sessionRecords=[];showModes();renderProgress();$("progressStatus").textContent=storageWarning||(save||recovered?"記録を取り込み、この端末の記録を置き換えました。今後の自動保存の設定は現在のままです。":"記録をこの回に取り込みました。端末に残す場合は保存を選んでください。");
 });
 $("forgetProgress").addEventListener("click",()=>{$("forgetPreview").hidden=false;});$("cancelForget").addEventListener("click",()=>{$("forgetPreview").hidden=true;});
 $("confirmForget").addEventListener("click",()=>{
  let removed=true;try{if(!safeStorage)throw Error();safeStorage.removeItem(C.STORAGE_KEY);}catch(_){removed=false;}
  if(removed){progress=C.createProgress();storageBlocked=false;storageWarning="";sessionRecords=[];showModes();}else storageWarning="端末内の記録を消せませんでした。ブラウザーの保存設定を確認してください。";
  $("forgetPreview").hidden=true;renderProgress();
 });
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stopSpeech();});window.addEventListener("pagehide",stopSpeech);
 if(voiceApi?.addEventListener)voiceApi.addEventListener("voiceschanged",()=>{if(!utterance)renderVoice();});
 renderModes();renderProgress();
 const params=new URLSearchParams(location.search),mode=params.get("mode"),seed=params.get("seed"),level=params.get("level");
 if(modeById.has(mode))startSession(mode,validSeed(seed)?Number(seed):randomSeed(),level==="2"?2:1);
})();
