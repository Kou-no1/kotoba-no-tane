"use strict";
const KanjiStudyCore=(()=>{
 const validPath=d=>typeof d==="string"&&/^[Mm]\s*[-+.\d]/.test(d)&&/^[MmLlHhVvCcSsQqTtAaZz0-9+\-.,eE\s]+$/.test(d)&&d.length<=3000;
 function validate(data,curriculum=null){
  if(!data||data.schemaVersion!==1||data.expectedCount!==1026||!data.characters||data.source?.version!=="r20250816")throw Error("筆順データの形式が異なります。");
  const entries=Object.entries(data.characters);
  if(!entries.length||entries.length>1026||data.complete!== (entries.length===1026))throw Error("筆順データの件数が一致しません。");
  for(const [k,r] of entries){
   if(curriculum&&curriculum.get(k)!==r.grade)throw Error("配当学年が一致しません："+k);
   if(Array.from(k).length!==1||!Number.isInteger(r.grade)||r.grade<1||r.grade>6||!Array.isArray(r.strokes)||r.strokes.length<1||r.strokes.length>40||r.strokeCount!==r.strokes.length||r.strokes.some(s=>!validPath(s.d))||!Array.isArray(r.radicals))throw Error("筆順データに不整合があります："+k);
  }
  return data;
 }
 function list(data,grade=0,query=""){
  const wanted=new Set(Array.from(String(query).trim()));
  return Object.entries(data.characters).filter(([k,r])=>(!grade||r.grade===grade)&&(!wanted.size||wanted.has(k))).map(([k])=>k);
 }
 // Read-only catalogue and examples from the existing word bank.
 function catalogue(curriculum,grade=0,query=""){
  const wanted=new Set(Array.from(String(query).trim()).filter(k=>curriculum.has(k)));
  if(String(query).trim()&&!wanted.size)return [];
  return [...curriculum].filter(([k,g])=>(!grade||g===grade)&&(!wanted.size||wanted.has(k))).map(([k])=>k);
 }
 function examples(words,kanji,maxGrade,gradeOf){
  return words.filter(w=>typeof w.w==="string"&&w.w.includes(kanji)&&gradeOf(w.w)<=maxGrade)
   .map(w=>({id:w.id,word:w.w,reading:w.r,meaning:w.m,subject:w.subject,example:w.sentence&&gradeOf(w.sentence.template.replace("{}",""))<=maxGrade?w.sentence.template.replace("{}",w.w):""}));
 }
 // Search whole vocabulary entries, never infer a single character's reading.
 function normalizeReading(value){return String(value??'').normalize('NFKC').trim().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));}
 function wordLookup(words,query,curriculum){
  const q=normalizeReading(query).slice(0,80);if(!q)return {matches:[],keys:new Set()};
  const matches=words.filter(w=>normalizeReading(w.w).includes(q)||normalizeReading(w.r).includes(q));
  const keys=new Set(matches.flatMap(w=>Array.from(w.w).filter(k=>curriculum.has(k))));
  return {matches,keys};
 }
 // The Joyo table is an independent source; it does not assign school stages.
 const joyoUrl="https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/kanji/joyokanjisakuin/index.html";
 function validateReadings(data,curriculum){
  const s=data?.source,records=data?.characters;
  if(data?.schemaVersion!==1||data.expectedCount!==1026||s?.url!==joyoUrl||s.edition!=="2010-11-30"||s.stage!=="not-assigned"||s.sourceCount!==2136||!(/^[a-f0-9]{64}$/.test(s.sha256))||!records||typeof records!=="object"||Array.isArray(records)||Object.keys(records).length!==1026||curriculum.size!==1026)throw Error("音訓データの形式が異なります。");
  for(const [k,g] of curriculum){
   const r=records[k];if(!r||r.grade!==g||!Array.isArray(r.on)||!Array.isArray(r.kun)||r.on.length+r.kun.length<1||new Set([...r.on,...r.kun]).size!==r.on.length+r.kun.length||r.on.some(v=>typeof v!=="string"||!/^[ァ-ヺー]+$/.test(v))||r.kun.some(v=>typeof v!=="string"||!/^[ぁ-ゖー]+$/.test(v)))throw Error("音訓データに不整合があります："+k);
  }
  return data;
 }
 function readingLookup(data,query,kind="both"){
  const q=normalizeReading(query);
  if(!q||!data||!/^[ぁ-ゖー]+$/.test(q))return new Set();
  return new Set(Object.entries(data.characters).filter(([,r])=>
   [...(kind!=="kun"?r.on:[]),...(kind!=="on"?r.kun:[])].some(v=>normalizeReading(v)===q)).map(([k])=>k));
 }
 // Prepare an ordered worksheet queue without modifying existing learning records.
 function addBatch(input,items,curriculum,strokes,limit=12){
  const raw=Array.from(String(input??""));
  if(raw.length>120)return {ok:false,items:[...items],reason:"入力は120文字までです。"};
  const chars=raw.filter(k=>!/[\s、，,・;；]/u.test(k));
  if(!chars.length)return {ok:false,items:[...items],reason:"漢字を入力してください。"};
  const invalid=[...new Set(chars.filter(k=>!curriculum.has(k)))];
  if(invalid.length)return {ok:false,items:[...items],reason:"教育漢字以外の文字："+invalid.join(" ")};
  const missing=[...new Set(chars.filter(k=>!strokes?.characters[k]))];
  if(missing.length)return {ok:false,items:[...items],reason:"筆順が未読込の漢字："+missing.join(" ")};
  const next=[...new Set([...items,...chars])];
  if(next.length>limit)return {ok:false,items:[...items],reason:"一度に選べる漢字は"+limit+"字までです。"};
  return {ok:true,items:next,added:next.length-items.length};
 }
 function moveBatch(items,index,delta){
  const next=[...items],to=index+delta;
  if(!Number.isInteger(index)||![-1,1].includes(delta)||index<0||index>=next.length||to<0||to>=next.length)return next;
  [next[index],next[to]]=[next[to],next[index]];return next;
 }
 // Use the source's general or traditional classification, not arbitrary visible components.
 function radicalKeys(record){
  return [...new Set((record?.radicals??[]).filter(r=>r.kind==="general"||r.kind==="tradit").map(r=>r.original||r.element).filter(Boolean))];
 }
 function radicalGroups(data,curriculum,grade=0){
  const groups=new Map();
  for(const [k,g] of curriculum){
   if(grade&&g!==grade)continue;
   for(const key of radicalKeys(data?.characters[k])){
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(k);
   }
  }
  return [...groups].map(([radical,kanji])=>({radical,kanji})).sort((a,b)=>b.kanji.length-a.kanji.length||a.radical.localeCompare(b.radical,"ja"));
 }
 // Original observation prompts, not claims about etymology or interchangeable meanings.
 // Curated visual comparison prompts and explicit stroke indices for the pinned models.
 const comparisons=[
  {
    "kanji": [
      "土",
      "士"
    ],
    "category": "長さ",
    "prompt": "上下の横画の長さを見比べよう。",
    "hint": "土は下の横画が長く、士は上の横画が長い。",
    "focus": {
      "土": [
        1,
        3
      ],
      "士": [
        1,
        3
      ]
    }
  },
  {
    "kanji": [
      "未",
      "末"
    ],
    "category": "長さ",
    "prompt": "上の二本の横画は、どちらが長いかな。",
    "hint": "未は二本目、末は一本目の横画が長い。",
    "focus": {
      "未": [
        1,
        2
      ],
      "末": [
        1,
        2
      ]
    }
  },
  {
    "kanji": [
      "日",
      "目"
    ],
    "category": "画数",
    "prompt": "四角の内側の横画を数えよう。",
    "hint": "日は内側の横画が一本、目は二本。",
    "focus": {
      "日": [
        3
      ],
      "目": [
        3,
        4
      ]
    }
  },
  {
    "kanji": [
      "人",
      "入"
    ],
    "category": "接し方",
    "prompt": "二本の画の始まる位置と接する場所を見よう。",
    "hint": "この手本では、人は左はらいの方が上から始まり、入は右はらいの方が上から始まる。",
    "focus": {
      "人": [
        1,
        2
      ],
      "入": [
        1,
        2
      ]
    }
  },
  {
    "kanji": [
      "木",
      "本"
    ],
    "category": "画数",
    "prompt": "下の方に短い横画があるのはどちらかな。",
    "hint": "本には木の下の方に短い横画がある。",
    "focus": {
      "木": [
        2
      ],
      "本": [
        2,
        5
      ]
    }
  },
  {
    "kanji": [
      "大",
      "犬",
      "太"
    ],
    "category": "位置",
    "prompt": "点の有無と位置を見比べよう。",
    "hint": "大は点がなく、犬は右上、太は下の方に点がある。",
    "focus": {
      "大": [],
      "犬": [
        4
      ],
      "太": [
        4
      ]
    }
  },
  {
    "kanji": [
      "白",
      "百"
    ],
    "category": "画数",
    "prompt": "いちばん上の形を見比べよう。",
    "hint": "百にはいちばん上に横画がある。",
    "focus": {
      "白": [
        1
      ],
      "百": [
        1,
        2
      ]
    }
  },
  {
    "kanji": [
      "王",
      "玉"
    ],
    "category": "位置",
    "prompt": "右下に点があるのはどちらかな。",
    "hint": "玉には右下に点がある。",
    "focus": {
      "王": [],
      "玉": [
        5
      ]
    }
  },
  {
    "kanji": [
      "千",
      "干"
    ],
    "category": "向き",
    "prompt": "最初の画の向きと長さを比べよう。",
    "hint": "千の一画目は左はらい、干の一画目は横画。",
    "focus": {
      "千": [
        1
      ],
      "干": [
        1
      ]
    }
  },
  {
    "kanji": [
      "晴",
      "清",
      "情"
    ],
    "category": "構成",
    "prompt": "左側の部品はそれぞれ何かな。",
    "hint": "右側は青の形で共通し、左側は日・さんずい・りっしんべん。",
    "focus": {
      "晴": [
        1,
        2,
        3,
        4
      ],
      "清": [
        1,
        2,
        3
      ],
      "情": [
        1,
        2,
        3
      ]
    }
  },
  {
    "kanji": [
      "海",
      "毎"
    ],
    "category": "構成",
    "prompt": "海にあって毎にない部分を探そう。",
    "hint": "海には左側にさんずいがある。",
    "focus": {
      "海": [
        1,
        2,
        3
      ],
      "毎": []
    }
  },
  {
    "kanji": [
      "問",
      "間",
      "聞"
    ],
    "category": "構成",
    "prompt": "門の内側の形はそれぞれ何かな。",
    "hint": "問は口、間は日、聞は耳の形が内側にある。",
    "focus": {
      "問": [
        9,
        10,
        11
      ],
      "間": [
        9,
        10,
        11,
        12
      ],
      "聞": [
        9,
        10,
        11,
        12,
        13,
        14
      ]
    }
  },
  {
    "kanji": [
      "牛",
      "午"
    ],
    "category": "接し方",
    "prompt": "中央の縦画は上の横画より上に出るかな。",
    "hint": "牛は中央の縦画が上の横画より上に出る。午は上の横画から始まる。",
    "focus": {
      "牛": [
        2,
        4
      ],
      "午": [
        2,
        4
      ]
    }
  },
  {
    "kanji": [
      "田",
      "由",
      "申"
    ],
    "category": "接し方",
    "prompt": "中央の縦画が四角の上・下に出るか比べよう。",
    "hint": "田は中央の縦画が四角の内側、由は上に出る。申は上と下の両方に出る。",
    "focus": {
      "田": [
        3
      ],
      "由": [
        3
      ],
      "申": [
        5
      ]
    }
  },
  {
    "kanji": [
      "口",
      "回"
    ],
    "category": "構成",
    "prompt": "四角の中に何があるか見よう。",
    "hint": "口の内側には画がなく、回には小さな四角がある。",
    "focus": {
      "口": [],
      "回": [
        3,
        4,
        5
      ]
    }
  },
  {
    "kanji": [
      "古",
      "舌"
    ],
    "category": "向き",
    "prompt": "上の部分のいちばん初めの画を見よう。",
    "hint": "古は横画から始まり、舌は左はらいから始まる。",
    "focus": {
      "古": [
        1
      ],
      "舌": [
        1
      ]
    }
  },
  {
    "kanji": [
      "休",
      "体"
    ],
    "category": "画数",
    "prompt": "右側の下に短い横画があるかな。",
    "hint": "休の右は木、体の右は本。体には右側の下に短い横画がある。",
    "focus": {
      "休": [
        4
      ],
      "体": [
        4,
        7
      ]
    }
  },
  {
    "kanji": [
      "右",
      "石"
    ],
    "category": "接し方",
    "prompt": "上の横画と左はらいの接し方を比べよう。",
    "hint": "右の左はらいは横画より上から始まる。石の左はらいは横画の近くから始まる。この手本の筆順では最初の二画の順も違う。",
    "focus": {
      "右": [
        1,
        2
      ],
      "石": [
        1,
        2
      ]
    }
  },
  {
    "kanji": [
      "左",
      "在"
    ],
    "category": "画数",
    "prompt": "下の左側に独立した縦画があるかな。",
    "hint": "在には左下へ伸びる縦画がある。左にはその画がない。",
    "focus": {
      "左": [],
      "在": [
        3
      ]
    }
  },
  {
    "kanji": [
      "天",
      "夫"
    ],
    "category": "接し方",
    "prompt": "左はらいが上の横画より上に出るかな。",
    "hint": "この手本では天の左はらいは上の横画の近くから、夫は上の横画より上から始まる。",
    "focus": {
      "天": [
        1,
        3
      ],
      "夫": [
        1,
        3
      ]
    }
  },
  {
    "kanji": [
      "持",
      "待"
    ],
    "category": "構成",
    "prompt": "左側の部品を見比べよう。",
    "hint": "持はてへん、待はぎょうにんべん。右側は寺の形。",
    "focus": {
      "持": [
        1,
        2,
        3
      ],
      "待": [
        1,
        2,
        3
      ]
    }
  },
  {
    "kanji": [
      "鳥",
      "島"
    ],
    "category": "構成",
    "prompt": "一番下にある画のまとまりを見比べよう。",
    "hint": "鳥の下は四つの点、島の下は山の形。",
    "focus": {
      "鳥": [
        8,
        9,
        10,
        11
      ],
      "島": [
        8,
        9,
        10
      ]
    }
  },
  {
    "kanji": [
      "貝",
      "見"
    ],
    "category": "形",
    "prompt": "最後の画がどんな形か見比べよう。",
    "hint": "貝の最後は点、見の最後は曲がってはねる画。",
    "focus": {
      "貝": [
        7
      ],
      "見": [
        7
      ]
    }
  },
  {
    "kanji": [
      "雪",
      "雲"
    ],
    "category": "構成",
    "prompt": "雨かんむりの下の部分はどう違うかな。",
    "hint": "雪と雲は上の雨かんむりが共通し、下の画の形と数が違う。",
    "focus": {
      "雪": [
        9,
        10,
        11
      ],
      "雲": [
        9,
        10,
        11,
        12
      ]
    }
  }
];
 function comparisonFor(k,curriculum){return comparisons.filter(x=>x.kanji.includes(k)).map(x=>({category:x.category,prompt:x.prompt,hint:x.hint,kanji:x.kanji.filter(v=>curriculum.has(v)),focus:Object.fromEntries(x.kanji.filter(v=>curriculum.has(v)).map(v=>[v,[...x.focus[v]]]))})).filter(x=>x.kanji.length>=2);}
 function comparisonCatalogue(curriculum,grade=0){
  if(!Number.isInteger(grade)||grade<0||grade>6)return [];
  return comparisons.filter(g=>g.kanji.every(k=>curriculum.has(k))).map(g=>{
   const latest=Math.max(...g.kanji.map(k=>curriculum.get(k)));
   const representative=g.kanji.find(k=>curriculum.get(k)===latest);
   return {id:g.kanji.join(""),grade:latest,representative,kanji:[...g.kanji],category:g.category,prompt:g.prompt};
  }).filter(g=>grade===0||g.grade===grade);
 }
 function step(record,current,delta){
  return Math.max(0,Math.min(record.strokeCount,Math.trunc(Number(current)||0)+Math.trunc(Number(delta)||0)));
 }
 return {validate,list,catalogue,examples,wordLookup,validateReadings,readingLookup,addBatch,moveBatch,radicalKeys,radicalGroups,comparisonFor,comparisonCatalogue,step};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiStudyCore;
