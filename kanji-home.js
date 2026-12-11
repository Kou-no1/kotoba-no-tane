"use strict";
(()=>{
 const $=id=>document.getElementById(id),groups=KanjiContrastCore.prepare(KanjiContrastData,builtins,gradeOf);
 const param=new URLSearchParams(location.search).get("grade");let grade=/^[1-6]$/.test(param||"")?Number(param):1;
 const node=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el;};
 const format=n=>n.toLocaleString("ja-JP");
 function render(){
  const keys=GRADES[grade-1],course=KanjiContrastCore.courses(groups,grade),first=course[0]?.groups[0];
  // Use familiar, explicit curriculum-checked examples instead of the arbitrary first dictionary match.
  const preferred=[["木","木","き"],["海","海","うみ"],["漢","漢字","かんじ"],["機","機械","きかい"],["技","技術","ぎじゅつ"],["宇","宇宙","うちゅう"]][grade-1];
  const [k,w,r]=preferred;
  const exemplar=builtins.find(v=>v.w===w&&v.r===r&&gradeOf(v.w)===grade&&gradeMap.get(k)===grade);
  const chosen=exemplar?k:Array.from(keys)[0];
  const sample=exemplar||builtins.find(v=>v.w.includes(chosen)&&gradeOf(v.w)===grade);
  for(const b of $("homeGrades").children)b.setAttribute("aria-pressed",String(Number(b.dataset.homeGrade)===grade));
  $("gradeStatus").textContent=grade+"年配当　"+Array.from(keys).length+"字　｜　使い分け "+course.length+"コース";
  $("previewKanji").textContent=chosen;$("practiceWord").textContent=chosen;$("practiceTrace").textContent=chosen;
  $("testSample").textContent=sample?.w||chosen;
  $("previewReading").textContent=first?.reading||"使い分け";
  $("previewWords").replaceChildren(...(first?.entries||[]).map(e=>node("span",e.word)));
  $("contrastDescription").textContent=course.length+"コース。図で比べて、文で練習。";
  $("homeStudy").href="./kanji-study.html?grade="+grade;
  $("homeLibrary").href="./kanji-library.html?grade="+grade;
  $("homeContrast").href="./kanji-contrast.html?grade="+grade;
  $("homeFamily").href="./kanji-contrast.html?grade="+grade+"#familyCourse";
 }
 for(let n=1;n<=6;n++){const b=node("button",n+"年");b.type="button";b.className="grade";b.dataset.homeGrade=n;b.addEventListener("click",()=>{grade=n;render();});$("homeGrades").append(b);}
 $("homeCounts").textContent=format(gradeMap.size)+"字の教育漢字　｜　"+format(builtins.length)+"語の内蔵語彙　｜　"+format(groups.flatMap(g=>g.entries).length)+"語の使い分け教材（2文ずつ）";
 render();
})();