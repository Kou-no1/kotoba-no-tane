"use strict";
// Original schematic diagrams: not photographic scenes, measurements or scale drawings.
const KanjiContrastVisuals=(()=>{
 const records=[
  {
    "group": "population",
    "word": "人口",
    "kind": "count",
    "caption": "人の数を数える",
    "labels": [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6"
    ],
    "params": {
      "count": 6
    },
    "source": "original-schematic-v052"
  },
  {
    "group": "population",
    "word": "人工",
    "kind": "construct",
    "caption": "人の手で作るもの",
    "labels": [
      "前",
      "後",
      "作る"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "decimal-few",
    "word": "小数",
    "kind": "decimal",
    "caption": "数の大きさ",
    "labels": [
      "1",
      "1.5",
      "2"
    ],
    "params": {
      "filled": 15,
      "total": 20
    },
    "source": "original-schematic-v052"
  },
  {
    "group": "decimal-few",
    "word": "少数",
    "kind": "minority",
    "caption": "8人の中の2人",
    "labels": [
      "2人",
      "8人"
    ],
    "params": {
      "selected": 2,
      "total": 8
    },
    "source": "original-schematic-v052"
  },
  {
    "group": "routes",
    "word": "海路",
    "kind": "route",
    "caption": "海の上を通る道",
    "labels": [
      "港 A",
      "港 B"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "routes",
    "word": "回路",
    "kind": "circuit",
    "caption": "電流が流れる通り道",
    "labels": [
      "電池",
      "豆電球"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "gakki",
    "word": "楽器",
    "kind": "sound",
    "caption": "音を出すための道具",
    "labels": [
      "たたく",
      "音"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "gakki",
    "word": "学期",
    "kind": "terms",
    "caption": "一年を3つに分けた例",
    "labels": [
      "1学期",
      "2学期",
      "3学期"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "kikan",
    "word": "期間",
    "kind": "period",
    "caption": "始めから終わりまで",
    "labels": [
      "始め",
      "終わり",
      "一週間"
    ],
    "params": {
      "days": 7
    },
    "source": "original-schematic-v052"
  },
  {
    "group": "kikan",
    "word": "気管",
    "kind": "airway",
    "caption": "空気の道（かんたんな図）",
    "labels": [
      "口・鼻",
      "気管",
      "はい"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "eisei",
    "word": "衛生",
    "kind": "hygiene",
    "caption": "手をあらい、清けつにする",
    "labels": [
      "前",
      "後",
      "よごれ"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "eisei",
    "word": "衛星",
    "kind": "orbit",
    "caption": "中心の天体のまわりを回る",
    "labels": [
      "地球",
      "衛星"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "weekly-habit",
    "word": "週刊",
    "kind": "week",
    "caption": "一週間ごとに発行する",
    "labels": [
      "1週目",
      "2週目",
      "3週目"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "weekly-habit",
    "word": "習慣",
    "kind": "daily",
    "caption": "毎日くり返す行動",
    "labels": [
      "月",
      "火",
      "水",
      "木",
      "金",
      "土",
      "日"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "heat-thickness",
    "word": "暑い",
    "kind": "airTemp",
    "caption": "気温が高い",
    "labels": [
      "外の気温",
      "高い"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "heat-thickness",
    "word": "熱い",
    "kind": "waterTemp",
    "caption": "物の温度が高い",
    "labels": [
      "お湯",
      "高い"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "heat-thickness",
    "word": "厚い",
    "kind": "thickness",
    "caption": "表からうらまでの長さ",
    "labels": [
      "表",
      "うら",
      "厚さ"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "moving-post",
    "word": "移動",
    "kind": "move",
    "caption": "ある場所から別の場所へ",
    "labels": [
      "場所 A",
      "場所 B"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "moving-post",
    "word": "異動",
    "kind": "post",
    "caption": "仕事の担当が変わる",
    "labels": [
      "担当 A",
      "担当 B"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "move-copy-project",
    "word": "移す",
    "kind": "transfer",
    "caption": "同じ物を別の場所に",
    "labels": [
      "前",
      "後"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "move-copy-project",
    "word": "映す",
    "kind": "project",
    "caption": "光で像を別の面に表す",
    "labels": [
      "光",
      "像"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "move-copy-project",
    "word": "写す",
    "kind": "copy",
    "caption": "同じ形や文字をかく",
    "labels": [
      "見本",
      "写したもの"
    ],
    "params": {},
    "source": "original-schematic-v052"
  },
  {
    "group": "cut-wear",
    "word": "切る",
    "kind": "divide",
    "caption": "一まいの紙を二つに分ける",
    "labels": [
      "前",
      "後"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "cut-wear",
    "word": "着る",
    "kind": "wear",
    "caption": "体に服を身につける",
    "labels": [
      "前",
      "後"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "talk-release",
    "word": "話す",
    "kind": "talk",
    "caption": "考えをことばでつたえる",
    "labels": [
      "話す人",
      "聞く人"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "talk-release",
    "word": "放す",
    "kind": "release",
    "caption": "かごから外へ出して自由にする",
    "labels": [
      "かごの中",
      "外"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "shouka",
    "word": "消化",
    "kind": "digest",
    "caption": "食べ物を取りこみやすい形に変える",
    "labels": [
      "食べ物",
      "体の中",
      "小さなものへ"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "shouka",
    "word": "消火",
    "kind": "extinguish",
    "caption": "火を消す",
    "labels": [
      "火がある",
      "火が消えた"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "shouka",
    "word": "唱歌",
    "kind": "song",
    "caption": "学校などで歌われてきた歌",
    "labels": [
      "歌",
      "歌う"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "denki",
    "word": "電気",
    "kind": "electric",
    "caption": "電気を使って明かりをつける",
    "labels": [
      "電気",
      "明かり"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "denki",
    "word": "伝記",
    "kind": "biography",
    "caption": "一人の人物の歩みを本で読む",
    "labels": [
      "子ども",
      "大人",
      "本"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "cry",
    "word": "鳴く",
    "kind": "birdvoice",
    "caption": "鳥が声を出す",
    "labels": [
      "鳥",
      "声"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "cry",
    "word": "泣く",
    "kind": "tears",
    "caption": "目からなみだが出る",
    "labels": [
      "目",
      "なみだ"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "buy-raise",
    "word": "買う",
    "kind": "purchase",
    "caption": "お金をはらって品物を手に入れる",
    "labels": [
      "お金",
      "品物"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "buy-raise",
    "word": "飼う",
    "kind": "care",
    "caption": "動物に毎日えさをあげる",
    "labels": [
      "えさ",
      "動物"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "kouen",
    "word": "公園",
    "kind": "park",
    "caption": "遊んだり休んだりする場所",
    "labels": [
      "遊ぶ",
      "休む"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "kouen",
    "word": "講演",
    "kind": "lecture",
    "caption": "一人が多くの人の前で話す",
    "labels": [
      "話す人",
      "聞く人"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "sun-fire",
    "word": "日",
    "kind": "sun",
    "caption": "たいようが山の上に出る",
    "labels": [
      "たいよう"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "sun-fire",
    "word": "火",
    "kind": "flame",
    "caption": "ものがもえて出るひかり",
    "labels": [
      "ろうそく",
      "火"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "interest-admire",
    "word": "関心",
    "kind": "interest",
    "caption": "知りたいことに気持ちが向く",
    "labels": [
      "知りたい",
      "調べる"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "interest-admire",
    "word": "感心",
    "kind": "admire",
    "caption": "人の工夫をすばらしいと思う",
    "labels": [
      "工夫",
      "すばらしい"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "name-duty",
    "word": "氏名",
    "kind": "fullname",
    "caption": "みょう字と名前を合わせる",
    "labels": [
      "みょう字",
      "名前",
      "氏名"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "name-duty",
    "word": "使命",
    "kind": "duty",
    "caption": "果たすべき大切な仕事",
    "labels": [
      "目標",
      "仕事"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "machine-chance",
    "word": "機械",
    "kind": "machine",
    "caption": "道具で仕事をする",
    "labels": [
      "材料",
      "機械",
      "品物"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "machine-chance",
    "word": "機会",
    "kind": "chance",
    "caption": "何かをするのによい時",
    "labels": [
      "今",
      "できる時"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "weather-school",
    "word": "天候",
    "kind": "weather",
    "caption": "天気のようすをくらべる",
    "labels": [
      "晴れ",
      "雨",
      "風"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "weather-school",
    "word": "転校",
    "kind": "school",
    "caption": "通う学校が変わる",
    "labels": [
      "前の学校",
      "次の学校"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "meet-resume",
    "word": "再会",
    "kind": "reunion",
    "caption": "別れた人ともう一度会う",
    "labels": [
      "別れる",
      "会う"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "meet-resume",
    "word": "再開",
    "kind": "restart",
    "caption": "止めていたことをもう一度始める",
    "labels": [
      "行う",
      "止める",
      "始める"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "stone-will-doctor",
    "word": "石",
    "kind": "stone",
    "caption": "地面などにあるかたいもの",
    "labels": [
      "石"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "stone-will-doctor",
    "word": "意志",
    "kind": "will",
    "caption": "自分で決めた目標に向かう",
    "labels": [
      "決める",
      "目標"
    ],
    "params": {},
    "source": "original-schematic-v053"
  },
  {
    "group": "stone-will-doctor",
    "word": "医師",
    "kind": "doctor",
    "caption": "病気をしんさつする人",
    "labels": [
      "医師",
      "しんさつ"
    ],
    "params": {},
    "source": "original-schematic-v053"
  }
];
 const byWord=new Map(records.map(v=>[v.group+"\u0001"+v.word,v]));
 const kinds=new Set(["count","construct","decimal","minority","route","circuit","sound","terms","period","airway","hygiene","orbit","week","daily","airTemp","waterTemp","thickness","move","post","transfer","project","copy","divide","wear","talk","release","digest","extinguish","song","electric","biography","birdvoice","tears","purchase","care","park","lecture","sun","flame","interest","admire","fullname","duty","machine","chance","weather","school","reunion","restart","stone","will","doctor"]);
 function validate(groups,gradeOf){
  const seen=new Set();
  for(const v of records){
   const g=groups.find(g=>g.id===v.group),key=v.group+"\u0001"+v.word;
   if(seen.has(key)||!g?.entries.some(e=>e.word===v.word)||!kinds.has(v.kind)||[v.caption,...v.labels].some(t=>gradeOf(t)>g.grade))throw Error("invalid diagram "+key);
   seen.add(key);
   if(v.kind==="decimal"&&(v.params.filled!==15||v.params.total!==20))throw Error("decimal model");
   if(v.kind==="minority"&&(v.params.selected!==2||v.params.total!==8))throw Error("minority model");
   if(v.kind==="count"&&v.params.count!==6)throw Error("count model");
   if(v.kind==="period"&&v.params.days!==7)throw Error("period model");
  }
  for(const g of groups){const n=g.entries.filter(e=>byWord.has(g.id+"\u0001"+e.word)).length;if(n!==g.entries.length)throw Error("incomplete group "+g.id);}
  return {groups:new Set(records.map(v=>v.group)).size,words:records.length};
 }
 const get=(group,word)=>byWord.get(group+"\u0001"+word)||null;
 function figure(doc,group,word){
  const v=get(group,word);if(!v)return null;
  const ns="http://www.w3.org/2000/svg",svg=doc.createElementNS(ns,"svg"),fig=doc.createElement("figure"),cap=doc.createElement("figcaption");
  fig.className="meaning-visual";fig.dataset.visualWord=word;fig.dataset.visualKind=v.kind;
  svg.setAttribute("viewBox","0 0 240 110");svg.setAttribute("role","img");svg.setAttribute("aria-label",word+"："+v.caption+"（説明用の図）");
  const el=(tag,attrs)=>{const x=doc.createElementNS(ns,tag);for(const [k,y] of Object.entries(attrs))x.setAttribute(k,String(y));svg.append(x);return x;};
  const line=(x1,y1,x2,y2,more={})=>el("line",{x1,y1,x2,y2,stroke:"currentColor","stroke-width":2,"stroke-linecap":"round",...more});
  const path=(d,more={})=>el("path",{d,fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linejoin":"round","stroke-linecap":"round",...more});
  const box=(x,y,w,h,more={})=>el("rect",{x,y,width:w,height:h,rx:3,fill:"none",stroke:"currentColor","stroke-width":1.8,...more});
  const dot=(cx,cy,r,more={})=>el("circle",{cx,cy,r,stroke:"currentColor","stroke-width":1.7,fill:"none",...more});
  const label=(x,y,str,size=13)=>{const t=el("text",{x,y,"text-anchor":"middle","font-size":size,fill:"currentColor"});t.textContent=str;return t;};
  const arrow=(x1,y1,x2,y2)=>{line(x1,y1,x2,y2);const a=Math.atan2(y2-y1,x2-x1);path("M"+(x2-7*Math.cos(a-.5))+" "+(y2-7*Math.sin(a-.5))+" L"+x2+" "+y2+" L"+(x2-7*Math.cos(a+.5))+" "+(y2-7*Math.sin(a+.5)));};
  const accent={class:"visual-accent"};
  const person=(x,y,selected=false)=>{dot(x,y,6,selected?accent:{});path("M"+(x-10)+" "+(y+24)+" V"+(y+15)+" Q"+x+" "+(y+5)+" "+(x+10)+" "+(y+15)+" V"+(y+24),selected?{"stroke-width":3}:{});};
  const book=(x,y,w=36,h=27)=>{box(x,y,w,h,{rx:1});line(x+5,y+3,x+5,y+h-3);line(x+10,y+h-6,x+w-4,y+h-6);};
  const tick=(x,y)=>path("M"+(x-5)+" "+y+" l4 5 l8 -11",{"stroke-width":2.5});
  // Semantic primitives for original conceptual diagrams.
  const sun=(x,y,r=16)=>{dot(x,y,r,accent);for(let i=0;i<8;i++){const a=i*Math.PI/4;line(x+Math.cos(a)*(r+4),y+Math.sin(a)*(r+4),x+Math.cos(a)*(r+10),y+Math.sin(a)*(r+10));}};
  const flame=(x,y,scale=1)=>{const d="M"+x+" "+(y+20*scale)+" Q"+(x-19*scale)+" "+(y+15*scale)+" "+(x-10*scale)+" "+(y-4*scale)+" Q"+(x-6*scale)+" "+(y+4*scale)+" "+x+" "+(y-25*scale)+" Q"+(x+22*scale)+" "+(y+2*scale)+" "+(x+13*scale)+" "+(y+14*scale)+" Q"+(x+7*scale)+" "+(y+22*scale)+" "+x+" "+(y+20*scale)+" Z";path(d,accent);};
  const bird=(x,y)=>{el("ellipse",{cx:x,cy:y,rx:14,ry:9,fill:"none",stroke:"currentColor","stroke-width":2});dot(x+12,y-9,7,accent);dot(x+14,y-10,1.3,{fill:"currentColor"});path("M"+(x+19)+" "+(y-8)+" l7 3 -7 2 M"+(x-13)+" "+(y-1)+" l-12 -7 5 13");path("M"+(x-6)+" "+(y-2)+" q9 10 15 0");};
  const school=(x,y)=>{box(x,y,76,40,{rx:0});path("M"+(x-4)+" "+y+" L"+(x+38)+" "+(y-19)+" L"+(x+80)+" "+y);box(x+30,y+20,16,20,{rx:0});for(const dx of [8,54])box(x+dx,y+9,13,12,{rx:0,...accent});};
  const L=v.labels;
  switch(v.kind){
   case "count":
    for(let i=0;i<v.params.count;i++){const x=30+i*36;person(x,32);label(x,79,L[i]);}break;
   case "construct":
    box(15,23,77,45);path("M22 57 H85",{"stroke-dasharray":"5 4"});label(53,83,L[0]);arrow(99,45,140,45);label(120,30,L[2],11);box(148,23,77,45);box(158,34,57,23,{rx:0,...accent});path("M163 43 Q170 39 177 43 T191 43 T205 43");label(186,83,L[1]);break;
   case "decimal":
    for(let i=0;i<v.params.total;i++)box(18+i*10,32,9,26,{rx:0,...(i<v.params.filled?accent:{})});
    line(18,66,218,66);for(const [x,t] of [[18,"0"],[118,L[0]],[168,L[1]],[218,L[2]]]){line(x,62,x,71);label(x,86,t,12);}break;
   case "minority":
    for(let i=0;i<v.params.total;i++){const x=20+i*28;dot(x,36,9,i<v.params.selected?accent:{});if(i<v.params.selected)tick(x,36);}
    path("M9 54 V63 H60 V54");label(34,80,L[0],12);path("M9 84 V92 H225 V84");label(120,105,L[1],11);break;
   case "route":
    box(14,20,44,56,{rx:0});box(182,20,44,56,{rx:0});path("M58 43 C90 12 150 80 182 43",{"stroke-dasharray":"7 4","stroke-width":3});label(36,52,L[0],12);label(204,52,L[1],12);path("M102 53 L126 53 L121 60 H108 Z",accent);line(114,53,114,38);path("M114 38 L128 49 H114");break;
   case "circuit":
    path("M34 20 H206 V44 M206 64 V82 H132 M108 82 H34 V20");dot(206,54,10);path("M200 48 L212 60 M212 48 L200 60");line(108,70,108,94,{"stroke-width":3});line(132,75,132,89,{"stroke-width":2});label(120,63,L[0],12);label(169,52,L[1],12);break;
   case "sound":
    el("ellipse",{cx:63,cy:38,rx:32,ry:12,fill:"none",stroke:"currentColor","stroke-width":2});path("M31 38 V64 Q63 84 95 64 V38");line(38,16,68,35,{"stroke-width":4});label(63,94,L[0],12);path("M135 39 Q147 50 135 61 M151 29 Q173 50 151 71 M167 19 Q199 50 167 81");label(190,94,L[1]);break;
   case "terms":
    for(let i=0;i<3;i++){box(15+70*i,34,66,34,i===1?accent:{});label(48+70*i,55,L[i],12);}line(15,78,221,78);break;
   case "period":
    for(let i=0;i<v.params.days;i++)box(23+i*28,35,24,24,i%2?{}:accent);path("M23 29 V20 H215 V29");label(119,15,L[2],12);label(23,79,L[0],12);label(215,79,L[1],12);break;
   case "airway":
    box(13,33,62,30);box(89,33,62,30,accent);box(165,33,62,30);label(44,52,L[0],12);label(120,52,L[1],12);label(196,52,L[2],12);arrow(76,48,88,48);arrow(152,48,164,48);break;
   case "hygiene":
    box(18,24,74,48);box(148,24,74,48);for(const [x,y] of [[35,39],[51,32],[68,54],[45,60],[79,37]])dot(x,y,2,{fill:"currentColor"});dot(170,44,2,{fill:"currentColor"});arrow(97,48,142,48);label(55,88,L[0]);label(185,88,L[1]);label(55,18,L[2],11);break;
   case "orbit":
    el("ellipse",{cx:117,cy:51,rx:85,ry:36,fill:"none",stroke:"currentColor","stroke-width":1.8,"stroke-dasharray":"5 4"});dot(117,51,23,accent);label(117,55,L[0],12);dot(181,27,7,{fill:"currentColor"});line(188,25,209,15);label(210,12,L[1],11);break;
   case "week":
    for(let i=0;i<3;i++){const x=20+i*75;book(x,29,45,34);label(x+22,82,L[i],12);if(i<2)arrow(x+48,46,x+68,46);}break;
   case "daily":
    for(let i=0;i<7;i++){const x=9+i*32;box(x,25,28,49);label(x+14,42,L[i],12);tick(x+14,60);}break;
   case "airTemp":case "waterTemp":
    box(33,18,18,55,{rx:8});dot(42,77,12,accent);line(42,28,42,76,{"stroke-width":5,class:"visual-accent-stroke"});for(let i=0;i<4;i++)line(52,27+i*12,60,27+i*12);
    box(83,24,142,57);if(v.kind==="airTemp"){path("M94 48 Q111 38 129 48 T164 48 T200 48",{"stroke-dasharray":"5 4"});}else{path("M105 53 H200 V71 H105 Z");path("M105 53 Q120 46 135 53 T165 53 T195 53");path("M140 43 Q130 34 140 25 M170 43 Q160 34 170 25");}
    label(154,94,L[0],12);label(67,19,L[1],12);break;
   case "thickness":
    box(51,20,100,57,{rx:1});for(let y=28;y<77;y+=8)line(57,y,145,y,{"stroke-width":1});line(51,20,151,20,{"stroke-width":4});line(51,77,151,77,{"stroke-width":4});line(160,20,182,20);line(160,77,182,77);arrow(173,49,173,21);arrow(173,49,173,76);label(30,23,L[0],12);label(30,80,L[1],12);label(203,53,L[2],12);break;
   case "move":
    box(12,22,78,52);box(150,22,78,52);person(51,34,true);person(189,34,true);arrow(99,48,141,48);label(51,91,L[0],12);label(189,91,L[1],12);break;
   case "post":
    person(29,29,true);person(165,29,true);box(46,20,45,50);for(let y=31;y<=57;y+=12){tick(55,y);line(65,y,83,y);}box(181,20,45,50);path("M190 32 H217 M190 44 H217 M190 56 H217");dot(204,67,2,{fill:"currentColor"});arrow(99,48,141,48);label(51,91,L[0],12);label(189,91,L[1],12);break;
   case "transfer":
    for(const x of [9,147]){box(x,23,84,49,{rx:0});line(x+42,23,x+42,72);}
    book(15,33,30,27);book(195,33,30,27);arrow(99,48,141,48);label(51,91,L[0]);label(189,91,L[1]);break;
   case "project":
    box(15,36,42,30);dot(57,51,4);path("M61 51 L160 21 M61 51 L160 79",{"stroke-dasharray":"4 4"});box(160,17,63,66);path("M171 65 L191 35 L211 65 Z",accent);label(109,43,L[0],12);label(191,98,L[1],12);break;
   case "copy":
    box(12,22,78,54);box(150,22,78,54);for(const x of [51,189])path("M"+(x-16)+" 61 L"+x+" 33 L"+(x+16)+" 61 Z",accent);path("M205 49 L218 34 L224 39 L211 54 Z",{"stroke-width":1.5});arrow(99,48,141,48);label(51,91,L[0],12);label(189,91,L[1],12);break;
   case "divide":
    box(20,22,65,50,{rx:0});line(52.5,22,52.5,72,{"stroke-dasharray":"4 4"});arrow(97,47,135,47);box(145,22,30,50,{rx:0,...accent});box(183,22,30,50,{rx:0,...accent});label(52,91,L[0]);label(179,91,L[1]);break;
   case "wear":
    person(49,27);path("M132 34 L147 22 L155 28 L169 28 L177 22 L192 34 L183 49 L176 45 V77 H148 V45 L141 49 Z",accent);dot(162,15,7);arrow(83,51,121,51);label(49,91,L[0]);label(162,91,L[1]);break;
   case "talk":
    person(42,46);person(197,46,true);box(65,12,98,36,{rx:9});path("M76 48 L72 58 L89 48");line(82,24,146,24);line(82,35,128,35);arrow(88,61,153,61);label(42,92,L[0]);label(197,92,L[1]);break;
   case "release":
    box(12,23,80,56);for(let x=23;x<88;x+=12)line(x,23,x,79,{"stroke-width":1});bird(50,47);arrow(99,49,144,49);bird(190,47);label(52,96,L[0],12);label(190,96,L[1]);break;
   case "digest":
    box(12,23,58,48);dot(41,47,13,accent);arrow(74,47,90,47);box(93,23,57,48);path("M103 30 Q123 41 111 50 T139 61",{"stroke-dasharray":"3 3"});arrow(153,47,170,47);box(173,23,55,48);for(const [x,y] of [[185,35],[201,36],[216,35],[188,56],[205,56],[216,58]])dot(x,y,3,accent);label(41,89,L[0],11);label(121,89,L[1],11);label(201,89,L[2],11);break;
   case "extinguish":
    flame(53,43,.86);line(22,65,83,65);arrow(95,47,145,47);box(160,59,55,6,{rx:0});path("M173 49 Q166 40 176 33 M190 49 Q183 40 193 33",{"stroke-dasharray":"3 4"});label(53,94,L[0]);label(188,94,L[1]);break;
   case "song":
    book(16,27,65,48);for(const [x,y] of [[38,40],[58,52]]){dot(x,y,3,{fill:"currentColor"});line(x+3,y,x+3,y-12);}arrow(91,51,130,51);person(175,37);path("M183 42 Q195 35 207 42 M187 51 Q201 43 214 51");label(48,94,L[0]);label(175,94,L[1]);break;
   case "electric":
    box(20,31,44,39);line(33,40,33,57,{"stroke-width":3});line(26,48,40,48);line(48,48,58,48);arrow(78,49,143,49);dot(181,43,19,accent);path("M173 60 V72 H189 V60");for(const [x1,y1,x2,y2] of [[181,12,181,4],[210,43,219,43],[152,43,143,43],[202,23,208,16]])line(x1,y1,x2,y2);label(42,91,L[0]);label(181,91,L[1]);break;
   case "biography":
    person(32,34);person(93,25,true);arrow(53,48,71,48);arrow(119,48,143,48);book(154,22,66,54);label(32,91,L[0],11);label(93,91,L[1],11);label(187,91,L[2]);break;
   case "birdvoice":
    bird(65,48);path("M100 38 Q114 48 100 58 M116 28 Q140 48 116 68 M132 18 Q165 48 132 78");label(65,94,L[0]);label(173,94,L[1]);break;
   case "tears":
    path("M22 44 Q63 13 105 44 Q63 75 22 44 Z");dot(63,44,11,accent);path("M113 50 Q100 69 113 75 Q126 69 113 50 Z",accent);line(134,62,190,62);label(63,94,L[0]);label(185,55,L[1]);break;
   case "purchase":
    for(const x of [22,40,58]){dot(x,48,9,accent);line(x-3,48,x+3,48);}arrow(83,38,148,38);arrow(148,62,83,62);box(161,28,55,43,{rx:4});path("M175 28 Q188 11 202 28");label(45,92,L[0]);label(189,92,L[1]);break;
   case "care":
    box(17,42,65,24,{rx:8});for(const x of [30,44,58,72])dot(x,40,3,{fill:"currentColor"});arrow(91,50,140,50);el("ellipse",{cx:177,cy:52,rx:25,ry:16,fill:"none",stroke:"currentColor","stroke-width":2});dot(202,43,12,accent);path("M196 32 L192 12 Q199 8 201 31 M206 32 L211 12 Q217 15 212 34");dot(205,41,1.5,{fill:"currentColor"});label(49,92,L[0]);label(184,92,L[1]);break;
   case "park":
    path("M21 74 V24 H62 V74 M21 37 H62 M21 50 H62 M21 63 H62 M62 24 L108 74 H123",{"stroke-width":2.5});path("M142 50 H213 V63 H142 Z M150 63 V77 M205 63 V77");label(72,95,L[0]);label(177,95,L[1]);break;
   case "lecture":
    person(34,25,true);box(15,49,39,28,{rx:1});path("M60 26 Q82 36 60 46 M71 18 Q100 36 71 54");for(const [x,y] of [[121,26],[164,26],[207,26],[143,61],[185,61]])person(x,y);label(34,95,L[0],11);label(165,104,L[1],11);break;
   case "sun":
    sun(121,31,16);path("M10 80 L67 43 L113 80 L163 49 L230 80 Z",{"stroke-width":2.5});label(121,100,L[0]);break;
   case "flame":
    box(103,48,34,38,{rx:2});line(120,48,120,40);flame(120,25,.62);label(120,102,L[0],12);line(135,29,181,23);label(191,23,L[1]);break;
   case "interest":
    person(38,34);dot(88,30,19,accent);label(88,37,"?",21);arrow(107,48,149,48);book(158,22,63,54);label(70,94,L[0]);label(188,94,L[1]);break;
   case "admire":
    box(16,22,65,51);path("M28 60 L44 39 L59 60 Z M46 60 L62 39 L72 60 Z",accent);arrow(90,47,130,47);person(158,32);dot(199,36,17,accent);tick(199,36);label(49,94,L[0]);label(181,94,L[1],12);break;
   case "fullname":
    box(17,18,92,32);box(131,18,92,32);label(63,39,L[0],12);label(177,39,L[1],12);path("M63 53 V61 H177 V53");arrow(120,61,120,71);box(57,74,126,27,accent);label(120,92,L[2],13);break;
   case "duty":
    dot(51,44,29);dot(51,44,18);dot(51,44,6,accent);arrow(85,44,141,44);box(155,20,65,50);for(let y=32;y<=58;y+=13){tick(167,y);line(178,y,210,y);}label(51,94,L[0]);label(187,94,L[1]);break;
   case "machine":
    box(10,28,45,39);arrow(58,48,82,48);box(85,17,69,62,accent);dot(119,48,16);dot(119,48,5);for(let i=0;i<8;i++){const a=i*Math.PI/4;line(119+Math.cos(a)*16,48+Math.sin(a)*16,119+Math.cos(a)*21,48+Math.sin(a)*21,{"stroke-width":3});}arrow(157,48,178,48);box(181,28,48,39);label(32,92,L[0],11);label(119,92,L[1],11);label(205,92,L[2],11);break;
   case "chance":
    line(16,52,224,52);for(let x=22;x<=218;x+=28)line(x,47,x,57);box(103,19,69,39,accent);label(137,43,L[1],12);arrow(49,78,49,56);label(49,94,L[0]);break;
   case "weather":
    sun(42,42,13);path("M97 43 Q95 28 112 29 Q125 11 139 30 Q153 28 154 43 Z",accent);for(const x of [105,122,139])line(x,51,x-4,62);path("M178 32 Q197 24 217 32 M172 45 Q195 36 223 45 M180 59 Q200 51 216 59");label(42,91,L[0],12);label(125,91,L[1]);label(200,91,L[2]);break;
   case "school":
    school(12,30);school(152,30);arrow(99,49,141,49);label(50,91,L[0],12);label(190,91,L[1],12);break;
   case "reunion":
    person(25,32);person(86,32,true);path("M45 48 H66",{"stroke-dasharray":"3 4"});arrow(105,48,141,48);person(174,32);person(204,32,true);label(56,91,L[0]);label(188,91,L[1]);break;
   case "restart":
    for(let i=0;i<3;i++){const x=11+i*79;box(x,25,61,45,i===2?accent:{});if(i===1){line(x+24,35,x+24,61,{"stroke-width":4});line(x+37,35,x+37,61,{"stroke-width":4});}else path("M"+(x+23)+" 35 L"+(x+43)+" 48 L"+(x+23)+" 61 Z",{fill:"currentColor"});label(x+30,91,L[i],12);if(i<2)arrow(x+64,48,x+75,48);}break;
   case "stone":
    path("M44 70 L38 53 L67 30 L104 39 L116 63 L96 78 L59 79 Z",accent);path("M133 69 L145 43 L174 35 L201 55 L195 76 L154 81 Z");line(14,83,226,83);label(120,101,L[0]);break;
   case "will":
    person(33,37);dot(74,30,13,accent);tick(74,30);arrow(85,50,151,50);dot(188,48,30);dot(188,48,20);dot(188,48,7,accent);label(54,94,L[0]);label(188,94,L[1]);break;
   case "doctor":
    person(42,33,true);box(16,58,52,18);path("M39 62 V72 M34 67 H44",{"stroke-width":2.8});person(190,33);box(93,22,56,42);path("M105 48 L115 39 L123 49 L137 32");arrow(76,48,90,48);arrow(151,48,164,48);label(42,94,L[0]);label(190,94,L[1]);break;
   default:throw Error("unknown diagram "+v.kind);
  }
  cap.textContent=v.caption;fig.append(svg,cap);return fig;
 }
 return {records,get,validate,figure};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiContrastVisuals;
