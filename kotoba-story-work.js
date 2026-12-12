"use strict";
(()=>{const C=window.KotobaStory,$=id=>document.getElementById(id);if(!C){$("status").textContent="教材を読み込めませんでした。";return;}
 const catalogue=C.catalogue(),labels=["ア","イ","ウ"],stages=["はじめ","つぎ","さいご"],el=(tag,t,cls)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;if(cls)e.className=cls;return e;};
 let selected=catalogue[0].id,renderEpoch=0;
 const scope=()=>document.querySelector('input[name="scope"]:checked')?.value||"both";
 function updateScope(){const value=scope();document.body.dataset.printScope=value;$("print").textContent=value==="both"?"A4・2枚を いんさつする":value==="student"?"児童用 A4・1枚を いんさつする":"大人・先生用 A4・1枚を いんさつする";}
 const visibleImages=()=>[...$("works").querySelectorAll("img")].filter(img=>getComputedStyle(img.closest(".work-page")).display!=="none");
 const hasScenes=id=>window.KotobaStoryScenesReady===true&&Array.isArray(window.KotobaStoryIllustratedIds)&&window.KotobaStoryIllustratedIds.includes(id);
 const seedFor=id=>Array.from(id).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,2026);
 function picture(id,event){if(!hasScenes(id))return null;const img=document.createElement("img");img.className="scene";img.alt="";img.width=508;img.height=508;img.addEventListener("error",()=>img.remove(),{once:true});img.src="./data/language/story-scenes/"+id+"-"+event+".webp";return img;}
 function page(title,role){const p=el("article",undefined,"work-page");p.dataset.role=role;const head=el("header",undefined,"work-header");head.append(el("p","ことばのたね｜おはなしワーク","kicker"),el("h2",title));p.append(head);return p;}
 function footer(p,role){const f=el("footer",undefined,"foot");f.append(el("span","ことばのたね　創作の おはなし"),el("span",role==="student"?"1 / 2　児童用":"2 / 2　大人・先生用"));p.append(f);}
 function textBlock(task){const b=el("div",undefined,"text-block");for(const t of task.sentences)b.append(el("p",t));return b;}
 function render(id){
  selected=id;renderEpoch++;$("print").disabled=false;$("status").textContent="";updateScope();
  for(const b of $("storySelect").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.story===id));
  const task=C.make(id,seedFor(id)),student=page(task.title,"student"),adult=page(task.title+"｜こたえと すすめかた","answer"),order=task.questions[3];
  student.dataset.story=adult.dataset.story=id;student.dataset.seed=adult.dataset.seed=String(task.seed);
  student.append(el("p","なまえ：________________________　ひにち：____________","name-line"));
  student.append(el("h3","1　おはなしを "+($("listenOnly").checked?"きこう":"よもう"),"section-title"));
  if($("listenOnly").checked)student.append(el("p","おとなや せんせいの おはなしを、よく きいてね。","text-block"));else student.append(textBlock(task));
  student.append(el("h3","2　こたえを えらぼう","section-title"));
  for(let i=0;i<3;i++){const q=task.questions[i],block=el("section",undefined,"work-question"),options=el("div",undefined,"work-options");block.dataset.question=q.id;block.append(el("h3",(i+1)+". "+q.prompt));q.options.forEach((o,j)=>{const e=el("span","□ "+labels[j]+"　"+o.text,"work-option");e.dataset.option=o.id;options.append(e);});block.append(options);student.append(block);}
  student.append(el("h3","3　おはなしの じゅんばん","section-title"),el("p","はじめ・つぎ・さいごの じゅんばんに、ア・イ・ウを かこう。"));
  const cards=el("div",undefined,"order-cards");order.options.forEach((o,i)=>{const card=el("div",undefined,"order-card");card.dataset.event=o.id;card.append(el("b",labels[i]));const img=picture(id,o.id);if(img)card.append(img);card.append(el("span",o.text,"event-label"));cards.append(card);});student.append(cards);
  const blanks=el("div",undefined,"blank-boxes");stages.forEach(t=>{blanks.append(el("span",t),el("span",undefined,"blank-box"));});student.append(blanks,el("h3","4　じぶんの かんがえ","section-title"),el("p",task.reflection),el("div",undefined,"lines"));footer(student,"student");
  adult.append(el("h3","読み聞かせの本文","section-title"),textBlock(task),el("h3","内容理解のこたえ","section-title"));
  for(let i=0;i<3;i++){const q=task.questions[i],j=q.options.findIndex(o=>o.id===q.answer[0]),row=el("div",undefined,"answer-line");row.dataset.question=q.id;row.append(el("b",(i+1)+". "+labels[j]+"　"+q.options[j].text),el("p","根拠："+task.sentences[q.evidence[0]]));adult.append(row);}
  adult.append(el("h3","順序のこたえ","section-title"));
  order.answer.forEach((event,i)=>{const j=order.options.findIndex(o=>o.id===event);const p=el("p",stages[i]+"： "+labels[j]+"　"+order.options[j].text,"answer-line");p.dataset.event=event;adult.append(p);});
  const tip=el("section",undefined,"teacher-tip");tip.append(el("h3","自由回答の声かけ"),el("p",task.reflection),el("p","答えを一つに決めず、理由や経験を聞いてみましょう。聞き取り用では先に本文を読み、必要ならもう一度読みます。絵は創作のイメージです。人物名や理由は本文で確認してください。"));adult.append(tip);footer(adult,"answer");
  $("works").replaceChildren(student,adult);
 }
 for(const s of catalogue){const b=el("button",s.title);b.type="button";b.dataset.story=s.id;b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>render(s.id));$("storySelect").append(b);}
 $("listenOnly").addEventListener("change",()=>render(selected));$("mono").addEventListener("change",()=>{renderEpoch++;$("print").disabled=false;$("status").textContent="";document.body.classList.toggle("mono",$("mono").checked);});
 for(const control of document.querySelectorAll('input[name="scope"]'))control.addEventListener("change",()=>{renderEpoch++;$("print").disabled=false;$("status").textContent="";updateScope();});
 $("print").addEventListener("click",async()=>{const token=renderEpoch;$("print").disabled=true;$("status").textContent="画像を確認しています。";let timer;try{await Promise.race([Promise.all(visibleImages().map(async img=>{try{await img.decode();}catch(_){img.remove();}})),new Promise(resolve=>{timer=setTimeout(resolve,5000);})]);if(token!==renderEpoch)return;for(const img of visibleImages())if(!img.complete||!img.naturalWidth)img.remove();$("status").textContent="";window.print();}finally{clearTimeout(timer);if(token===renderEpoch)$("print").disabled=false;}});
 const id=new URLSearchParams(location.search).get("story");render(catalogue.some(s=>s.id===id)?id:selected);
})();