"use strict";
// A curated, independent historical character catalogue. No inference from modern stroke shapes.
const KanjiOrigins=(()=>{
 const NS="http://www.w3.org/2000/svg",EXPECTED=["日","月","山","川","火"];
 function validate(data,curriculum){
  if(data?.schemaVersion!==1||data.status!=="pilot"||data.category!=="象形文字"||!Array.isArray(data.entries)||data.entries.length!==EXPECTED.length)throw Error("成り立ちデータの形式が違います。");
  if(data.entries.map(r=>r.kanji).join("")!==EXPECTED.join("")||new Set(data.entries.map(r=>r.id)).size!==EXPECTED.length)throw Error("収録漢字が違います。");
  for(const r of data.entries){
   if(!/^[a-z]+$/.test(r.id)||curriculum.get(r.kanji)!==r.grade||!["motif","summary","prompt","sourceTitle"].every(k=>typeof r[k]==="string"&&r[k].trim().length>0&&r[k].length<500))throw Error("成り立ちデータに不整合があります。");
   if(!/^https:\/\/humanum\.arts\.cuhk\.edu\.hk\/Lexis\/lexi-mf\//.test(r.source)||!r.asset||r.asset.file!==r.kanji+"-oracle.svg"||!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(r.asset.url)||!/^https:\/\/commons\.wikimedia\.org\/w\/index\.php\?title=File:/.test(r.asset.page)||r.asset.author!=="Wargaz"||!["CC0 1.0 / public domain","Public domain (ancient script)"].includes(r.asset.license)||!Number.isFinite(Date.parse(r.asset.revision)))throw Error("出典情報が違います。");
  }
  return data;
 }
 // Keep the original five-character catalogue locked. This second collection has its own provenance.
 function validateSecond(data,curriculum){
  const expected=[["木","tree","Yug"],["水","water","Wargaz"],["人","person","Wargaz"],["目","eye","Wargaz"],["口","mouth","Wargaz"]];
  if(data?.schemaVersion!==1||data.collectionId!=="02"||data.status!=="review"||data.category!=="象形文字"||data.title!=="身近な形"||!Array.isArray(data.entries)||data.entries.length!==5)throw Error("第2集の形式が違います。");
  for(const [i,r] of data.entries.entries()){
   const [k,id,author]=expected[i],asset=r.asset;
   if(r.kanji!==k||r.id!==id||r.grade!==1||curriculum.get(k)!==1||!["motif","summary","prompt","sourceTitle"].every(field=>typeof r[field]==="string"&&r[field].trim().length>0&&r[field].length<500))throw Error("第2集の漢字データが違います。");
   const source="https://humanum.arts.cuhk.edu.hk/Lexis/lexi-mf/"+(k==="木"?"oraclePiece.php?piece=":"search.php?word=")+encodeURIComponent(k);
   if(r.source!==source||!asset||asset.file!==k+"-oracle.svg"||asset.author!==author||!["CC0 1.0 / public domain","Public domain (ancient script)"].includes(asset.license)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(asset.revision)||!Number.isFinite(Date.parse(asset.revision)))throw Error("第2集の出典が違います。");
   const prefix="https://commons.wikimedia.org/w/index.php?title=File:"+encodeURIComponent(k)+"-oracle.svg&oldid=";
   if(!asset.page.startsWith(prefix)||!/^[1-9]\d*$/.test(asset.page.slice(prefix.length))||!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\//.test(asset.url)||!asset.url.endsWith("/"+encodeURIComponent(k)+"-oracle.svg"))throw Error("第2集の画像出典が違います。");
   if(asset.sha1!==undefined&&!/^[0-9a-f]{40}$/.test(asset.sha1))throw Error("画像のハッシュが違います。");
  }
  return data;
 }
 function find(data,k){return data?.entries.find(r=>r.kanji===k)??null;}
 // Each question retains its actual collection and asset path. Mixed review never depends on scene images.
 function shuffle(rows,random=Math.random){
  const out=[...rows];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
 }
 function makeQuizQuestions(sets,random=Math.random){
  const rows=sets.flatMap(({pack,data})=>data.entries.map(entry=>({pack,entry})));
  if(![5,10].includes(rows.length)||new Set(rows.map(r=>r.entry.kanji)).size!==rows.length||new Set(rows.map(r=>r.entry.id)).size!==rows.length||rows.some(r=>!["01","02"].includes(r.pack)))throw Error("クイズの資料がそろっていません。");
  return shuffle(rows,random).map(row=>({
   ...row,
   choices:rows.length===5?rows.map(r=>r.entry):shuffle([row,...shuffle(rows.filter(r=>r!==row),random).slice(0,4)],random).map(r=>r.entry)
  }));
 }
 // Local, untimed visual recognition practice; uses only reviewed historical raster copies.
 function mountQuiz(){
  const $=id=>document.getElementById(id),root=$("originQuiz");
  if(!root)return {setPack(){}};
  const start=$("originQuizStart"),mixed=$("originQuizMixed"),body=$("originQuizBody"),picture=$("originQuizPicture"),choices=$("originQuizChoices"),status=$("originQuizStatus"),progress=$("originQuizProgress"),next=$("originQuizNext"),explain=$("originQuizExplain");
  let data=null,pack="",first=null,second=null,queue=[],index=0,learned=0,skipped=0,phase="idle",mixedMode=false;
  function clear(){
   picture.replaceChildren();choices.replaceChildren();explain.textContent="";next.hidden=true;
   body.hidden=true;progress.textContent="";status.textContent="";start.textContent="5もん チャレンジ";
   mixed.textContent="10もん まとめて";queue=[];index=learned=skipped=0;phase="idle";mixedMode=false;
  }
  function setPack(id,set,one,two){
   const changed=id!==pack||set!==data;
   first=one;second=two;mixed.hidden=!first||!second;mixed.disabled=mixed.hidden;
   if(!changed&&!(mixedMode&&(!first||!second)))return;
   pack=id;data=set;clear();root.hidden=!set;start.disabled=!set;
  }
  function show(){
   picture.replaceChildren();choices.replaceChildren();explain.textContent="";next.hidden=true;body.hidden=false;
   if(index===queue.length){
    phase="done";progress.textContent="おわり！";
    status.textContent=skipped?queue.length+"もん おわり！ "+learned+"もん かくにんできたよ。"+skipped+"もんは がぞうが よめませんでした。":queue.length+"もん ぜんぶ かくにんできたよ！";
    const again=mixedMode?mixed:start;again.textContent="もういちど "+queue.length+"もん";again.focus();return;
   }
   phase="loading";const question=queue[index],row=question.entry;progress.textContent=(index+1)+" / "+queue.length+" もん";
   status.textContent="むかしの 字を よみこんでいます。";
   const img=document.createElement("img");img.width=600;img.height=600;img.alt="むかしの字の形（甲骨文字の一例）";img.hidden=true;picture.append(img);
   for(const entry of question.choices){
    const b=document.createElement("button");b.type="button";b.textContent=entry.kanji;b.disabled=true;b.dataset.quizKanji=entry.kanji;
    b.addEventListener("click",()=>{
     if(phase!=="answering")return;
     if(entry.kanji!==row.kanji){status.textContent="もういちど、形を よく見よう。";return;}
     phase="solved";learned++;status.textContent="せいかい！ "+row.kanji+" だね。";explain.textContent=row.motif+" ｜ "+row.summary;
     for(const choice of choices.children)choice.disabled=true;
     b.classList.add("origin-quiz-correct");next.hidden=false;next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";next.focus();
    });choices.append(b);
   }
   const currentImage=()=>img.isConnected&&picture.firstElementChild===img&&phase==="loading";
   img.onload=()=>{if(!currentImage())return;if(img.naturalWidth!==600||img.naturalHeight!==600){img.onerror();return;}phase="answering";img.hidden=false;status.textContent="どの かん字かな？";for(const b of choices.children)b.disabled=false;};
   img.onerror=()=>{if(!currentImage())return;phase="unavailable";skipped++;status.textContent="がぞうが よめませんでした。この もんだいは とばせます。";next.hidden=false;next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";};
   img.src=(question.pack==="02"?"./data/origins/collection-02/images/":"./data/origins/images/")+row.id+".png";
  }
  function begin(mix){
   if(!data||(mix&&(!first||!second)))return;
   const sets=mix?[{pack:"01",data:first},{pack:"02",data:second}]:[{pack,data}];
   const questions=makeQuizQuestions(sets);
   clear();mixedMode=mix;queue=questions;
   (mix?mixed:start).textContent=mix?"10もん はじめから":"5もん はじめから";show();
  }
  start.addEventListener("click",()=>begin(false));
  mixed.addEventListener("click",()=>begin(true));
  next.addEventListener("click",()=>{if(!["solved","unavailable"].includes(phase))return;index++;show();});
  return {setPack};
 }

 // Collection 03 uses conceptual models, never invented ancient characters.
 const SIGNS=Object.freeze([
  {kanji:"一",kind:"count",value:1,label:"よこ線が1本",explanation:"1本の線で、ひとつを表すよ。"},
  {kanji:"二",kind:"count",value:2,label:"よこ線が2本",explanation:"2本の線で、ふたつを表すよ。"},
  {kanji:"三",kind:"count",value:3,label:"よこ線が3本",explanation:"3本の線で、みっつを表すよ。"},
  {kanji:"上",kind:"position",value:"above",label:"よこ線より上に丸いしるし",explanation:"もとになる線より上の位置を、しるしで表すよ。"},
  {kanji:"下",kind:"position",value:"below",label:"よこ線より下に丸いしるし",explanation:"もとになる線より下の位置を、しるしで表すよ。"},
  {"kanji":"本","grade":1,"kind":"tree","value":"root","label":"木の根もとに しるし","explanation":"木の根もとに線を加え、ものごとの「もと」を表す字になったよ。","source":"https://www.kanjipedia.jp/kanji/0006505700"},
  {"kanji":"末","grade":4,"kind":"tree","value":"tip","label":"木の先に しるし","explanation":"木の枝の先にしるしを加え、先や終わりを表す字になったよ。","source":"https://www.kanjipedia.jp/kanji/0006556900"}
 ].map(Object.freeze));
 function signExamples(curriculum){
  if(SIGNS.some(r=>curriculum.get(r.kanji)!==(r.grade||1)))throw Error("指事文字の配当学年を確認してください。");
  return SIGNS;
 }
 function mountSigns({curriculum,onNavigate}){
  const $=id=>document.getElementById(id),root=$("originSigns");
  if(!root)return;
  let rows;try{rows=signExamples(curriculum);}catch{root.hidden=true;return;}
  root.hidden=false;
  const example=$("signExamples"),display=$("signModel"),prompt=$("signPrompt"),answer=$("signAnswer"),explain=$("signExplain"),reveal=$("signReveal"),study=$("signStudy"),start=$("signQuizStart"),options=$("signOptions"),status=$("signStatus"),next=$("signNext");
  let index=0,queue=[],row=rows[0],mode="learn",revealed=false,solved=false;
  function node(tag,content,cls){const e=document.createElement(tag);e.textContent=content||"";if(cls)e.className=cls;return e;}
  function model(r){
   display.replaceChildren();display.dataset.kind=r.kind;display.dataset.value=String(r.value);display.setAttribute("aria-label",r.label);
   if(r.kind==="count"){
    const group=node("div","","sign-count");group.setAttribute("aria-hidden","true");
    for(let i=0;i<r.value;i++)group.append(node("span","","sign-bar"));
    display.append(group);
   }else if(r.kind==="tree"){
    const group=node("div","","sign-tree");group.dataset.position=r.value;group.setAttribute("aria-hidden","true");group.append(node("span","木","sign-tree-glyph"),node("span","","sign-tree-mark"));display.append(group);
   }else{
    const group=node("div","","sign-position");group.setAttribute("aria-hidden","true");
    group.dataset.position=r.value;group.append(node("span","","sign-baseline"),node("span","","sign-dot"));display.append(group);
   }
  }
  function showAnswer(){
   revealed=true;answer.hidden=false;answer.textContent=row.kanji;explain.textContent=row.explanation;study.hidden=false;study.textContent=row.kanji+"の筆順を学ぶ";const ref=$("signSource");ref.hidden=!row.source;if(row.source){ref.href=row.source;ref.textContent="「"+row.kanji+"」の成り立ち（漢字ペディア）";}
  }
  function render(){
   model(row);answer.hidden=true;answer.textContent="";explain.textContent="";study.hidden=true;$("signSource").hidden=true;reveal.hidden=mode==="quiz";reveal.textContent="かん字を 見る";reveal.setAttribute("aria-expanded","false");
   status.textContent="";next.hidden=true;options.hidden=mode!=="quiz";options.replaceChildren();revealed=false;solved=false;
   prompt.textContent=mode==="quiz"?(index+1)+" / "+queue.length+" もん　どの かん字かな？":"しるしを よく見よう。";
   for(const button of example.children)button.setAttribute("aria-pressed",String(mode==="learn"&&button.dataset.signExample===row.kanji));
   if(mode==="quiz"){
    for(const r of rows){
     const button=node("button",r.kanji);button.type="button";button.dataset.signOption=r.kanji;
     button.addEventListener("click",()=>{
      if(solved)return;
      if(r!==row){status.textContent="もういちど、しるしを よく見よう。";return;}
      solved=true;showAnswer();status.textContent="せいかい！";button.classList.add("origin-quiz-correct");for(const choice of options.children)choice.disabled=true;
      next.hidden=false;next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";next.focus();
     });options.append(button);
    }
   }
  }
  for(const r of rows){
   const button=node("button",r.kanji);button.type="button";button.dataset.signExample=r.kanji;
   button.addEventListener("click",()=>{mode="learn";row=r;start.textContent=rows.length+"もん チャレンジ";render();});example.append(button);
  }
  reveal.addEventListener("click",()=>{
   if(mode!=="learn")return;
   if(revealed){revealed=false;answer.hidden=true;answer.textContent="";explain.textContent="";study.hidden=true;$("signSource").hidden=true;reveal.textContent="かん字を 見る";reveal.setAttribute("aria-expanded","false");}
   else{showAnswer();reveal.textContent="かくす";reveal.setAttribute("aria-expanded","true");}
  });
  start.addEventListener("click",()=>{mode="quiz";queue=shuffle(rows);index=0;row=queue[0];start.textContent="はじめから";render();});
  next.addEventListener("click",()=>{
   if(mode!=="quiz"||!solved)return;
   index++;
   if(index===queue.length){mode="done";prompt.textContent="おわり！";display.replaceChildren();display.removeAttribute("aria-label");delete display.dataset.kind;delete display.dataset.value;answer.hidden=true;answer.textContent="";explain.textContent="";study.hidden=true;options.hidden=true;options.replaceChildren();next.hidden=true;$("signSource").hidden=true;status.textContent=queue.length+"もん ぜんぶ かくにんできたよ！";start.textContent="もういちど "+rows.length+"もん";start.focus();return;}
   row=queue[index];render();options.querySelector("button")?.focus();
  });
  study.addEventListener("click",()=>{if(revealed&&mode!=="done")onNavigate(row.kanji);});
  start.textContent=rows.length+"もん チャレンジ";render();
 }

 // Collection 04: modern component-building models, not reconstructions of ancient glyphs.
 const COMPOUNDS=Object.freeze([
  {kanji:"林",grade:1,layout:"horizontal",parts:["木","木"],clue:"木が ならんで 生えている ところ。",explanation:"木を二つ組み合わせて、はやしを表すよ。",source:"https://www.kanjipedia.jp/kanji/0007198600"},
  {kanji:"森",grade:1,layout:"triangle",parts:["木","木","木"],clue:"木が たくさん 生いしげる ところ。",explanation:"木を三つ組み合わせて、木が多い様子を表すよ。",source:"https://www.kanjipedia.jp/kanji/0003641700"},
  {kanji:"休",grade:1,layout:"horizontal",parts:["亻","木"],clue:"人が 木のかげで ひとやすみ。",explanation:"人を表すにんべんと木。人が木のそばで休む様子を考えよう。",source:"https://www.kanjipedia.jp/kanji/0001375100/"},
  {kanji:"岩",grade:2,layout:"vertical",parts:["山","石"],clue:"山に ある 大きな 石。",explanation:"山と石を組み合わせて、大きな岩を表すよ。",source:"https://www.kanjipedia.jp/kanji/0001155100/"},
  {kanji:"畑",grade:3,layout:"horizontal",parts:["火","田"],clue:"水田ではない、作物をそだてる かわいた 土地。",explanation:"火と田を組み合わせた、日本で作られた漢字（国字）。水田とは違う、乾いた耕地を表すよ。",source:"https://www.kanjipedia.jp/kanji/0005671000"},
  {"kanji":"男","grade":1,"layout":"vertical","parts":["田","力"],"clue":"田と 昔の農具を 表す 部品。","explanation":"田と、昔の農具を表した力からなる字。昔の耕作にたずさわる人を指したとされるよ。現代では農作業は性別に関係なく行うものだね。","source":"https://www.kanjipedia.jp/kanji/0004638500"},
  {"kanji":"明","grade":2,"layout":"horizontal","parts":["日","月"],"clue":"太陽と 月の 光で あかるい。","explanation":"日と月の組み合わせで明るさを表す説明があるよ。昔には窓と月を組み合わせた別の字形もあったよ。","source":"https://www.kanjipedia.jp/kanji/0006677500"},
  {"kanji":"鳴","grade":2,"layout":"horizontal","parts":["口","鳥"],"clue":"鳥が 口を開いて 声を出す。","explanation":"口と鳥を組み合わせた字。鳥の声を表し、動物の鳴き声や物の音にも使うよ。","source":"https://www.kanjipedia.jp/kanji/0006693400"},
  {"kanji":"品","grade":3,"layout":"triangle","parts":["口","口","口"],"clue":"いろいろな 品物が ならんでいる。","explanation":"ここでの口は品物を表す形。三つ組み合わせ、多くの物を区別して整理する意味につながるよ。","source":"https://www.kanjipedia.jp/kanji/0005973600"},
  {"kanji":"信","grade":4,"layout":"horizontal","parts":["亻","言"],"clue":"人の ことばを まことと 考える。","explanation":"人を表すにんべんと言を組み合わせ、人の言葉が誠実であることを表す字になったよ。","source":"https://www.kanjipedia.jp/kanji/0003599100/"},
  {"kanji":"好","grade":4,"layout":"horizontal","parts":["女","子"],"clue":"子どもを 大切に 思う 気持ち。","explanation":"女と子の組み合わせで、子をいつくしむ気持ちを表したとされるよ。子を大切にする気持ちは性別に関係ないね。","source":"https://www.kanjipedia.jp/kanji/0002163400"},
  {"kanji":"意","grade":3,"layout":"vertical","parts":["音","心"],"clue":"ことばを 聞いて、心で 気持ちを 考える。","explanation":"音と心を組み合わせた字。言葉を聞き、気持ちを心で理解することから、考えや意思を表すようになったよ。","source":"https://www.kanjipedia.jp/kanji/0000162700"}
 ].map(r=>Object.freeze({...r,parts:Object.freeze(r.parts)})));
 const COMPOUND_PARTS=Object.freeze([...new Set(COMPOUNDS.flatMap(r=>r.parts))]);
 function compoundOptions(row,random=Math.random){
  if(!COMPOUNDS.includes(row))throw Error("会意文字の教材が違います。");
  const required=[...new Set(row.parts)];return shuffle([...required,...shuffle(COMPOUND_PARTS.filter(p=>!required.includes(p)),random).slice(0,6-required.length)],random);
 }
 function compoundExamples(curriculum){
  if(COMPOUNDS.some(r=>curriculum.get(r.kanji)!==r.grade||r.parts.some(p=>!COMPOUND_PARTS.includes(p))))throw Error("会意文字の配当・部品を確認してください。");
  return COMPOUNDS;
 }
 function addCompoundPart(row,placed,part){
  if(!Array.isArray(placed)||placed.length>=row.parts.length||placed.some((p,i)=>p!==row.parts[i]))return null;
  return row.parts[placed.length]===part?[...placed,part]:null;
 }
 function mountCompounds({curriculum,onNavigate}){
  const $=id=>document.getElementById(id),root=$("originCompounds");
  if(!root)return;
  let rows;try{rows=compoundExamples(curriculum);}catch{root.hidden=true;return;}
  root.hidden=false;
  const examples=$("compoundExamples"),quiz=$("compoundQuizStart"),clue=$("compoundClue"),board=$("compoundBoard"),choices=$("compoundChoices"),status=$("compoundStatus"),answer=$("compoundAnswer"),explain=$("compoundExplain"),source=$("compoundSource"),study=$("compoundStudy"),next=$("compoundNext"),reset=$("compoundReset");
  let mode="learn",row=rows[0],placed=[],queue=[],index=0;
  const el=(tag,text="",cls="")=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
  const solved=()=>placed.length===row.parts.length;
  function paint(){
   const complete=solved();
   board.dataset.layout=row.layout;board.dataset.filled=String(placed.length);
   board.replaceChildren(...row.parts.map((p,i)=>{
    const slot=el("span",placed[i]||"？","compound-slot");
    slot.dataset.slot=String(i);slot.dataset.filled=String(i<placed.length);
    if(i===placed.length)slot.classList.add("compound-active");
    slot.setAttribute("aria-label",(i+1)+"ばんめの 部品 "+(placed[i]||"まだ ない"));
    return slot;
   }));
   board.setAttribute("aria-label",row.parts.length+"この 部品の うち "+placed.length+"こ できた");
   for(const b of choices.children)b.disabled=complete;
   answer.hidden=!complete;answer.textContent=complete?row.kanji:"";explain.textContent=complete?row.explanation:"";
   source.hidden=!complete;study.hidden=!complete;
   if(complete){source.href=row.source;source.textContent="「"+row.kanji+"」の成り立ちの出典（漢字ペディア）";study.textContent=row.kanji+"の筆順を学ぶ";}
   next.hidden=mode!=="quiz"||!complete;
   next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";
   reset.hidden=mode==="done";
  }
  function show(){
   placed=[];board.hidden=false;choices.hidden=false;status.textContent="";makeChoices();
   clue.textContent=(mode==="quiz"?(index+1)+" / "+queue.length+" もん　":"")+row.clue;
   for(const b of examples.children)b.setAttribute("aria-pressed",String(mode==="learn"&&b.dataset.compoundExample===row.kanji));
   paint();
  }
  for(const r of rows){
   const b=el("button",r.kanji);b.type="button";b.dataset.compoundExample=r.kanji;b.setAttribute("aria-label",r.kanji+"（"+r.grade+"年）");
   b.addEventListener("click",()=>{mode="learn";row=r;quiz.textContent="5もん チャレンジ";show();});examples.append(b);
  }
  function makeChoices(){choices.replaceChildren();for(const part of compoundOptions(row)){
   const b=el("button",part);b.type="button";b.dataset.compoundPart=part;if(part==="亻")b.setAttribute("aria-label","にんべん");
   b.addEventListener("click",()=>{
    if(mode==="done"||solved())return;
    const updated=addCompoundPart(row,placed,part);
    if(!updated){status.textContent="もういちど、意味や ばしょを 考えよう。";return;}
    placed=updated;paint();status.textContent=solved()?"できた！":"いいね！ つぎの 部品を えらぼう。";
    if(solved())(mode==="quiz"?next:study).focus();
   });choices.append(b);
  }
  }
  quiz.addEventListener("click",()=>{mode="quiz";queue=shuffle(rows).slice(0,5);index=0;row=queue[0];quiz.textContent="はじめから";show();});
  reset.addEventListener("click",()=>{if(mode!=="done"){show();choices.querySelector("button")?.focus();}});
  next.addEventListener("click",()=>{
   if(mode!=="quiz"||!solved())return;
   index++;
   if(index===queue.length){
    mode="done";clue.textContent="おわり！";board.hidden=true;choices.hidden=true;answer.hidden=true;explain.textContent="";source.hidden=true;study.hidden=true;next.hidden=true;reset.hidden=true;
    status.textContent="5もん ぜんぶ かん字を 作れたよ！";quiz.textContent="もういちど 5もん";quiz.focus();return;
   }
   row=queue[index];show();choices.querySelector("button")?.focus();
  });
  study.addEventListener("click",()=>{if(mode!=="done"&&solved())onNavigate(row.kanji);});
  show();
 }

 // Collection 05: meaning and historical sound components, with modern Japanese reading examples.
 const PHONETICS=Object.freeze([
  {kanji:"町",grade:1,meaning:"田",sound:"丁",reading:"チョウ",meaningHint:"田に 関係する しるし",explanation:"もとは田を区切るあぜ道を表した字。今は町や町内などに使うよ。",word:"町内（ちょうない）",source:"https://www.kanjipedia.jp/kanji/0004781400"},
  {kanji:"晴",grade:2,meaning:"日",sound:"青",reading:"セイ",meaningHint:"日や 天気の しるし",explanation:"日と青を組み合わせ、空が晴れることを表すよ。",word:"晴天（せいてん）",source:"https://www.kanjipedia.jp/kanji/0003900400"},
  {kanji:"語",grade:2,meaning:"言",sound:"吾",reading:"ゴ",meaningHint:"ことばの しるし",explanation:"言と吾を組み合わせ、話したり言葉を交わしたりすることを表すよ。",word:"国語（こくご）",source:"https://www.kanjipedia.jp/kanji/0002110200"},
  {kanji:"清",grade:4,meaning:"氵",sound:"青",reading:"セイ",meaningHint:"水の しるし（さんずい）",explanation:"水を表すさんずいと青。水が澄むことから、きよいという意味を表すよ。",word:"清流（せいりゅう）",source:"https://www.kanjipedia.jp/kanji/0003887800"},
  {kanji:"銅",grade:5,meaning:"金",sound:"同",reading:"ドウ",meaningHint:"金属の しるし",explanation:"金属を表す金と同を組み合わせ、金属の一つである銅を表すよ。",word:"銅線（どうせん）",source:"https://www.kanjipedia.jp/kanji/0005279900"},
  {"kanji":"精","grade":5,"meaning":"米","sound":"青","reading":"セイ","meaningHint":"米に 関係する しるし","explanation":"米と青を組み合わせた字。もとは米を白くきれいにすることに関係し、すぐれていることなどにも使われるよ。","word":"精米（せいまい）","source":"https://www.kanjipedia.jp/kanji/0003915000"},
  {"kanji":"情","grade":5,"meaning":"忄","sound":"青","reading":"ジョウ","meaningHint":"心の しるし（りっしんべん）","explanation":"心を表すりっしんべんと青からできた字。人の気持ちなどを表すよ。晴や清とは音読みの例が違うね。","word":"感情（かんじょう）","source":"https://www.kanjipedia.jp/kanji/0003510400"},
  {"kanji":"時","grade":2,"meaning":"日","sound":"寺","reading":"ジ","meaningHint":"日や 時間の しるし","explanation":"日と寺からできた字。時刻や季節など、時間に関わる意味で使うよ。","word":"時間（じかん）","source":"https://www.kanjipedia.jp/kanji/0002876900"},
  {"kanji":"詩","grade":3,"meaning":"言","sound":"寺","reading":"シ","meaningHint":"ことばの しるし","explanation":"言と寺を組み合わせた字。気持ちや感動を言葉で表した詩に使うよ。","word":"詩集（ししゅう）","source":"https://www.kanjipedia.jp/kanji/0002816800"},
  {"kanji":"待","grade":3,"meaning":"彳","sound":"寺","reading":"タイ","meaningHint":"道や 歩くことの しるし（ぎょうにんべん）","explanation":"道に関わるぎょうにんべんと寺。立ち止まって待つことを表すよ。","word":"期待（きたい）","source":"https://www.kanjipedia.jp/kanji/0004439400"},
  {"kanji":"持","grade":3,"meaning":"扌","sound":"寺","reading":"ジ","meaningHint":"手の しるし（てへん）","explanation":"手を表すてへんと寺。手に持つことを表すよ。寺にも意味の関わりがあり、辞典では会意形声と説明されているよ。ここでは音の仲間として学ぼう。","word":"持参（じさん）","source":"https://www.kanjipedia.jp/kanji/0002874500"},
  {"kanji":"校","grade":1,"meaning":"木","sound":"交","reading":"コウ","meaningHint":"もとの意味に関わる 木の しるし","explanation":"木と交からできた字。もとは手足を固定する木の道具を指し、後に学ぶ場所などを表すようになったよ。","word":"学校（がっこう）","source":"https://www.kanjipedia.jp/kanji/0002236900"},
  {"kanji":"洋","grade":3,"meaning":"氵","sound":"羊","reading":"ヨウ","meaningHint":"水の しるし（さんずい）","explanation":"さんずいと羊を組み合わせた字。もとは川の名前で、後に広い海などを表すようになったよ。","word":"海洋（かいよう）","source":"https://www.kanjipedia.jp/kanji/0006939400"},
  {"kanji":"油","grade":3,"meaning":"氵","sound":"由","reading":"ユ","meaningHint":"もとの意味に関わる 水の しるし","explanation":"さんずいと由を組み合わせた字。もとは川の名前で、後にあぶらを表すためにも使われたよ。","word":"石油（せきゆ）","source":"https://www.kanjipedia.jp/kanji/0006827000"},
  {"kanji":"宙","grade":6,"meaning":"宀","sound":"由","reading":"チュウ","meaningHint":"屋根の形をした しるし（うかんむり）","explanation":"うかんむりと由からできた字。今は広い空間を表す宇宙などに使うよ。油とは音読みの例が違うね。","word":"宇宙（うちゅう）","source":"https://www.kanjipedia.jp/kanji/0004735300"}
 ].map(Object.freeze));
 const PHONETIC_PARTS=Object.freeze([...new Set(PHONETICS.flatMap(r=>[r.meaning,r.sound]))]);
 function phoneticExamples(curriculum){
  if(PHONETICS.some(r=>curriculum.get(r.kanji)!==r.grade||r.meaning===r.sound||!r.reading||!r.word))throw Error("形声文字の配当・部品を確認してください。");
  return PHONETICS;
 }
 function phoneticFamilies(rows){
  return [...new Set(rows.map(r=>r.sound))].map(sound=>({sound,entries:rows.filter(r=>r.sound===sound)})).filter(g=>g.entries.length>1);
 }
 function phoneticOptions(row,random=Math.random){
  if(!PHONETICS.includes(row))throw Error("形声文字の教材が違います。");
  return shuffle([row.meaning,row.sound,...shuffle(PHONETIC_PARTS.filter(p=>p!==row.meaning&&p!==row.sound),random).slice(0,2)],random);
 }
 function matchesPhoneticRole(row,role,part){
  return PHONETICS.includes(row)&&["meaning","sound"].includes(role)&&row[role]===part;
 }
 function mountPhonetics({curriculum,onNavigate}){
  const $=id=>document.getElementById(id),root=$("originPhonetics");
  if(!root)return;
  let rows;try{rows=phoneticExamples(curriculum);}catch{root.hidden=true;return;}
  root.hidden=false;
  const examples=$("phoneticExamples"),quiz=$("phoneticQuizStart"),target=$("phoneticTarget"),prompt=$("phoneticPrompt"),board=$("phoneticBoard"),choices=$("phoneticChoices"),status=$("phoneticStatus"),result=$("phoneticResult"),explain=$("phoneticExplain"),word=$("phoneticWord"),series=$("phoneticSeries"),source=$("phoneticSource"),study=$("phoneticStudy"),next=$("phoneticNext"),reset=$("phoneticReset");
  const familyButtons=$("phoneticFamilies"),families=phoneticFamilies(rows);
  let mode="learn",row=rows[0],phase="meaning",queue=[],index=0,opts=[],filter="all";
  const visibleRows=()=>filter==="all"?rows:rows.filter(r=>r.sound===filter);
  const roundSize=()=>Math.min(5,visibleRows().length);
  const resetLabel=()=>{quiz.textContent=roundSize()+"もん チャレンジ";};
  const el=(tag,text="",cls="")=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
  function paint(){
   const meaningDone=phase!=="meaning",done=phase==="done";
   board.dataset.phase=phase;board.replaceChildren();
   for(const [role,label,filled] of [["meaning","意味のヒント",meaningDone],["sound","音のヒント",done]]){
    const tile=el("div","","phonetic-role");tile.dataset.role=role;tile.dataset.filled=String(filled);tile.dataset.active=String(role===phase);
    tile.append(el("strong",label),el("span",filled?row[role]:"？","phonetic-part"));
    if(filled)tile.append(el("small",role==="meaning"?row.meaningHint:row.reading+"（音読みの例）"));
    board.append(tile);
   }
   for(const b of choices.children)b.disabled=done||(meaningDone&&b.dataset.phoneticPart===row.meaning);
   prompt.textContent=done?"できた！":phase==="meaning"?"意味の ヒントになる 部品は？":"音の ヒントになる 部品は？";
   result.hidden=!done;study.hidden=!done;next.hidden=mode!=="quiz"||!done;
   if(done){
    explain.textContent=row.explanation;word.textContent="読みの例："+row.word;
    const same=rows.filter(r=>r!==row&&r.sound===row.sound);
    series.hidden=!same.length;series.replaceChildren();
    if(same.length){
     series.append(el("strong","音の部品が同じ仲間：「"+row.sound+"」"));
     const buttons=el("div","","phonetic-family-cards");
     for(const member of [row,...same]){
      const b=el("button");b.type="button";b.dataset.phoneticFamilyMember=member.kanji;
      b.append(el("span",member.kanji,"phonetic-family-glyph"),el("small",member.reading+"・"+member.grade+"年"));
      if(member===row)b.disabled=true;
      b.addEventListener("click",()=>{mode="learn";row=member;resetLabel();show();});buttons.append(b);
     }
     series.append(buttons,el("p","同じ音の部品でも、今の音読みが異なることがあるよ。"));
    }
    source.href=row.source;source.textContent="「"+row.kanji+"」の出典（漢字ペディア）";study.textContent=row.kanji+"の筆順を学ぶ";
    next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";
   }else{explain.textContent="";word.textContent="";series.hidden=true;series.replaceChildren();source.removeAttribute("href");source.textContent="";}
  }
  function show(){
   phase="meaning";opts=phoneticOptions(row);target.hidden=false;target.textContent=row.kanji;board.hidden=false;choices.hidden=false;reset.hidden=false;status.textContent="";
   $("phoneticProgress").textContent=mode==="quiz"?(index+1)+" / "+queue.length+" もん":row.grade+"年の かん字";
   for(const b of examples.children)b.setAttribute("aria-pressed",String(mode==="learn"&&b.dataset.phoneticExample===row.kanji));
   choices.replaceChildren(...opts.map(part=>{
    const b=el("button",part);b.type="button";b.dataset.phoneticPart=part;
    const names={"氵":"さんずい","忄":"りっしんべん","彳":"ぎょうにんべん","扌":"てへん","宀":"うかんむり"};
    if(names[part])b.setAttribute("aria-label",names[part]);
    b.addEventListener("click",()=>{
     if(mode==="finished"||phase==="done")return;
     if(!matchesPhoneticRole(row,phase,part)){status.textContent="もういちど、意味と音を 考えよう。";return;}
     phase=phase==="meaning"?"sound":"done";paint();
     status.textContent=phase==="sound"?"せいかい！ つぎは 音のヒント。":"せいかい！ 二つの 部品を 見つけたよ。";
     if(phase==="done")(mode==="quiz"?next:study).focus();
     else choices.querySelector("button:not(:disabled)")?.focus();
    });return b;
   }));paint();
  }
  for(const r of rows){
   const b=el("button",r.kanji);b.type="button";b.dataset.phoneticExample=r.kanji;b.setAttribute("aria-label",r.kanji+"（"+r.grade+"年）");
   b.addEventListener("click",()=>{mode="learn";row=r;resetLabel();show();});examples.append(b);
  }
  function selectFamily(value){
   filter=value;mode="learn";row=visibleRows()[0];
   for(const b of familyButtons.children)b.setAttribute("aria-pressed",String(b.dataset.phoneticFilter===filter));
   for(const b of examples.children)b.hidden=!visibleRows().some(r=>r.kanji===b.dataset.phoneticExample);
   resetLabel();show();
  }
  for(const [value,label] of [["all","ぜんぶ"],...families.map(g=>[g.sound,g.sound+" の仲間（"+g.entries.length+"字）"])]){
   const b=el("button",label);b.type="button";b.dataset.phoneticFilter=value;b.setAttribute("aria-pressed",String(value==="all"));
   b.addEventListener("click",()=>selectFamily(value));familyButtons.append(b);
  }
  quiz.addEventListener("click",()=>{mode="quiz";queue=shuffle(visibleRows()).slice(0,roundSize());index=0;row=queue[0];quiz.textContent="はじめから";show();});
  reset.addEventListener("click",()=>{if(mode!=="finished"){show();choices.querySelector("button")?.focus();}});
  next.addEventListener("click",()=>{
   if(mode!=="quiz"||phase!=="done")return;
   index++;
   if(index===queue.length){
    mode="finished";target.hidden=true;board.hidden=true;choices.hidden=true;reset.hidden=true;result.hidden=true;study.hidden=true;next.hidden=true;
    $("phoneticProgress").textContent="おわり！";prompt.textContent="";status.textContent=queue.length+"もん ぜんぶ 意味と音を 見つけたよ！";quiz.textContent="もういちど "+roundSize()+"もん";quiz.focus();return;
   }
   row=queue[index];show();choices.querySelector("button")?.focus();
  });
  study.addEventListener("click",()=>{if(mode!=="finished"&&phase==="done")onNavigate(row.kanji);});
  show();
 }


 // Collection 06: source-linked explanations, with no unverified ancient drawings or placeholder illustrations.
 const PICTURE_MODELS=Object.freeze([
  {"kanji":"田","grade":1,"sceneId":"field","motif":"田んぼ","hint":"あぜ道で 土地を 区切っているよ。","explanation":"耕作地をあぜ道で区切った様子を表した字。今の「田」には外側の囲みと中の区切りが見えるね。","source":"https://www.kanjipedia.jp/kanji/0005083100"},
  {"kanji":"雨","grade":1,"sceneId":"rain","motif":"雨のしずく","hint":"空から 水の つぶが 落ちてくるよ。","explanation":"空から雨のしずくが降る様子を表した字。今の「雨」の内側にある点にも注目しよう。","source":"https://www.kanjipedia.jp/kanji/0000315200"},
  {"kanji":"魚","grade":2,"sceneId":"fish","motif":"さかな","hint":"ひれや 尾を 使って 水の中を 泳ぐよ。","explanation":"魚の姿をかたどった字。昔の字形と今の形を比べると、魚の頭や体などを見つけられるよ。","source":"https://www.kanjipedia.jp/kanji/0001450900"},
  {"kanji":"鳥","grade":2,"sceneId":"bird","motif":"とり","hint":"羽が あり、枝などに とまるよ。","explanation":"鳥がとまっている姿を表した字。今の字でも、もとの動物の形を想像してみよう。","source":"https://www.kanjipedia.jp/kanji/0004804200"},
  {"kanji":"馬","grade":2,"sceneId":"horse","motif":"うま","hint":"たてがみが あり、四本足で 走るよ。","explanation":"馬の全身の形からできた字。古い字形には馬の特徴が表されているよ。","source":"https://www.kanjipedia.jp/kanji/0005542700/"},
  {"kanji":"牛","grade":2,"sceneId":"cow","motif":"うしの頭","hint":"頭に つのが ある 動物だよ。","explanation":"牛の頭、とくに前へ曲がって出た角のある形を表した字。牛の全身ではなく頭に注目しよう。","source":"https://www.kanjipedia.jp/kanji/0001417100"}
 ].map(Object.freeze));
 function pictureExamples(curriculum){
  if(PICTURE_MODELS.some(r=>curriculum.get(r.kanji)!==r.grade||!r.motif||!r.hint||!r.explanation||!["field","rain","fish","bird","horse","cow"].includes(r.sceneId)||!/^https:\/\/www\.kanjipedia\.jp\/kanji\/\d+\/?$/.test(r.source)))throw Error("象形文字の配当と出典を確認してください。");
  return PICTURE_MODELS;
 }
 function pictureOptions(row,random=Math.random){
  if(!PICTURE_MODELS.includes(row))throw Error("象形文字の教材が違います。");
  return shuffle([row,...shuffle(PICTURE_MODELS.filter(r=>r!==row),random).slice(0,3)],random);
 }
 // The source images are separately reviewed; scene learning still works without this optional catalogue.
 function validateSixth(data,curriculum){
  if(data?.schemaVersion!==1||data.collectionId!=="06"||data.status!=="reviewed"||data.script!=="甲骨文字"||!Array.isArray(data.entries)||data.entries.length!==6)throw Error("第6集の字形資料の形式が違います。");
  const assets=[
   ["田-oracle.svg","3/3f","2019-01-08T15:13","bd9d42baeb037590f01c725a6c7b4d6bacbca720"],
   ["雨-oracle.svg","d/d0","2018-06-05T18:49","f232d7f3eef38f17761138c567407e3019a9b72c"],
   ["魚-oracle.svg","8/8d","2018-05-20T06:18","c16e8c95ebcb978e5fbb378ab508f62999eaa77b"],
   ["鳥-oracle.svg","a/a6","2007-05-19T09:44","a5cbd477f54f1eecd5b0b8d9e2eb7119415992d8"],
   ["馬-oracle-4.svg","a/a9","2018-01-01T02:32","48d1ca5ec203c354e67e9fa985e3f6f3cad59534"],
   ["牛-oracle.svg","0/0c","2018-05-17T01:51","ea7aa300cb6101941776e0af866ed0f08a718c89"]
  ];
  for(const [i,r] of data.entries.entries()){
   const model=PICTURE_MODELS[i],[file,folder,minute,sha1]=assets[i],asset=r?.asset;
   if(r?.kanji!==model.kanji||r.id!==model.sceneId||r.grade!==model.grade||curriculum.get(r.kanji)!==model.grade||!["prompt","sourceTitle","databaseRef","credit"].every(k=>typeof r[k]==="string"&&r[k].trim()&&r[k].length<1000)||r.source!==model.source)throw Error("第6集の漢字と出典が違います。");
   const bird=r.id==="bird",prefix="https://commons.wikimedia.org/w/index.php?title=File:"+encodeURIComponent(file)+"&oldid=";
   if(!asset||asset.file!==file||asset.url!=="https://upload.wikimedia.org/wikipedia/commons/"+folder+"/"+encodeURIComponent(file)||typeof asset.page!=="string"||!asset.page.startsWith(prefix)||!/^[1-9]\d*$/.test(asset.page.slice(prefix.length))||asset.author!==(bird?"Chanueting":"Wargaz")||asset.sha1!==sha1||typeof asset.revision!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(asset.revision)||asset.revision.slice(0,16)!==minute||!Number.isFinite(Date.parse(asset.revision)))throw Error("第6集の画像資料が違います。");
   if(bird?!["Public domain (PD ancient script)","Public domain (ancient script)"].includes(asset.license):asset.license!=="CC0 1.0 / public domain")throw Error("第6集の利用条件が違います。");
   if(!r.databaseRef.startsWith(bird?"Richard Sears":"Sinica "))throw Error("第6集の原資料が違います。");
  }
  return data;
 }
 function mountPictures({curriculum,onNavigate}){
  const $=id=>document.getElementById(id),root=$("originPictureModels");
  if(!root)return;
  let rows;try{rows=pictureExamples(curriculum);}catch{root.hidden=true;return;}
  root.hidden=false;
  const examples=$("pictureExamples"),start=$("pictureQuizStart"),target=$("pictureTarget"),prompt=$("picturePrompt"),hint=$("pictureHint"),choices=$("pictureChoices"),status=$("pictureStatus"),answer=$("pictureAnswer"),motif=$("pictureMotif"),explanation=$("pictureExplanation"),source=$("pictureSource"),study=$("pictureStudy"),next=$("pictureNext"),reset=$("pictureReset");
  const el=(tag,text="",cls="")=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
  let row=rows[0],mode="learn",queue=[],index=0,solved=false,historical=null,historicalState="loading",imageVersion=0;
  const scene=$("pictureScene"),historicalPicture=$("pictureHistorical"),historicalStatus=$("pictureHistoricalStatus"),comparePrompt=$("pictureComparePrompt"),modern=$("pictureModern"),historicalSources=$("pictureHistoricalSources"),historicalSource=$("pictureHistoricalSource"),historicalCredit=$("pictureHistoricalCredit"),historicalReference=$("pictureHistoricalReference");
  function sceneImage(r,decorative=false){
   const img=document.createElement("img");img.width=508;img.height=508;img.alt=decorative?"":r.motif+"の学習用イメージ図";img.decoding="async";
   img.addEventListener("error",()=>{img.hidden=true;});
   img.src="./data/origins/collection-06/scenes/"+r.sceneId+".webp";return img;
  }
  function clearHistorical(){
   imageVersion++;historicalPicture.replaceChildren();historicalStatus.textContent="";comparePrompt.textContent="";comparePrompt.hidden=true;
   historicalSources.hidden=true;historicalSources.open=false;historicalSource.removeAttribute("href");historicalSource.textContent="";historicalCredit.textContent="";historicalReference.textContent="";
  }
  function showHistorical(){
   clearHistorical();
   if(!solved||mode==="done"||answer.hidden)return;
   const selected=row,entry=historical?.entries.find(r=>r.kanji===selected.kanji);
   if(!entry){historicalStatus.textContent=historicalState==="loading"?"字形の資料を よみこんでいます。":"字形の資料を よみこめませんでした。絵と今の漢字で学べます。";return;}
   const version=imageVersion,img=document.createElement("img");
   img.width=600;img.height=600;img.alt=selected.kanji+"の甲骨文字の一例（資料の描き起こし）";img.decoding="async";img.hidden=true;historicalPicture.append(img);
   historicalStatus.textContent="昔の字形を よみこんでいます。";
   historicalSource.href=entry.asset.page;historicalSource.textContent="「"+selected.kanji+"」の字形資料（Wikimedia Commons）";
   historicalCredit.textContent=entry.credit;historicalReference.textContent="原資料："+entry.databaseRef;historicalSources.hidden=false;
   const current=()=>version===imageVersion&&row===selected&&solved&&mode!=="done"&&!answer.hidden&&img.isConnected&&historicalPicture.firstElementChild===img;
   img.onerror=()=>{if(!current())return;img.hidden=true;historicalStatus.textContent="昔の字形の画像を よみこめませんでした。絵と今の漢字で学べます。";comparePrompt.hidden=true;};
   img.onload=()=>{if(!current())return;if(img.naturalWidth!==600||img.naturalHeight!==600){img.onerror();return;}img.hidden=false;historicalStatus.textContent="";comparePrompt.textContent=entry.prompt;comparePrompt.hidden=false;};
   img.src="./data/origins/collection-06/images/"+entry.id+".png";
  }
  function show(){
   solved=false;target.hidden=false;hint.hidden=false;choices.hidden=false;reset.hidden=false;answer.hidden=true;study.hidden=true;next.hidden=true;status.textContent="";
   clearHistorical();modern.textContent="";scene.replaceChildren();target.textContent=row.kanji;hint.textContent=row.hint;prompt.textContent=mode==="quiz"?(index+1)+" / "+queue.length+" もん　何の形かな？":"何の形から できたのかな？";
   for(const b of examples.children)b.setAttribute("aria-pressed",String(mode==="learn"&&b.dataset.pictureExample===row.kanji));
   choices.replaceChildren(...pictureOptions(row).map(option=>{
    const b=el("button","");b.type="button";b.dataset.pictureOption=option.kanji;b.append(sceneImage(option,true),el("span",option.motif));
    b.addEventListener("click",()=>{
     if(solved||mode==="done")return;
     if(option!==row){status.textContent="もういちど、形や ヒントを 考えよう。";return;}
     solved=true;status.textContent="せいかい！";for(const option of choices.children)option.disabled=true;b.classList.add("master-correct");
     motif.textContent=row.motif;scene.replaceChildren(sceneImage(row));explanation.textContent=row.explanation;source.href=row.source;source.textContent="「"+row.kanji+"」の成り立ち（漢字ペディア）";
     answer.hidden=false;modern.textContent=row.kanji;showHistorical();study.hidden=false;study.textContent=row.kanji+"の筆順を学ぶ";next.hidden=mode!=="quiz";next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";
     (mode==="quiz"?next:study).focus();
    });return b;
   }));
  }
  for(const r of rows){
   const b=el("button",r.kanji);b.type="button";b.dataset.pictureExample=r.kanji;b.setAttribute("aria-label",r.kanji+"（"+r.grade+"年）");
   b.addEventListener("click",()=>{row=r;mode="learn";start.textContent="6もん チャレンジ";show();});examples.append(b);
  }
  start.addEventListener("click",()=>{mode="quiz";queue=shuffle(rows);index=0;row=queue[0];start.textContent="はじめから";show();});
  reset.addEventListener("click",()=>{if(mode!=="done"){show();choices.firstElementChild?.focus();}});
  next.addEventListener("click",()=>{
   if(mode!=="quiz"||!solved)return;index++;
   if(index===queue.length){
    mode="done";clearHistorical();prompt.textContent="おわり！";target.hidden=true;hint.hidden=true;choices.hidden=true;answer.hidden=true;study.hidden=true;next.hidden=true;reset.hidden=true;
    status.textContent="6もん ぜんぶ かくにんできたよ！";start.textContent="もういちど 6もん";start.focus();return;
   }
   row=queue[index];show();choices.firstElementChild?.focus();
  });
  study.addEventListener("click",()=>{if(solved&&mode!=="done")onNavigate(row.kanji);});
  show();
  // Resolving a slow request updates only the currently solved card; it never reveals a reset or a different question.
  (async()=>{
   try{const response=await fetch("./data/origins/collection-06.json",{cache:"no-cache"});if(!response.ok)throw Error("missing");historical=validateSixth(await response.json(),curriculum);historicalState="ready";}
   catch{historicalState="unavailable";}
   if(solved&&mode!=="done"&&!answer.hidden)showHistorical();
  })();
 }

 // Cross-collection review of the taught models, not a universal etymology classifier.
 const MASTER_KINDS=Object.freeze([
  Object.freeze({id:"picture",label:"象形（しょうけい）",hint:"ものの形",short:"象形"}),
  Object.freeze({id:"sign",label:"指事（しじ）",hint:"数や位置のしるし",short:"指事"}),
  Object.freeze({id:"compound",label:"会意（かいい）",hint:"意味＋意味",short:"会意"}),
  Object.freeze({id:"phonetic",label:"形声（けいせい）",hint:"意味＋音",short:"形声"})
 ]);
 function masterExamples(first,second,curriculum){
  const picture=[...validate(first,curriculum).entries,...validateSecond(second,curriculum).entries].map(r=>({kanji:r.kanji,grade:r.grade,kind:"picture",clue:r.motif+"の形",explanation:r.summary,source:r.source}));
  picture.push(...pictureExamples(curriculum).map(r=>({kanji:r.kanji,grade:r.grade,kind:"picture",clue:r.hint,explanation:r.explanation,source:r.source})));
  const signs=signExamples(curriculum).map(r=>({kanji:r.kanji,grade:r.grade||1,kind:"sign",clue:r.label,explanation:r.explanation+(r.kanji==="一"?" この教材では指事の学習例として扱うよ。象形とする見方もあるよ。":""),source:r.source||"https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kakuki/12/sokai100/01_01.html"}));
  const compounds=compoundExamples(curriculum).map(r=>({kanji:r.kanji,grade:r.grade,kind:"compound",clue:r.parts.join(" ＋ ")+" ｜ "+r.clue,explanation:r.explanation,source:r.source}));
  const phonetics=phoneticExamples(curriculum).map(r=>({kanji:r.kanji,grade:r.grade,kind:"phonetic",clue:r.meaning+" ＋ "+r.sound+" ｜ 音読みの例："+r.reading,explanation:r.explanation+" 音の手がかりは「"+r.sound+"」。",source:r.source}));
  const rows=[...picture,...signs,...compounds,...phonetics];
  if(rows.length!==picture.length+SIGNS.length+COMPOUNDS.length+PHONETICS.length||new Set(rows.map(r=>r.kanji)).size!==rows.length)throw Error("まとめ教材の資料が違います。");
  return Object.freeze(rows.map(Object.freeze));
 }
 function masterQuestions(rows,mode,random=Math.random){
  if(!["quick","full"].includes(mode)||!Array.isArray(rows)||new Set(rows.map(r=>r.kanji)).size!==rows.length||rows.some(r=>!MASTER_KINDS.some(k=>k.id===r.kind))||MASTER_KINDS.some(k=>rows.filter(r=>r.kind===k.id).length<2))throw Error("まとめ教材がそろっていません。");
  if(mode==="full")return shuffle(rows,random);
  return shuffle(MASTER_KINDS.flatMap(k=>shuffle(rows.filter(r=>r.kind===k.id),random).slice(0,2)),random);
 }
 function masterGradeRows(rows,grade=0){
  if(!Array.isArray(rows)||!Number.isInteger(grade)||grade<0||grade>6)throw Error("学年の指定が違います。");
  return rows.filter(r=>!grade||r.grade===grade);
 }
 function masterGradeQuestions(rows,grade,mode,random=Math.random){
  if(!["quick","full"].includes(mode))throw Error("問題数の指定が違います。");
  if(grade===0)return masterQuestions(rows,mode,random);
  const selected=masterGradeRows(rows,grade);
  if(mode==="full"||selected.length<=8)return shuffle(selected,random);
  // Spread the short round across the types that actually exist in this grade.
  const groups=MASTER_KINDS.map(k=>shuffle(selected.filter(r=>r.kind===k.id),random));
  const sample=[];
  while(sample.length<8){
   for(const group of groups){if(group.length&&sample.length<8)sample.push(group.shift());}
  }
  return shuffle(sample,random);
 }
 function masterWorksheetRows(rows,grade=0){
  if(grade!==0){
   const selected=masterGradeRows(rows,grade);
   if(!selected.length)throw Error("この学年には収録教材がありません。");
   // Fixed, repeatable worksheet order; do not borrow a different grade's characters.
   const groups=MASTER_KINDS.map(k=>selected.filter(r=>r.kind===k.id));
   const result=[];
   while(result.length<Math.min(8,selected.length)){
    for(const group of groups){if(group.length&&result.length<Math.min(8,selected.length))result.push(group.shift());}
   }
   return result;
  }
  const order=["山","二","林","語","上","木","銅","岩"];
  const result=order.map(k=>rows.find(r=>r.kanji===k));
  if(result.some(r=>!r)||MASTER_KINDS.some(k=>result.filter(r=>r.kind===k.id).length!==2))throw Error("まとめワークの資料がそろっていません。");
  return result;
 }
 function mountMaster(curriculum,onNavigate){
  const $=id=>document.getElementById(id),root=$("originMaster");
  let rows=[],grade=0,firstSeen=null,secondSeen=null,queue=[],index=0,phase="idle",missed=new Set(),retryRows=[];
  if(!root)return {setData(){},rows(){return [];},grade(){return 0;}};
  const quick=$("masterStart8"),full=$("masterStartAll"),retry=$("masterRetry"),body=$("masterBody"),progress=$("masterProgress"),target=$("masterTarget"),clue=$("masterClue"),choices=$("masterChoices"),status=$("masterStatus"),answer=$("masterAnswer"),answerKind=$("masterAnswerKind"),explain=$("masterExplain"),source=$("masterSource"),study=$("masterStudy"),next=$("masterNext"),summary=$("masterSummary"),ready=$("masterReady");
  const el=(tag,text="",cls="")=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
  function reset(){
   queue=[];index=0;phase="idle";missed=new Set();retryRows=[];
   body.hidden=true;summary.hidden=true;retry.hidden=true;status.textContent="";choices.replaceChildren();answer.hidden=true;next.hidden=true;study.hidden=true;
  }
  const gradeButtons=$("masterGrades"),catalogue=$("masterGradeCatalogue"),detail=$("masterGradeDetail");
  function renderScope(){
   const selected=masterGradeRows(rows,grade),scope=grade?grade+"年":"全学年";
   for(const b of gradeButtons.children){
    const g=Number(b.dataset.masterGrade),count=masterGradeRows(rows,g).length;
    b.textContent=(g?g+"年":"全学年")+"（"+count+"字）";b.disabled=!rows.length||!count;b.setAttribute("aria-pressed",String(g===grade));
   }
   ready.textContent=rows.length?scope+"・"+selected.length+"字から 出題します。":"第1〜6集の資料がそろうと、まとめクイズが使えます。";
   full.textContent=selected.length?selected.length+"もん ぜんぶ":"ぜんぶ";
   quick.disabled=full.disabled=!selected.length;quick.hidden=grade!==0&&selected.length<=8;
   $("masterCount").textContent=rows.length?"4種類・全"+rows.length+"字":"4種類";
   $("masterPrint").disabled=!selected.length;
   $("masterPrintScope").textContent=selected.length?scope+"・"+Math.min(8,selected.length)+"問（A4白黒）":"教材を読み込んでいます。";
   $("masterPrintStatus").textContent="";
   detail.hidden=true;catalogue.replaceChildren();
   $("masterCatalogueCount").textContent=scope+" "+selected.length+"字";
   for(const r of selected){
    const b=el("button",r.kanji);b.type="button";b.dataset.masterCatalogueKanji=r.kanji;b.setAttribute("aria-label",r.kanji+"（"+r.grade+"年）");b.setAttribute("aria-pressed","false");
    b.addEventListener("click",()=>{
     for(const option of catalogue.children)option.setAttribute("aria-pressed",String(option===b));
     detail.hidden=false;$("masterDetailTitle").textContent=r.kanji+"・"+r.grade+"年";
     $("masterDetailKind").textContent=MASTER_KINDS.find(k=>k.id===r.kind).label;
     $("masterDetailExplain").textContent=r.explanation;
     $("masterDetailSource").href=r.source;
     $("masterDetailStudy").onclick=()=>onNavigate(r.kanji);
    });catalogue.append(b);
   }
  }
  for(let g=0;g<=6;g++){
   const b=el("button",g?g+"年":"全学年");b.type="button";b.dataset.masterGrade=String(g);b.disabled=true;b.setAttribute("aria-pressed",String(g===0));
   b.addEventListener("click",()=>{if(g===grade)return;grade=g;reset();renderScope();});gradeButtons.append(b);
  }
  function setData(first,second){
   if(first===firstSeen&&second===secondSeen)return;
   firstSeen=first;secondSeen=second;rows=[];
   if(first&&second){try{rows=masterExamples(first,second,curriculum);}catch{rows=[];}}
   if(!masterGradeRows(rows,grade).length)grade=0;
   reset();renderScope();
  }
  function show(){
   phase="answer";const row=queue[index];
   body.hidden=false;summary.hidden=true;retry.hidden=true;status.textContent="";
   progress.textContent=(index+1)+" / "+queue.length+" もん";
   target.textContent=row.kanji;clue.textContent=row.clue;
   answer.hidden=true;next.hidden=true;study.hidden=true;choices.replaceChildren();
   for(const kind of MASTER_KINDS){
    const b=el("button");b.type="button";b.dataset.masterKind=kind.id;
    b.append(el("strong",kind.label),el("small",kind.hint));
    b.addEventListener("click",()=>{
     if(phase!=="answer")return;
     if(row.kind!==kind.id){missed.add(row.kanji);status.textContent="もういちど、形や意味、音の ヒントを 見よう。";return;}
     phase="solved";status.textContent="せいかい！";
     for(const option of choices.children)option.disabled=true;
     b.classList.add("master-correct");answerKind.textContent=kind.label;explain.textContent=row.explanation;
     source.href=row.source;source.textContent="出典・参考資料";answer.hidden=false;study.hidden=false;study.textContent=row.kanji+"の筆順を学ぶ";next.hidden=false;next.textContent=index+1===queue.length?"おわる":"つぎの もんだい";next.focus();
    });choices.append(b);
   }
  }
  function start(nextQueue){
   if(!nextQueue.length)return;
   queue=[...nextQueue];index=0;missed=new Set();retryRows=[];show();
  }
  quick.addEventListener("click",()=>{if(rows.length)start(masterGradeQuestions(rows,grade,"quick"));});
  full.addEventListener("click",()=>{if(rows.length)start(masterGradeQuestions(rows,grade,"full"));});
  retry.addEventListener("click",()=>{if(retryRows.length)start(shuffle(retryRows));});
  next.addEventListener("click",()=>{
   if(phase!=="solved")return;
   index++;
   if(index<queue.length){show();choices.firstElementChild?.focus();return;}
   phase="done";body.hidden=true;summary.hidden=false;retryRows=queue.filter(r=>missed.has(r.kanji));
   $("masterSummaryText").textContent=queue.length+"もん ぜんぶ かくにんできたよ！";
   $("masterSummaryDetail").textContent=retryRows.length?"もういちど たしかめる字："+retryRows.map(r=>r.kanji).join("・"):"すべて さいしょの えらび方で せいかいしたよ。";
   retry.hidden=!retryRows.length;retry.textContent=retryRows.length+"もん もういちど";
   (retryRows.length?retry:quick.hidden?full:quick).focus();
  });
  study.addEventListener("click",()=>{if(phase==="solved")onNavigate(queue[index].kanji);});
  return {setData,rows:()=>rows,grade:()=>grade};
 }
 function mount({curriculum,onNavigate=()=>{}}){
  const master=mountMaster(curriculum,onNavigate);
  mountPictures({curriculum,onNavigate});
  mountSigns({curriculum,onNavigate});
  mountCompounds({curriculum,onNavigate});
  mountPhonetics({curriculum,onNavigate});
  const $=id=>document.getElementById(id);
  let catalogue=null,second=null,pack="01",strokes=null,selected="",active="",revealed=false,loading=true,secondLoading=true,secondScenesReady=false;
  const current=()=>pack==="02"&&second?second:catalogue;
  const quiz=mountQuiz();
  function choosePack(next,k=""){if(next==="02"&&!second)return;pack=next;active=find(current(),k)?k:current()?.entries[0]?.kanji||"";revealed=false;}
  function el(tag,value,cls){const e=document.createElement(tag);e.textContent=value??"";if(cls)e.className=cls;return e;}
  function renderScene(r){
   const question=$("originSceneQuestion"),status=$("originSceneStatus");
   // Replace the element to prevent late load/error events from a previous character.
   const img=el("img");img.id="originSceneImage";img.width=508;img.height=508;img.hidden=true;img.alt="";
   $("originSceneImage").replaceWith(img);
   question.hidden=revealed;status.hidden=true;
   $("originSceneCaption").textContent=revealed?"学習用イメージ図（GPT Images）":"答えを開いてイメージ図を見よう";
   if(!revealed)return;
   if(pack==="02"&&!secondScenesReady){status.hidden=false;status.textContent="第2集の情景イラストは準備中です。";$("originSceneCaption").textContent="学習用イメージ図・未同梱";return;}
   status.hidden=false;status.textContent="イメージ図を読み込んでいます。";
   img.alt=r.motif+"を描いた学習用イメージ図";
   img.dataset.sceneId=r.id;
   img.onload=()=>{if(!img.isConnected)return;img.hidden=false;status.hidden=true;};
   img.onerror=()=>{if(!img.isConnected)return;img.hidden=true;status.hidden=false;status.textContent="イメージ図は未同梱です。下の説明を読もう。";};
   img.src=(pack==="02"?"./data/origins/collection-02/scenes/":"./data/origins/scenes/")+r.id+".webp";
  }
  function render(){
   const set=current();
   quiz.setPack(pack,catalogue?set:null,catalogue,secondLoading?null:second);
   master.setData(catalogue,secondLoading?null:second);
   $("originContent").hidden=!catalogue;
   $("originStatus").textContent=loading?"資料を読み込んでいます。":!catalogue?"成り立ちの資料を読み込めませんでした。筆順などはそのまま使えます。":find(catalogue,selected)||find(second,selected)?"この漢字の成り立ちを学べます。":"現在の漢字の個別解説は未収録です。収録済みの漢字から選べます。";
   $("originCollectionCount").textContent=second?"古字形・解説10字／情景"+(secondScenesReady?10:5)+"字":"5字の成り立ち教材";
   $("originPack02").disabled=!second||secondLoading;
   $("originPack02").textContent=secondLoading?"第2集 読み込み中":second?"第2集 身近な形":"第2集 未読込";
   for(const id of ["01","02"])$("originPack"+id).setAttribute("aria-pressed",String(pack===id));
   $("originPackStatus").textContent=pack==="02"?(secondScenesReady?"第2集：古字形・情景イラスト・2種類のワークを収録。":"第2集：古字形・解説・古字形くらべワークを収録。情景イラストつき教材は準備中です。"):"第1集：画像・解説・印刷ワークが利用できます。";
   $("originWorkControls").hidden=pack!=="01"&&!secondScenesReady;
   $("originWorkPending").hidden=pack!=="02"||secondScenesReady;
   $("originGlyphWorkControls").hidden=pack!=="02"||!second;
   if(!catalogue||!set)return;
   if(!find(set,active))active=set.entries[0].kanji;
   $("originChoices").replaceChildren(...set.entries.map(r=>{
    const b=el("button",r.kanji);b.type="button";b.dataset.originKanji=r.kanji;b.setAttribute("aria-label",r.kanji+"の成り立ち");b.setAttribute("aria-pressed",String(active===r.kanji));
    b.addEventListener("click",()=>{active=r.kanji;revealed=false;render();$("originChoices").querySelector('[data-origin-kanji="'+active+'"]')?.focus();});return b;
   }));
   const r=find(set,active);
   $("originTitle").textContent=r.kanji+"の成り立ち";
   $("originModern").textContent="";
   const model=strokes?.characters[active];
   if(model){const svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox","0 0 109 109");svg.setAttribute("role","img");svg.setAttribute("aria-label","今の漢字 "+active+" の筆順手本");
    for(const s of model.strokes){const p=document.createElementNS(NS,"path");for(const [key,value] of Object.entries({d:s.d,fill:"none",stroke:"#23364c","stroke-width":"3.5","stroke-linecap":"round","stroke-linejoin":"round"}))p.setAttribute(key,value);svg.append(p);} $("originModern").append(svg);
   }else $("originModern").append(el("span",active,"origin-glyph-fallback"));
   $("originModernCaption").textContent=model?"今の漢字・KanjiVGの手本":"今の漢字（端末の文字）";
   // Only load local raster copies. The original-source link is always available.
   const img=el("img");img.alt=active+"の甲骨文字の一例（資料に基づく描き起こし）";img.width=600;img.height=600;img.hidden=true;img.dataset.originAsset=r.id;
   const asset=$("originAncient");asset.replaceChildren(img);
   $("originImageStatus").hidden=false;$("originImageStatus").textContent="古い字形の画像を読み込んでいます。";
   img.addEventListener("load",()=>{if(img.isConnected){img.hidden=false;$("originImageStatus").hidden=true;}});
   img.addEventListener("error",()=>{if(img.isConnected){img.hidden=true;$("originImageStatus").hidden=false;$("originImageStatus").textContent="同梱画像がありません。下の出典から古い字形を確認できます。";}});
   img.src=(pack==="02"?"./data/origins/collection-02/images/":"./data/origins/images/")+r.id+".png";
   renderScene(r);
   $("originPrompt").textContent=r.prompt;
   $("originMotif").textContent="もとになった形："+r.motif;
   $("originSummary").textContent=r.summary;
   $("originAnswer").hidden=!revealed;
   $("originReveal").setAttribute("aria-expanded",String(revealed));$("originReveal").textContent=revealed?"説明をかくす":"何の形からできたか見る";
   $("originReference").href=r.source;$("originReference").textContent=r.sourceTitle;
   $("originAssetLink").href=r.asset.page;$("originAssetLink").textContent="古い字形："+r.asset.file;
   $("originAssetCredit").textContent="描き起こし："+r.asset.author+" ／ "+r.asset.license+"（Wikimedia Commons）";
   $("originOpenStudy").textContent=active+"の筆順を学ぶ";
  }
  $("originReveal").addEventListener("click",()=>{
   if(!current())return;revealed=!revealed;renderScene(find(current(),active));
   $("originAnswer").hidden=!revealed;$("originReveal").setAttribute("aria-expanded",String(revealed));$("originReveal").textContent=revealed?"説明をかくす":"何の形からできたか見る";
  });
  $("originOpenStudy").addEventListener("click",()=>{if(find(current(),active))onNavigate(active);});
  async function load(){
   try{const res=await fetch("./data/origins/catalogue.json",{cache:"no-cache"});if(!res.ok)throw Error("missing");catalogue=validate(await res.json(),curriculum);if(find(catalogue,selected))active=selected;}
   catch{catalogue=null;}finally{loading=false;render();}
  }
  async function loadSecond(){
   try{const res=await fetch("./data/origins/collection-02.json",{cache:"no-cache"});if(!res.ok)throw Error("missing");second=validateSecond(await res.json(),curriculum);if(catalogue&&find(second,selected))choosePack("02",selected);}
   catch{second=null;}
   if(second){
    try{const response=await fetch("./data/origins/collection-02-scenes-ready.json",{cache:"no-cache"});if(!response.ok)throw Error("missing");const marker=await response.json();secondScenesReady=marker.schemaVersion===1&&marker.collectionId==="02"&&marker.lockSha256==="b4e69997976c051c1519902511abcb90f2ed3702a50305cabc6d09e700c047e2"&&Array.isArray(marker.ids)&&marker.ids.join(",")==="tree,water,person,eye,mouth";}
    catch{secondScenesReady=false;}
   }
   secondLoading=false;render();
  }
  $("originPack01").addEventListener("click",()=>{if(!catalogue)return;choosePack("01");render();});
  $("originPack02").addEventListener("click",()=>{if(!second||!catalogue)return;choosePack("02");render();});
  load().then(loadSecond);
  return {snapshot(){return {catalogue:pack==="01"?catalogue:secondScenesReady?second:null,secondCatalogue:pack==="02"?second:null,masterRows:master.rows(),masterGrade:master.grade(),strokes};},select(k,next){const changed=k!==selected;selected=k;strokes=next;if(changed&&find(catalogue,k))choosePack("01",k);else if(changed&&find(second,k))choosePack("02",k);render();}};
 }
 return {validate,validateSecond,validateSixth,find,makeQuizQuestions,signExamples,compoundExamples,compoundOptions,addCompoundPart,phoneticExamples,phoneticFamilies,phoneticOptions,matchesPhoneticRole,pictureExamples,pictureOptions,masterExamples,masterQuestions,masterGradeRows,masterGradeQuestions,masterWorksheetRows,MASTER_KINDS,mount};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiOrigins;
