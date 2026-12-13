"use strict";
(()=>{
 const main=document.querySelector("main"),root=document.documentElement;
 if(!main)return;
 const screen=document.getElementById("homeGrades")?"home":document.getElementById("kanjiSelection")&&document.getElementById("writingSurface")?"library":"activity";
 root.dataset.ktScreen=screen;
 const key="kotoba-display-session-v1";
 let store=null,remember=false,initial=null,storageIssue=false;
 try{store=window.sessionStorage;const raw=store.getItem(key);if(raw!==null){
  const value=JSON.parse(raw);
  if(value&&Object.keys(value).sort().join(",")==="contrast,large,version"&&value.version===1&&typeof value.large==="boolean"&&typeof value.contrast==="boolean"){initial=value;remember=true;}
  else storageIssue=true;
 }}catch(_){storageIssue=true;}
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
 const details=make("details",null,"kt-display-support screen-only");details.id="ktDisplaySupport";
 details.append(make("summary","みやすく する（文字・色）"));
 const settings=make("div",null,"kt-settings");settings.setAttribute("role","group");settings.setAttribute("aria-label","表示の 工夫");details.append(settings);
 const status=make("p");status.id="ktDisplayStatus";status.setAttribute("role","status");details.append(status);
 const controls=[];
 const carry=make("button");carry.type="button";carry.id="ktCarryDisplay";
 function showStatus(){
  carry.setAttribute("aria-pressed",String(remember));carry.textContent="この タブで 引きつぐ："+(remember?"オン":"オフ");
  status.textContent=storageIssue?"設定を この タブに 保存できませんでした。この 画面での 表示変更は できます。":remember?"対応する 教材を ひらいても 文字・色を 引きつぎます。この タブを 閉じるまで。":"この ページだけの 設定です。印刷や 学習の 記録は 変わりません。";
 }
 function sync(){
  if(!remember)return;
  try{if(!store)throw Error("storage unavailable");store.setItem(key,JSON.stringify({version:1,large:root.dataset.ktLarge==="true",contrast:root.dataset.ktContrast==="true"}));storageIssue=false;}
  catch(_){remember=false;storageIssue=true;}
  showStatus();
 }
 function toggle(id,attribute,label,onChange,defaultValue=false){
  const b=make("button");b.type="button";b.id=id;b.setAttribute("aria-pressed","false");
  const state=make("span","オフ","kt-setting-state");b.append(document.createTextNode(label+"："),state);
  const apply=(value,persist=true)=>{root.dataset[attribute]=String(value);b.setAttribute("aria-pressed",String(value));state.textContent=value?"オン":"オフ";if(onChange)onChange(value);if(persist&&(attribute==="ktLarge"||attribute==="ktContrast"))sync();};
  b.addEventListener("click",()=>apply(b.getAttribute("aria-pressed")!=="true"));settings.append(b);controls.push(apply);apply(defaultValue,false);
 }
 toggle("ktLargeText","ktLarge","大きい 文字",null,initial?.large===true);
 toggle("ktContrast","ktContrast","白黒で はっきり",null,initial?.contrast===true);
 carry.addEventListener("click",()=>{
  if(remember){remember=false;try{store.removeItem(key);storageIssue=false;}catch(_){storageIssue=true;}showStatus();}
  else{remember=true;sync();}
 });settings.append(carry);
 const show=document.getElementById("showText");
 if(show&&document.getElementById("storyText")){
  toggle("ktReadFirst","ktReadFirst","最初から 本文を みる",value=>{
   const active=document.getElementById("activity");
   if(value&&active&&!active.hidden&&document.getElementById("storyText").hidden)show.click();
  });
  details.append(make("p","本文をみる設定は この ページ内だけ。聞く練習をしたいときはオフにしてください。"));
 }
 if(screen==="library")details.append(make("p","筆順や形を見分けるため、図や書字の見本の色は変えません。"));
 const reset=make("button","ふつうの 表示に もどす");reset.type="button";reset.id="ktResetDisplay";reset.addEventListener("click",()=>{controls.forEach(apply=>apply(false,false));remember=false;try{if(store)store.removeItem(key);storageIssue=!store;}catch(_){storageIssue=true;}showStatus();});settings.append(reset);
 showStatus();
 const parent=document.getElementById("parentDetails")||(screen==="home"?document.querySelector("section.adult"):null);
 if(parent&&main.contains(parent))parent.before(details);else main.prepend(details);
})();
