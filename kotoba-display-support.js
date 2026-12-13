"use strict";
(()=>{
 const main=document.querySelector("main"),root=document.documentElement;
 if(!main)return;
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
 const details=make("details",null,"kt-display-support screen-only");details.id="ktDisplaySupport";
 details.append(make("summary","みやすく する（文字・色）"));
 const settings=make("div",null,"kt-settings");settings.setAttribute("role","group");settings.setAttribute("aria-label","表示の 工夫");details.append(settings);
 const status=make("p","この ページだけの 設定です。印刷や 学習の 記録は 変わりません。");status.id="ktDisplayStatus";details.append(status);
 const controls=[];
 function toggle(id,attribute,label,onChange){
  const b=make("button");b.type="button";b.id=id;b.setAttribute("aria-pressed","false");
  const state=make("span", "オフ","kt-setting-state");b.append(document.createTextNode(label+"："),state);
  const apply=value=>{root.dataset[attribute]=String(value);b.setAttribute("aria-pressed",String(value));state.textContent=value?"オン":"オフ";if(onChange)onChange(value);};
  b.addEventListener("click",()=>apply(b.getAttribute("aria-pressed")!=="true"));settings.append(b);controls.push(apply);
 }
 toggle("ktLargeText","ktLarge","大きい 文字");
 toggle("ktContrast","ktContrast","白黒で はっきり");
 const show=document.getElementById("showText");
 if(show&&document.getElementById("storyText")){
  toggle("ktReadFirst","ktReadFirst","最初から 本文を みる",value=>{
   const active=document.getElementById("activity");
   if(value&&active&&!active.hidden&&document.getElementById("storyText").hidden)show.click();
  });
  details.append(make("p","本文をみる設定は、次のおはなしにも使えます。聞く練習をしたいときはオフにしてください。"));
 }
 const reset=make("button","ふつうの 表示に もどす");reset.type="button";reset.id="ktResetDisplay";reset.addEventListener("click",()=>controls.forEach(apply=>apply(false)));settings.append(reset);
 // Keep first-screen picture and placement geometry on the preschool activity.
 const parent=document.getElementById("parentDetails");
 if(parent&&main.contains(parent))parent.before(details);else main.prepend(details);
})();
