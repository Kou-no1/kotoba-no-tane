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
  }
];
 const byWord=new Map(records.map(v=>[v.group+"\u0001"+v.word,v]));
 const kinds=new Set(["count","construct","decimal","minority","route","circuit","sound","terms","period","airway","hygiene","orbit","week","daily","airTemp","waterTemp","thickness","move","post","transfer","project","copy"]);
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
  for(const g of groups){const n=g.entries.filter(e=>byWord.has(g.id+"\u0001"+e.word)).length;if(n&&n!==g.entries.length)throw Error("incomplete group "+g.id);}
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
  const L=v.labels;
  switch(v.kind){
   case "count":
    for(let i=0;i<v.params.count;i++){const x=30+i*36;person(x,32);label(x,79,L[i]);}break;
   case "construct":
    box(15,23,77,45);path("M22 57 H85",{"stroke-dasharray":"5 4"});label(53,83,L[0]);arrow(99,45,140,45);label(120,30,L[2],11);box(148,23,77,45);box(158,34,57,23,{rx:0,...accent});path("M163 43 Q170 39 177 43 T191 43 T205 43");label(186,83,L[1]);break;
   case "decimal":
    for(let i=0;i<v.params.total;i++)box(18+i*10,32,9,26,{rx:0,...(i<v.params.filled?accent:{})});
    line(18,66,218,66);for(const [x,t] of [[118,L[0]],[168,L[1]],[218,L[2]]]){line(x,62,x,71);label(x,86,t,12);}break;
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
   case "move":case "post":
    box(12,22,78,52);box(150,22,78,52);person(51,34,true);person(189,34,true);arrow(99,48,141,48);label(51,91,L[0],12);label(189,91,L[1],12);if(v.kind==="post"){line(18,70,84,70,{"stroke-dasharray":"3 3"});line(156,70,222,70,{"stroke-width":3});}break;
   case "transfer":
    box(13,25,78,47);book(32,34);box(149,25,78,47);book(168,34);arrow(98,48,142,48);label(52,87,L[0]);label(188,87,L[1]);break;
   case "project":
    box(15,36,42,30);dot(57,51,4);path("M61 51 L160 21 M61 51 L160 79",{"stroke-dasharray":"4 4"});box(160,17,63,66);path("M171 65 L191 35 L211 65 Z",accent);label(109,43,L[0],12);label(191,98,L[1],12);break;
   case "copy":
    box(12,22,78,54);box(150,22,78,54);for(const x of [51,189])path("M"+(x-16)+" 61 L"+x+" 33 L"+(x+16)+" 61 Z",accent);arrow(99,48,141,48);label(51,91,L[0],12);label(189,91,L[1],12);break;
   default:throw Error("unknown diagram "+v.kind);
  }
  cap.textContent=v.caption;fig.append(svg,cap);return fig;
 }
 return {records,get,validate,figure};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiContrastVisuals;
