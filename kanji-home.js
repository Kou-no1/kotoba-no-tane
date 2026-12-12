"use strict";
(()=>{
 const $=id=>document.getElementById(id),groups=KanjiContrastCore.prepare(KanjiContrastData,builtins,gradeOf);
 const P=window.KotobaPlayCore,D=window.KotobaPlayData,params=new URLSearchParams(location.search);
 const storage=()=>{try{return window.localStorage;}catch{return null;}};
 const read=()=>P?P.readProgress(storage()):{state:null,warning:"ことばあそびの保存機能を読み込めませんでした。保存せずに使えます。"};
 let saved=read(),remember=Boolean(saved.state?.saveEnabled&&saved.state?.homeSelection);
 const stored=saved.state?.homeSelection,requestedGrade=params.get("grade"),requestedStage=params.get("stage");
 const validGrade=/^[1-6]$/.test(requestedGrade||"")?Number(requestedGrade):null;
 let grade=params.has("grade")?(validGrade||1):(stored?.grade||1);
 let stage=["preschool","school","free"].includes(requestedStage)?requestedStage:params.has("grade")?"school":stored?.stage||"preschool";
 const node=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el;};
 const format=n=>n.toLocaleString("ja-JP");
 function renderResume(){
  const last=saved.state?.lastActivity;
  $("homeResume").hidden=!last;
  if(!last)return;
  const mode=Array.isArray(D?.modes)?D.modes.find(m=>m.id===last.mode):null;
  const q=new URLSearchParams({mode:last.mode,seed:String(last.seed),level:String(last.level)});
  $("homeResume").href="./kotoba-play.html?"+q.toString();
  $("homeResumeDetail").textContent=(mode?.title||"ことばあそび")+"・前に選んだ活動をもう一度開きます";
 }
 function renderSave(){
  $("homeRemember").checked=remember;
  $("homeRemember").disabled=Boolean(saved.warning)||!P;
  $("homeSaveStatus").textContent=saved.warning?"保存状態を読み取れないため、この入口からは変更しません。ことばあそびの保存設定をご確認ください。":remember?"この入口の選び方を端末内に保存しています。":"保存しなくても、すべての活動を選べます。";
  renderResume();
 }
 function saveSelection(){
  if(!remember||!P)return;
  const latest=read();
  if(latest.warning){saved=latest;remember=false;renderSave();return;}
  const next={...latest.state,saveEnabled:true,homeSelection:{stage,grade}};
  const result=P.writeProgress(storage(),next);
  if(result.ok){saved={state:next,warning:""};$("homeSaveStatus").textContent="この入口の選び方を覚えました。";}
  else{remember=Boolean(latest.state?.homeSelection);$("homeRemember").checked=remember;$("homeSaveStatus").textContent=result.warning||"保存できませんでした。保存せずに続けられます。";}
 }
 function render(){
  document.body.dataset.homeStage=stage;
  const keys=GRADES[grade-1],course=KanjiContrastCore.courses(groups,grade),first=course[0]?.groups[0];
  const preferred=[["木","木","き"],["海","海","うみ"],["漢","漢字","かんじ"],["機","機械","きかい"],["技","技術","ぎじゅつ"],["宇","宇宙","うちゅう"]][grade-1];
  const [k,w,r]=preferred,exemplar=builtins.find(v=>v.w===w&&v.r===r&&gradeOf(v.w)===grade&&gradeMap.get(k)===grade);
  const chosen=exemplar?k:Array.from(keys)[0],sample=exemplar||builtins.find(v=>v.w.includes(chosen)&&gradeOf(v.w)===grade);
  for(const b of $("homeGrades").children){
   const selected=b.dataset.homeStage?b.dataset.homeStage===stage:stage==="school"&&Number(b.dataset.homeGrade)===grade;
   b.setAttribute("aria-pressed",String(selected));
  }
  $("playPurposes").hidden=stage==="school";$("purposes").hidden=stage==="preschool";
  $("gradeStatus").textContent=stage==="school"?grade+"年配当　"+Array.from(keys).length+"字　｜　使い分け "+course.length+"コース":stage==="preschool"?"絵を見て、聞いて、ことばであそぼう。年齢にかかわらず選べます。":"ことばあそびも漢字も、自由に選べます。漢字は入口のあとでも選び直せます。";
  $("previewKanji").textContent=chosen;$("practiceWord").textContent=chosen;$("practiceTrace").textContent=chosen;$("testSample").textContent=sample?.w||chosen;
  $("previewReading").textContent=first?.reading||"使い分け";$("previewWords").replaceChildren(...(first?.entries||[]).map(e=>node("span",e.word)));
  $("contrastDescription").textContent=course.length+"コース。図で比べて、文で練習。";
  const q=stage==="free"?"":"?grade="+grade;
  $("homeStudy").href="./kanji-study.html"+q;$("homeLibrary").href="./kanji-library.html"+q;$("homeContrast").href="./kanji-contrast.html"+q;$("homeFamily").href="./kanji-contrast.html"+q+"#familyCourse";
  $("kanjiRecommendation").textContent=stage==="free"?"気になる漢字を自由に探せます。単元が分からないときも、図鑑の絵や形からどうぞ。":grade+"年の漢字。まずは図鑑で形を見てみよう。";
 }
 for(let n=1;n<=6;n++){
  const b=node("button",n+"年");b.type="button";b.className="grade";b.dataset.homeGrade=n;
  b.addEventListener("click",()=>{grade=n;stage="school";render();saveSelection();});$("homeGrades").insertBefore(b,$("homeFree"));
 }
 $("homePreschool").addEventListener("click",()=>{stage="preschool";render();saveSelection();});
 $("homeFree").addEventListener("click",()=>{stage="free";render();saveSelection();});
 $("homeRemember").addEventListener("change",()=>{
  const latest=read();if(latest.warning||!P){saved=latest;remember=false;renderSave();return;}
  remember=$("homeRemember").checked;
  if(remember){saveSelection();renderResume();return;}
  if(latest.state?.saveEnabled&&latest.state.homeSelection){
   const next={...latest.state,homeSelection:null},result=P.writeProgress(storage(),next);
   if(result.ok){saved={state:next,warning:""};$("homeSaveStatus").textContent="入口の選び方を忘れました。活動記録はそのままです。";}
   else{remember=true;$("homeRemember").checked=true;$("homeSaveStatus").textContent=result.warning||"選び方を変更できませんでした。";}
  }else renderSave();
 });
 $("homeCounts").textContent=format(gradeMap.size)+"字の教育漢字　｜　"+format(builtins.length)+"語の内蔵語彙　｜　"+format(groups.flatMap(g=>g.entries).length)+"語の使い分け教材（2文ずつ）";
 render();renderSave();
})();
