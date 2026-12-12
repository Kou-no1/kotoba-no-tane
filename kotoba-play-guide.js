"use strict";
(()=>{
 const D=window.KotobaPlayData,C=window.KotobaPlayCore,$=id=>document.getElementById(id);
 const ids=["fish","bird","horse","cow","sun","moon","stamp","cabbage","cucumber","train","cake","trumpet"];
 const beatIds=["moon","stamp","cabbage","cake","sun"];
 let failed=0,busy=false;
 const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 function picture(item){
  const box=node("span",undefined,"guide-art"),image=document.createElement("img"),fallback=node("span",item.reading+"（絵を読み込めませんでした）","image-fallback");
  const media=item.image;box.dataset.pictureId=item.id;fallback.hidden=true;
  image.alt=item.name+"の学習用イラスト";
  image.width=508;image.height=508;
  image.style.width=media.cols*100+"%";image.style.height=media.rows*100+"%";
  image.style.left=-media.col*100+"%";image.style.top=-media.row*100+"%";
  image.addEventListener("error",()=>{if(image.dataset.failed)return;image.dataset.failed="true";failed++;image.hidden=true;fallback.hidden=false;updateStatus();});
  image.src=media.src;box.append(image,fallback);return box;
 }
 function updateStatus(){
  if(busy)return;
  $("guidePrintStatus").textContent=failed?"一部の絵を読み込めませんでした。カードには名前を表示しています。絵を使う活動は、通信と同梱ファイルを確認してからお試しください。":"12枚の絵カードと4ページを用意しました。画面でも、印刷しても使えます。";
 }
 if(!D||!C||ids.some(id=>!C.getItem(id))){
  $("guidePrint").disabled=true;$("guidePrintStatus").textContent="絵カードの資料を読み込めませんでした。ページを開き直してください。";return;
 }
 for(const [index,id] of ids.entries()){
  const item=C.getItem(id),card=node("article",undefined,"cut-card");
  card.dataset.itemId=id;card.append(node("span",String(index+1).padStart(2,"0"),"card-number"));
  const mark=node("span",undefined,"mark-square");mark.setAttribute("aria-hidden","true");
  card.append(mark,picture(item),node("h3",item.reading));$("guideCards").append(card);
 }
 for(const id of beatIds){
  const item=C.getItem(id),row=node("div",undefined,"beat-task"),dots=node("span",undefined,"beat-circles");
  row.dataset.beatId=id;dots.setAttribute("aria-label","音の数だけ色を塗る丸が5個");
  for(let n=0;n<5;n++)dots.append(node("i"));
  row.append(picture(item),node("span",item.reading,"beat-word"),dots);$("guideBeats").append(row);
  $("guideBeatAnswers").append(node("span",item.morae.join("・")+"＝"+item.morae.length+"拍"));
 }
 $("guideMono").addEventListener("change",()=>{document.body.classList.toggle("mono",$("guideMono").checked);});
 const picturesReady=async()=>Promise.allSettled([...document.querySelectorAll(".guide-art img")].map(img=>{
  if(img.complete)return Promise.resolve();
  return new Promise(resolve=>{
   let timer;
   const done=()=>{clearTimeout(timer);img.removeEventListener("load",done);img.removeEventListener("error",done);resolve();};
   img.addEventListener("load",done,{once:true});img.addEventListener("error",done,{once:true});timer=setTimeout(done,6000);
  });
 }));
 picturesReady().then(()=>{document.body.dataset.guideReady="true";updateStatus();});
 $("guidePrint").addEventListener("click",async()=>{
  if(busy)return;busy=true;$("guidePrint").disabled=true;$("guidePrintStatus").textContent="絵を確かめてから、印刷画面を開きます。";
  try{
   await picturesReady();
   if([...document.querySelectorAll(".guide-art img")].some(img=>!img.complete)){
    $("guidePrintStatus").textContent="まだ絵を読み込んでいます。少し待ってから、もう一度印刷ボタンを押してください。";return;
   }
   if(failed){$("guidePrintStatus").textContent="絵を読み込めていないため、印刷を止めました。通信と同梱ファイルを確認して、このページを開き直してください。";return;}
   window.print();$("guidePrintStatus").textContent="印刷画面を開きました。A4・たて・倍率100%をご確認ください。";
  }catch{$("guidePrintStatus").textContent="印刷画面を開けませんでした。ブラウザーの印刷メニューからお試しください。";}
  finally{busy=false;$("guidePrint").disabled=false;}
 });
})();
