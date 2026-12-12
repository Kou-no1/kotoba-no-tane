"use strict";
// Opt-in through a validated course URL only. Normal activity pages remain unchanged.
(()=>{const p=new URLSearchParams(location.search);if(!p.has("course")||!p.has("step"))return;
 const C=window.KotobaCourses;if(!C)return;const back=C.returnFor(location.pathname,location.search);if(!back)return;
 const main=document.querySelector("main");if(!main)return;const wrap=document.createElement("div");wrap.className="kt-course-return screen-only";const a=document.createElement("a");a.id="courseReturn";a.href=back.url;a.textContent="← コースに もどる（STEP "+back.step+"）";wrap.append(a);const label=document.createElement("span");label.textContent=back.title;wrap.append(label);main.prepend(wrap);
})();
