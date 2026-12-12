"use strict";
(()=>{const C=window.KotobaCourses,$=id=>document.getElementById(id);if(!C){$("courseCards").textContent="コースを 読みこめませんでした。";return;}
 const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
 const selection=C.locationFor(location.search);
 function link(text,url,cls){const a=el("a",text,cls);a.href=url;return a;}
 for(const c of C.catalogue()){
  const a=link(undefined,C.courseUrl(c.id),"course-card");a.dataset.course=c.id;a.append(el("span",c.level+"｜3ステップ","small"),el("strong",c.title),el("span",c.description),el("span","コースを はじめる →","course-start"));$("courseCards").append(a);
 }
 if(!selection)return;
 const c=C.get(selection.id),n=selection.step;$("menu").hidden=true;$("course").hidden=false;$("course").dataset.course=c.id;$("course").dataset.step=String(n);$("courseTitle").textContent=c.title;$("courseDescription").textContent=c.description;
 for(let i=1;i<=3;i++){const s=C.stepFor(c.id,i),a=link(undefined,C.courseUrl(c.id,i),"step-link");a.dataset.step=i;if(i===n)a.setAttribute("aria-current","step");a.append(el("strong","STEP "+i),el("span",s.title));$("steps").append(a);}
 $("lessonPanel").hidden=n===4;$("review").hidden=n!==4;
 if(n===4){$("reflection").textContent=c.reflection;$("restart").href=C.courseUrl(c.id,1);return;}
 const s=C.stepFor(c.id,n);$("position").textContent="いまの ステップ："+n+" / 3";$("aim").textContent=s.aim;$("how").textContent=s.how;$("check").textContent=s.check;
 const picture=el("div",undefined,"lesson-picture");picture.setAttribute("aria-hidden","true");picture.append(el("span",s.sample));if(s.image){const img=document.createElement("img");img.alt="";img.onerror=()=>img.remove();img.src=s.image;picture.append(img);}$("lessonCard").append(picture,el("strong",s.title));
 $("openLesson").href=C.lessonUrl(c.id,n);$("previous").hidden=n===1;if(n>1)$("previous").href=C.courseUrl(c.id,n-1);$("next").href=C.courseUrl(c.id,n+1);$("next").textContent=n===3?"ふりかえりへ →":"つぎの ステップへ →";
})();
