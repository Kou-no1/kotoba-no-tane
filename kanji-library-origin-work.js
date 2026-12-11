"use strict";
// Independent A4 observation worksheet; no storage, network API or historical inference.
const KanjiOriginWork=(()=>{
 const NS="http://www.w3.org/2000/svg", order=[2,4,0,3,1], letters=["A","B","C","D","E"];
 const el=(tag,text="",cls="")=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
 function model(r,record){
  const svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 109 109");svg.setAttribute("role","img");svg.setAttribute("aria-label",r.kanji+"の手本");
  for(const s of record.strokes){const p=document.createElementNS(NS,"path");for(const [k,v] of Object.entries({d:s.d,fill:"none",stroke:"#222222","stroke-width":"3.5","stroke-linecap":"round","stroke-linejoin":"round"}))p.setAttribute(k,v);svg.append(p);}return svg;
 }
 async function image(r,kind,collection="01"){
  const img=el("img");img.alt=kind==="scene"?"学習用イメージ図":"甲骨文字の一例（描き起こし）";img.width=img.height=kind==="scene"?508:600;
  const base=collection==="02"?"./data/origins/collection-02/":"./data/origins/";
  img.src=base+(kind==="scene"?"scenes/"+r.id+".webp":"images/"+r.id+".png");
  await img.decode();if(img.naturalWidth!==img.width||img.naturalHeight!==img.height)throw Error("画像の寸法が違います。");return img;
 }
 function link(url,text){const a=el("a",text);a.href=url;return a;}
 function header(kind,collection="01"){
  const page=el("article","","worksheet-page origin-work-page");page.dataset.kind=kind;page.dataset.originWork="true";
  const h=el("header","","origin-work-head");h.append(el("p","ことばのたね ｜ 漢字まるごと図鑑 ｜ ORIGIN-"+collection,"origin-work-brand"),el("h1",kind==="student"?"かん字の なりたちワーク":"漢字の成り立ちワーク　解説"),el("p",kind==="student"?"小学1年　　名前：________________________":"小学1年　　先生・保護者用","origin-work-meta"));page.append(h);return page;
 }
 function footer(page,kind,collection="01"){
  const f=el("footer","","origin-work-credit");f.append(el("p",collection==="02"?"昔の字形：木＝Yug（public domain / ancient script）、水・人・目・口＝Wargaz（CC0 1.0 / public domain）。Wikimedia Commons（古文字の描き起こし。史料写真ではありません）。":"昔の字形：Wargaz / Wikimedia Commons（古文字の描き起こし。史料写真ではありません）。日・月・川・火：CC0 1.0 / public domain、山：public domain (ancient script)。"),el("p","現代の手本：KanjiVG © Ulrich Apel and contributors / r20250816 / CC BY-SA 3.0（抽出・再構成）。情景：GPT Images（学習用イメージ図）。"));
  const refs=el("p","出典：");refs.append(link("https://humanum.arts.cuhk.edu.hk/Lexis/lexi-mf/","香港中文大学 漢語多功能字庫"),document.createTextNode(" ／ "),link("https://kanjivg.tagaini.net/","KanjiVG"),document.createTextNode("。画像の個別出典は解説に掲載。"));f.append(refs);page.append(f);
 }
 async function makePages(snapshot,mode="both",tone="color"){
  if(!["student","both"].includes(mode)||!["color","mono"].includes(tone))throw Error("印刷設定が違います。");
  const entries=snapshot?.catalogue?.entries,strokes=snapshot?.strokes,collection=snapshot?.catalogue?.collectionId==="02"?"02":"01";
  const expected=collection==="02"?"木:tree,水:water,人:person,目:eye,口:mouth":"日:sun,月:moon,山:mountain,川:river,火:fire";
  if(!Array.isArray(entries)||entries.map(r=>r.kanji+":"+r.id).join(",")!==expected||entries.some(r=>!strokes?.characters?.[r.kanji]?.strokes?.length))throw Error("5字の資料がそろっていません。");
  const images=await Promise.all(entries.map(async r=>({scene:await image(r,"scene",collection),ancient:await image(r,"ancient",collection)})));
  const student=header("student",collection);student.dataset.originCollection=collection;student.dataset.originTone=tone;
  student.append(el("p","1　えを よく見よう。むかしの字と 今のかん字を見て、もとになったえの きごうを 書こう。","origin-work-instruction"));
  const choices=el("div","","origin-work-choices");order.forEach((i,j)=>{const box=el("div","","origin-work-choice");box.append(images[i].scene.cloneNode(),el("strong",letters[j]));box.dataset.choice=letters[j];choices.append(box);});student.append(choices);
  student.append(el("p","2　右のマスに、今のかん字を まねして 書こう。","origin-work-instruction"));
  const table=el("div","","origin-work-table");const head=el("div","","origin-work-row origin-work-row-head");for(const t of ["むかしの字","今のかん字","えの きごう","じぶんで書く"])head.append(el("div",t));table.append(head);
  entries.forEach((r,i)=>{const row=el("div","","origin-work-row");row.dataset.originWorkKanji=r.kanji;const a=el("div","","origin-work-old"),b=el("div","","origin-work-modern"),c=el("div","","origin-work-response"),d=el("div","","origin-work-write");a.append(images[i].ancient.cloneNode());b.append(model(r,strokes.characters[r.kanji]));c.append(el("span","","origin-work-letter"));d.append(el("div","","origin-work-cell"));row.append(a,b,c,d);table.append(row);});student.append(table);
  student.append(el("p","3　むかしの字と 今のかん字の にているところを 一つ見つけよう。","origin-work-instruction"),el("div","","origin-work-line"));footer(student,"student",collection);
  await Promise.all([...student.querySelectorAll("img")].map(img=>img.decode()));
  if(mode==="student")return [student];
  const answer=header("answer",collection);answer.dataset.originCollection=collection;answer.dataset.originTone=tone;answer.append(el("p","情景は現代の学習用イメージ図です。古字形は一例であり、唯一の変遷を示すものではありません。","origin-work-instruction"));
  for(const [i,r] of entries.entries()){
   const row=el("section","","origin-work-answer-row");row.dataset.originWorkKanji=r.kanji;
   const left=el("div","","origin-work-answer-art");left.append(images[i].scene.cloneNode(),images[i].ancient.cloneNode(),model(r,strokes.characters[r.kanji]));
   const right=el("div","","origin-work-answer-copy");right.append(el("h2",letters[order.indexOf(i)]+"　"+r.kanji+"　｜　"+r.motif),el("p",r.summary),el("p",r.prompt));const refs=el("p","資料：","origin-work-source");refs.append(link(r.source,"字源解説"),document.createTextNode(" ／ "),link(r.asset.page,r.asset.file));right.append(refs);row.append(left,right);answer.append(row);
  }
  footer(answer,"answer",collection);await Promise.all([...answer.querySelectorAll("img")].map(img=>img.decode()));return [student,answer];
 }

 // A separate observation worksheet for collection 02. No scene image or fabricated historical form.
 async function makeGlyphPages(snapshot,mode="both",tone="color"){
  if(!["student","both"].includes(mode)||!["color","mono"].includes(tone))throw Error("印刷設定が違います。");
  const entries=snapshot?.secondCatalogue?.entries,strokes=snapshot?.strokes;
  if(snapshot?.secondCatalogue?.collectionId!=="02"||!Array.isArray(entries)||entries.map(r=>r.kanji+":"+r.id).join(",")!=="木:tree,水:water,人:person,目:eye,口:mouth"||entries.some(r=>!strokes?.characters?.[r.kanji]?.strokes?.length))throw Error("第2集の5字の資料がそろっていません。");
  const old=await Promise.all(entries.map(async r=>{
   const img=el("img");img.alt="昔の字形（資料に基づく描き起こし）";img.width=img.height=600;
   img.src="./data/origins/collection-02/images/"+r.id+".png";await img.decode();
   if(img.naturalWidth!==600||img.naturalHeight!==600)throw Error("古い字形の画像の寸法が違います。");
   return img;
  }));
  const newPage=kind=>{
   const page=header(kind);page.dataset.originTone=tone;page.dataset.originCollection="02";page.classList.add("origin-glyph-work");
   page.querySelector(".origin-work-brand").textContent="ことばのたね ｜ 漢字まるごと図鑑 ｜ ORIGIN-02";
   page.querySelector("h1").textContent=kind==="student"?"むかしの字 くらべワーク":"古字形くらべワーク　解説";
   return page;
  };
  const credit=page=>{
   const f=el("footer","","origin-work-credit");
   f.append(el("p","昔の字形：木＝Yug（public domain / ancient script）、水・人・目・口＝Wargaz（CC0 1.0 / public domain）。Wikimedia Commonsの資料に基づく描き起こしであり、史料写真ではありません。"),el("p","現代の手本：KanjiVG © Ulrich Apel and contributors / r20250816 / CC BY-SA 3.0（抽出・再構成）。"));
   const refs=el("p","字源の参考：");refs.append(link("https://humanum.arts.cuhk.edu.hk/Lexis/lexi-mf/","香港中文大学 漢語多功能字庫"),document.createTextNode(" ／ "),link("https://kanjivg.tagaini.net/","KanjiVG"),document.createTextNode("。個別の画像出典は解説に掲載。"));f.append(refs);page.append(f);
  };
  const student=newPage("student");
  student.append(el("p","1　むかしの字を見て、今のかん字の きごうを 書こう。","origin-work-instruction"));
  const choices=el("div","","origin-work-choices");
  order.forEach((i,j)=>{
   const box=el("div","","origin-work-choice");box.dataset.choice=letters[j];
   box.append(model(entries[i],strokes.characters[entries[i].kanji]),el("strong",letters[j]));choices.append(box);
  });student.append(choices);
  student.append(el("p","2　今のかん字を 右のマスに 書いてみよう。","origin-work-instruction"));
  const table=el("div","","origin-work-table");const head=el("div","","origin-work-row origin-work-row-head");
  for(const t of ["むかしの字","かん字の きごう","じぶんで書く"])head.append(el("div",t));table.append(head);
  entries.forEach((r,i)=>{
   const row=el("div","","origin-work-row");row.dataset.originWorkKanji=r.kanji;
   const a=el("div","","origin-work-old"),b=el("div","","origin-work-response"),c=el("div","","origin-work-write");
   a.append(old[i].cloneNode());b.append(el("span","","origin-work-letter"));c.append(el("div","","origin-work-cell"));row.append(a,b,c);table.append(row);
  });student.append(table);
  student.append(el("p","3　むかしの字と 今のかん字の にているところを 一つ見つけよう。","origin-work-instruction"),el("div","","origin-work-line"));
  credit(student);await Promise.all([...student.querySelectorAll("img")].map(i=>i.decode()));
  if(mode==="student")return [student];
  const answer=newPage("answer");
  answer.append(el("p","古い字形は一例です。同時代にも異なる字形があり、唯一の変遷を示すものではありません。","origin-work-instruction"));
  for(const [i,r] of entries.entries()){
   const row=el("section","","origin-work-answer-row");row.dataset.originWorkKanji=r.kanji;
   const left=el("div","","origin-work-answer-art");left.append(old[i].cloneNode(),model(r,strokes.characters[r.kanji]));
   const right=el("div","","origin-work-answer-copy");right.append(el("h2",letters[order.indexOf(i)]+"　"+r.kanji+"　｜　"+r.motif),el("p",r.summary),el("p",r.prompt));
   const refs=el("p","資料：","origin-work-source");refs.append(link(r.source,"字源解説"),document.createTextNode(" ／ "),link(r.asset.page,r.asset.file));right.append(refs);row.append(left,right);answer.append(row);
  }
  credit(answer);await Promise.all([...answer.querySelectorAll("img")].map(i=>i.decode()));return [student,answer];
 }
 function mountGlyph({getData,onPrint}){
  const $=id=>document.getElementById(id),button=$("originGlyphWorkPrint"),status=$("originGlyphWorkStatus");
  if(!button)return;
  let mode="both",tone="mono",busy=false;
  const update=()=>{
   for(const [id,v] of [["originGlyphWorkStudent","student"],["originGlyphWorkBoth","both"]])$(id).setAttribute("aria-pressed",String(mode===v));
   for(const [id,v] of [["originGlyphWorkColor","color"],["originGlyphWorkMono","mono"]])$(id).setAttribute("aria-pressed",String(tone===v));
   button.textContent=mode==="both"?"古字形くらべを印刷（2ページ）":"古字形くらべを印刷（1ページ）";
  };
  for(const [id,v] of [["originGlyphWorkStudent","student"],["originGlyphWorkBoth","both"]])$(id).addEventListener("click",()=>{mode=v;update();});
  for(const [id,v] of [["originGlyphWorkColor","color"],["originGlyphWorkMono","mono"]])$(id).addEventListener("click",()=>{tone=v;update();});
  button.addEventListener("click",async()=>{
   if(busy)return;busy=true;button.disabled=true;status.textContent="古字形の画像を確認しています。";
   const snapshot=getData(),selectedTone=tone,selectedMode=mode;
   try{
    const pages=await makeGlyphPages(snapshot,selectedMode,selectedTone);
    if(getData().secondCatalogue!==snapshot.secondCatalogue)throw Error("第2集を選び直してください。");
    if(!onPrint(pages,selectedTone))throw Error("ほかの印刷を閉じてから作成してください。");
    status.textContent="印刷画面を開きました。";
   }catch(e){status.textContent="印刷できません："+e.message+" ページを読み直してください。";}
   finally{busy=false;button.disabled=false;}
  });update();
 }

 function makeMasterPages(snapshot,mode="both"){
  if(!["student","both"].includes(mode))throw Error("印刷設定が違います。");
  const grade=snapshot?.masterGrade??0,rows=KanjiOrigins.masterWorksheetRows(snapshot?.masterRows||[],grade),kinds=KanjiOrigins.MASTER_KINDS;
  const marks=["ア","イ","ウ","エ"],label=r=>kinds.find(k=>k.id===r.kind),mark=r=>marks[kinds.findIndex(k=>k.id===r.kind)];
  const page=kind=>{
   const p=header(kind,"MASTER");p.classList.add("master-work-page");p.dataset.originTone="mono";
   p.querySelector("h1").textContent=kind==="student"?"かん字の なりたち まとめワーク":"漢字の成り立ち まとめワーク　解説";
   p.dataset.masterGrade=String(grade);
   const scope=grade?grade+"年":"全学年";p.querySelector(".origin-work-meta").textContent=kind==="student"?scope+"・"+rows.length+"問　組：_____　名前：__________________":"先生・保護者用｜"+scope+"・"+rows.length+"問";
   return p;
  };
  const credit=p=>{
   const f=el("footer","","origin-work-credit");f.append(el("p","この図鑑の学習例をもとに分類します。すべての漢字に唯一の分類があるという意味ではありません。"),el("p","参考：香港中文大学「漢語多功能字庫」、漢字ペディア（角川新字源 改訂新版）、文化庁・国語審議会。各字の出典は解説に掲載。"));p.append(f);
  };
  const student=page("student");student.append(el("p","かん字の でき方を 考えて、ア〜エの きごうを 書こう。","origin-work-instruction"));
  const legend=el("div","","master-work-legend");kinds.forEach((k,i)=>legend.append(el("div",marks[i]+"　"+k.label+"： "+k.hint)));student.append(legend);
  const table=el("div","","master-work-table");
  rows.forEach((r,i)=>{
   const line=el("div","","master-work-row");line.dataset.masterWorkKanji=r.kanji;
   line.append(el("div",String(i+1)),el("div",r.kanji,"master-work-glyph"),el("div",r.clue),el("div","","master-work-blank"));table.append(line);
  });student.append(table);credit(student);
  if(mode==="student")return [student];
  const answer=page("answer");answer.append(el("p","答えと、成り立ちを見分けるためのポイント。","origin-work-instruction"));
  for(const [i,r] of rows.entries()){
   const line=el("div","","master-work-key");line.dataset.masterWorkKanji=r.kanji;
   const copy=el("div",r.explanation);copy.append(link(r.source,"字源・分類の参考資料"));
   line.append(el("div",String(i+1)),el("div",r.kanji,"master-work-glyph"),el("div",mark(r)+" "+label(r).short,"master-work-key-label"),copy);answer.append(line);
  }
  credit(answer);return [student,answer];
 }
 function mountMasterWork({getData,onPrint}){
  const $=id=>document.getElementById(id),button=$("masterPrint"),status=$("masterPrintStatus");
  if(!button)return;
  let mode="both",busy=false;
  const update=()=>{for(const [id,v] of [["masterPrintStudent","student"],["masterPrintBoth","both"]])$(id).setAttribute("aria-pressed",String(mode===v));button.textContent="まとめワークを印刷（"+(mode==="both"?"2":"1")+"ページ）";};
  for(const [id,v] of [["masterPrintStudent","student"],["masterPrintBoth","both"]])$(id).addEventListener("click",()=>{mode=v;update();});
  button.addEventListener("click",()=>{
   if(busy)return;busy=true;button.disabled=true;
   try{const pages=makeMasterPages(getData(),mode);if(!onPrint(pages,"mono"))throw Error("ほかの印刷を閉じてから作成してください。");status.textContent="印刷画面を開きました。";}
   catch(e){status.textContent="印刷できません："+e.message;}
   finally{busy=false;button.disabled=false;}
  });update();
 }
 function mount({getData,onPrint}){
  mountGlyph({getData,onPrint});
  mountMasterWork({getData,onPrint});
  const $=id=>document.getElementById(id),button=$("originWorkPrint"),status=$("originWorkStatus");let mode="both",tone="color",busy=false;
  const update=()=>{for(const [id,v] of [["originWorkStudent","student"],["originWorkBoth","both"]])$(id).setAttribute("aria-pressed",String(mode===v));for(const [id,v] of [["originWorkColor","color"],["originWorkMono","mono"]])$(id).setAttribute("aria-pressed",String(tone===v));button.textContent=mode==="both"?"成り立ちワークを印刷（2ページ）":"成り立ちワークを印刷（1ページ）";};
  for(const [id,v] of [["originWorkStudent","student"],["originWorkBoth","both"]])$(id).addEventListener("click",()=>{mode=v;update();});
  for(const [id,v] of [["originWorkColor","color"],["originWorkMono","mono"]])$(id).addEventListener("click",()=>{tone=v;update();});
  button.addEventListener("click",async()=>{if(busy)return;busy=true;button.disabled=true;status.textContent="画像を確認しています。";try{const selectedTone=tone,snapshot=getData(),pages=await makePages(snapshot,mode,selectedTone);if(getData().catalogue!==snapshot.catalogue)throw Error("シリーズを選び直してください。");if(!onPrint(pages,selectedTone))throw Error("ほかの印刷を閉じてから作成してください。");status.textContent="印刷画面を開きました。";}catch(e){status.textContent="印刷できません："+e.message+" ページを読み直してください。";}finally{busy=false;button.disabled=false;}});update();
 }
 return {makePages,makeGlyphPages,makeMasterPages,mount};
})();
