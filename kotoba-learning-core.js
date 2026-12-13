"use strict";
(function(root,factory){const c=typeof module==="object"&&module.exports;const api=factory(c?require("./kotoba-learning-data.js"):root.KotobaLearningData);if(c)module.exports=api;else root.KotobaLearning=api;})(typeof globalThis!=="undefined"?globalThis:this,function(D){
 if(!D||D.schemaVersion!==1)throw Error("学習マップを 読みこめません");
 const areaIds=["listen","speak","vocabulary","kanji","read","write"],styles=["all","picture","text","paper"];
 const byArea=new Map(D.domains.map(d=>[d.id,d])),byItem=new Map(D.activities.map(a=>[a.id,a]));
 const unique=a=>new Set(a).size===a.length,txt=s=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=120;
 const route=/^\.\/(?:kotoba-play\.html\?mode=(?:listen|sounds|describe|story|group)|kotoba-(?:sound-chain|story|play-guide|sort|map|relations|homophones|reading|explain|story-work|reading-work|vocabulary-work|homophone-work)\.html|kanji-(?:study|library)\.html|kanji-contrast\.html#familyCourse|(?:index|test)\.html)$/;
 const image=/^\.\/data\/(?:origins\/(?:collection-(?:02|06)\/)?scenes\/[a-z]+\.webp|language\/story-scenes\/[a-z]+-e[0-2]\.webp)$/;
 function validate(){
  if(D.domains.length!==6||byArea.size!==6||D.domains.some((d,i)=>d.id!==areaIds[i])||D.activities.length!==23||byItem.size!==23||!unique(D.activities.map(a=>a.href)))throw Error("教材の 数が 違います");
  for(const a of D.activities){if(!/^[a-z]+$/.test(a.id)||![a.title,a.desc,a.sample].every(txt)||!route.test(a.href)||!Array.isArray(a.styles)||!a.styles.length||!unique(a.styles)||!a.styles.every(s=>styles.slice(1).includes(s))||(a.image!==null&&!image.test(a.image)))throw Error("教材: "+a.id);}
  const seen=new Set();let placements=0;
  for(const d of D.domains){if(![d.label,d.mark,d.description].every(txt)||!Array.isArray(d.items)||d.items.length<3||!unique(d.items)||!d.items.every(id=>byItem.has(id)))throw Error("領域: "+d.id);d.items.forEach(id=>seen.add(id));placements+=d.items.length;}
  if(seen.size!==byItem.size)throw Error("入口の ない 教材");
  return {domains:6,activities:23,placements,distinctPages:new Set(D.activities.map(a=>a.href.split(/[?#]/)[0])).size,formats:3};
 }
 validate();
 // Hand-edited search synonyms only; no external dictionary or learner data.
 const aliases=Object.freeze({
 listen:"聞く 聞き取り ききとり 指示 しじ 左右",beats:"音 おと 拍 はく モーラ 促音 長音 拗音",chain:"しりとり 尻取り 語頭 語末 音 おと",
 story:"物語 ものがたり お話 おはなし 聞く きく 読解 どっかい 順番 じゅんばん 音声",describe:"話す はなす 説明 せつめい 特徴 とくちょう",
 compose:"物語 ものがたり お話 おはなし 作文 さくぶん 話す はなす",guide:"絵カード えカード 親子 おやこ 印刷 いんさつ",
 group:"仲間 なかま 分類 ぶんるい",sort:"仲間 なかま 分類 ぶんるい きまり",map:"語彙 ごい 単語 たんご 意味 いみ 関係 かんけい",
 relations:"類義語 るいぎご 同義語 対義語 たいぎご 反対 はんたい 言い換え いいかえ 語彙 ごい",homophones:"同音異義語 どうおんいぎご 同訓異字 意味 いみ 漢字 かんじ",
 study:"漢字 かんじ 筆順 ひつじゅん 書き順 かきじゅん 熟語 じゅくご",library:"漢字 かんじ 筆順 ひつじゅん 書き順 かきじゅん 部首 ぶしゅ 音読み 訓読み 字源 成り立ち なりたち",
 contrast:"同音異義語 どうおんいぎご 同訓異字 漢字 かんじ 使い分け つかいわけ",test:"漢字 かんじ テスト 印刷 いんさつ 書き取り かきとり 問題 もんだい",
 practice:"漢字 かんじ 練習 れんしゅう 印刷 いんさつ なぞり 書く かく",reading:"読解 どっかい 物語 ものがたり 根拠 こんきょ 読む よむ",
 explain:"説明文 せつめいぶん 作文 さくぶん 要約 ようやく 書く かく 読解 どっかい",storywork:"物語 ものがたり お話 おはなし 読解 どっかい 印刷 いんさつ",
 readingwork:"読解 どっかい 作文 さくぶん 説明文 せつめいぶん 印刷 いんさつ",vocabwork:"語彙 ごい 対義語 たいぎご 類義語 るいぎご 印刷 いんさつ",homophonework:"同音異義語 どうおんいぎご 漢字 かんじ 印刷 いんさつ"
 });
 if(Object.keys(aliases).length!==byItem.size||!D.activities.every(a=>typeof aliases[a.id]==="string"))throw Error("検索語の台帳");
 function cleanQuery(value){return typeof value==="string"?value.normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,80):"";}
 const fold=value=>value.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60)).replace(/\s+/gu,"");
 const searchIndex=new Map(D.activities.map(a=>[a.id,fold([a.title,a.desc,a.sample,aliases[a.id]].join(" "))]));
 function select(area="all",style="all",query=""){
  if(area!=="all"&&!byArea.has(area)||!styles.includes(style))throw Error("えらび方が 違います");
  const q=cleanQuery(query),tokens=q.split(/\s+/u).filter(Boolean).map(fold);
  const matches=a=>(style==="all"||a.styles.includes(style))&&tokens.every(t=>searchIndex.get(a.id).includes(t));
  const counts=D.domains.map(d=>({id:d.id,count:d.items.filter(id=>matches(byItem.get(id))).length}));
  const domains=D.domains.filter(d=>area==="all"||d.id===area).map(d=>({...d,activities:d.items.map(id=>byItem.get(id)).filter(matches)}));
  const activities=[...new Map(domains.flatMap(d=>d.activities).map(a=>[a.id,a])).values()];
  return {area,style,query:q,counts,domains,activities};
 }
 function areasFor(id){if(!byItem.has(id))throw Error("教材が 違います");return D.domains.filter(d=>d.items.includes(id)).map(d=>({id:d.id,label:d.label}));}
 return Object.freeze({validate,select,cleanQuery,areasFor,domains:()=>D.domains.slice(),activities:()=>D.activities.slice()});
});
