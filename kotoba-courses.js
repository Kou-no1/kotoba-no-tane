"use strict";
(()=>{const C=window.KotobaCourses,$=id=>document.getElementById(id);if(!C){$("courseCards").textContent="コースを 読みこめませんでした。";return;}
 const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
 const selection=C.locationFor(location.search);
 function link(text,url,cls){const a=el("a",text,cls);a.href=url;return a;}
 for(const c of C.catalogue()){
  const a=link(undefined,C.courseUrl(c.id),"course-card");a.dataset.course=c.id;a.append(el("span",c.level+"｜3ステップ","small"),el("strong",c.title),el("span",c.description),el("span","コースを はじめる →","course-start"));$("courseCards").append(a);
 }
 if(!selection){
  let {goal,style}=C.preferences(location.search);
  const formatLabels={all:"おまかせ",picture:"絵・音",text:"文字",paper:"紙"};
  function renderRecommendation(){
   for(const b of $("goalButtons").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.goal===goal));
   for(const b of $("preferredFormats").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.preference===style));
   const result=$("recommendationResult");result.replaceChildren();result.hidden=!goal;$("clearRecommendation").hidden=!goal&&style==="all";
   if(!goal){$("recommendationStatus").textContent=(style==="all"?"":formatLabels[style]+"を えらんだよ。")+"目あてを 一つ えらんでね。";return;}
   const r=C.recommendation(goal,style);if(!r)return;
   $("recommendationStatus").textContent=C.goals().find(g=>g.id===goal).label+" × "+formatLabels[style];
   result.append(el("h4",r.title));
   if(r.matches.length){
    result.append(el("p",style==="all"?"はじめの ステップからでも、すきな ステップからでも。":"えらんだ 学び方に 合う ステップだよ。"));
    const steps=el("div",undefined,"recommend-steps");
    for(const s of r.matches){const a=link("ステップ "+s.step+"｜"+s.title+" →",s.href);a.dataset.recommendStep=String(s.step);steps.append(a);}
    result.append(steps);
   }else{
    result.append(el("p","この コースには えらんだ 学び方の ステップが ないよ。学び方を 変えるか、ほかの 教材を さがしてね。"));
   }
   if(r.available>0)result.append(link("同じ 目あて・学び方の 教材を みる（"+r.available+"） →",r.mapUrl,"course-secondary"));
   if(!r.available&&style!=="all"){const broader=C.recommendation(goal,"all");if(broader&&broader.available>0){const a=link("同じ 目あての すべての 教材を みる（"+broader.available+"） →",broader.mapUrl,"course-secondary");a.id="broadenRecommendation";result.append(a);}}
   result.append(link("コースの 最初から すすむ →",r.courseUrl,"course-action"));
  }
  for(const g of C.goals()){const b=el("button");b.type="button";b.dataset.goal=g.id;b.append(el("strong",g.label),el("small",g.hint));b.addEventListener("click",()=>{goal=g.id;renderRecommendation();});$("goalButtons").append(b);}
  for(const b of $("preferredFormats").querySelectorAll("button"))b.addEventListener("click",()=>{style=b.dataset.preference;renderRecommendation();});
  $("clearRecommendation").addEventListener("click",()=>{goal="";style="all";renderRecommendation();$("goalButtons").querySelector("button").focus();});
  renderRecommendation();return;
 }
 const c=C.get(selection.id),n=selection.step;$("menu").hidden=true;$("course").hidden=false;$("course").dataset.course=c.id;$("course").dataset.step=String(n);$("courseTitle").textContent=c.title;$("courseDescription").textContent=c.description;
 for(let i=1;i<=3;i++){const s=C.stepFor(c.id,i),a=link(undefined,C.courseUrl(c.id,i),"step-link");a.dataset.step=i;if(i===n)a.setAttribute("aria-current","step");a.append(el("strong","STEP "+i),el("span",s.title));$("steps").append(a);}
 $("lessonPanel").hidden=n===4;$("review").hidden=n!==4;
 if(n===4){$("reflection").textContent=c.reflection;const status=el("p","ふりかえり｜3ステップの あとに","small");status.id="reviewPosition";$("review").prepend(status);$("restart").href=C.courseUrl(c.id,1);const goal=C.goals().find(g=>C.recommendation(g.id,"all")?.courseId===c.id);if(goal){const a=link("同じ 目あての 教材を もっと みる →",C.recommendation(goal.id,"all").mapUrl,"course-secondary");a.id="reviewMore";$("review").append(a);}return;}
 const s=C.stepFor(c.id,n);$("position").textContent="いまの ステップ："+n+" / 3";$("aim").textContent=s.aim;$("how").textContent=s.how;$("check").textContent=s.check;
 const picture=el("div",undefined,"lesson-picture");picture.setAttribute("aria-hidden","true");picture.append(el("span",s.sample));if(s.image){const img=document.createElement("img");img.alt="";img.onerror=()=>img.remove();img.src=s.image;picture.append(img);}$("lessonCard").append(picture,el("strong",s.title));
 $("openLesson").href=C.lessonUrl(c.id,n);$("previous").hidden=n===1;if(n>1)$("previous").href=C.courseUrl(c.id,n-1);$("next").href=C.courseUrl(c.id,n+1);$("next").textContent=n===3?"ふりかえりへ →":"つぎの ステップへ →";
})();
