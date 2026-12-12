"use strict";
(function(root,factory){const data=factory();if(typeof module==="object"&&module.exports)module.exports=data;else root.KotobaPlayData=data;})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const image=(src,col=0,row=0,cols=1,rows=1)=>({src,col,row,cols,rows});
 const scene=(collection,id)=>image("./data/origins/"+(collection?"collection-"+collection+"/":"")+"scenes/"+id+".webp");
 const sheet=(col,row)=>image("./data/language/sound-cards.png",col,row,3,2);
 const item=(id,name,morae,kanji,picture,clues,tags,homePrompt)=>({id,name,reading:name,morae,kanji,image:picture,clues,tags,homePrompt});
 const items=[
  item("sun","たいよう",["た","い","よ","う"],"日",scene("","sun"),["ひるの そらを あかるくするよ。","まぶしい ひかりを だすよ。"],["sky"],"絵や写真を見て話そう。本物の太陽を直接見つめないでね。"),
  item("moon","つき",["つ","き"],"月",scene("","moon"),["そらに みえるよ。","まるく みえたり、ほそく みえたりするよ。"],["sky"],"家の人と、月の見える安全な場所や絵で、形を話してみよう。"),
  item("mountain","やま",["や","ま"],"山",scene("","mountain"),["じめんが たかく もりあがっているよ。","てっぺんを いただきと よぶよ。"],["landscape"],"写真の山の形を指でたどり、高い所・低い所を伝えよう。"),
  item("river","かわ",["か","わ"],"川",scene("","river"),["みずが ながれているよ。","りょうがわに きしが あるよ。"],["waterScene","landscape"],"川へ近づく活動にはせず、絵で水の流れる向きを話そう。"),
  item("fire","ひ",["ひ"],"火",scene("","fire"),["あかるく もえているよ。","ちかづくと あつくて あぶないよ。"],["phenomenon"],"火を使ったり近づいたりせず、この絵だけで色や形を話そう。"),
  item("tree","き",["き"],"木",scene("02","tree"),["じめんに ねを はっているよ。","えだに はが ついているよ。"],["plant"],"安全な場所の木や写真で、幹・枝・葉の違いを伝えてみよう。"),
  item("water","みず",["み","ず"],"水",scene("02","water"),["ながれたり、たまったりするよ。","いれものに あわせて かたちが かわるよ。"],["waterScene"],"家の人と少量の水を透明な容器に入れ、形を見比べよう。"),
  item("person","ひと",["ひ","と"],"人",scene("02","person"),["この えでは、あしで たっているよ。","てや あしが あるよ。"],["person"],"絵の人の姿を話そう。「男の子」など自然な別の呼び方も大切にしよう。"),
  item("eye","め",["め"],"目",scene("02","eye"),["かおに あるよ。","ものを みる ときに はたらくよ。"],["bodyPart"],"目に触れず、絵を指さして、見るときに使うところを話そう。"),
  item("mouth","くち",["く","ち"],"口",scene("02","mouth"),["かおに あるよ。","たべる ときに あけるよ。"],["bodyPart"],"食べる・話すなど、口を使う場面をいくつか話してみよう。"),
  item("field","たんぼ",["た","ん","ぼ"],"田",scene("06","field"),["いねを そだてる ばしょだよ。","みずを はる じきが あるよ。"],["landscape"],"写真や絵で、田んぼと畑の違いを家の人と話してみよう。"),
  item("rain","あめ",["あ","め"],"雨",scene("06","rain"),["くもから おちてくるよ。","みずの つぶだよ。"],["waterScene","phenomenon"],"部屋の中から雨の音を聞き、どんな音に聞こえるか伝えよう。"),
  item("fish","さかな",["さ","か","な"],"魚",scene("06","fish"),["みずの なかで くらすよ。","ひれを つかって およぐよ。"],["animal"],"絵のひれや尾を指さし、形を言葉で伝えてみよう。"),
  item("bird","とり",["と","り"],"鳥",scene("06","bird"),["くちばしが あるよ。","はねが あるよ。"],["animal"],"絵のくちばし・羽・足を見て、見つけた特徴を話そう。"),
  item("horse","うま",["う","ま"],"馬",scene("06","horse"),["あしが よんほん ある どうぶつだよ。","くびに たてがみが あるよ。"],["animal","fourLegAnimal"],"馬と牛の絵を並べ、同じところと違うところを一つずつ話そう。"),
  item("cow","うし",["う","し"],"牛",scene("06","cow"),["この えでは、あたまに つのが あるよ。","かおの よこに おおきな みみが あるよ。"],["animal","fourLegAnimal"],"牛と馬の絵を並べ、耳の形や角のある・ないを見比べよう。"),
  item("stamp","きって",["き","っ","て"],null,sheet(0,0),["ゆうびんを おくる ときに つかうよ。","ふうとうや はがきに はるよ。"],["madeObject"],"家の人と切手や封筒を見て、使い方を話そう。買う必要はないよ。"),
  item("cabbage","きゃべつ",["きゃ","べ","つ"],null,sheet(1,0),["やさいの なかまだよ。","はが いくえにも かさなっているよ。"],["vegetable"],"キャベツの絵や実物を見て、葉の重なりを伝えてみよう。"),
  item("cucumber","きゅうり",["きゅ","う","り"],null,sheet(2,0),["やさいの なかまだよ。","みどりいろで、ほそながい かたちだよ。"],["vegetable"],"きゅうりとキャベツを比べ、形の違いを言ってみよう。"),
  item("train","でんしゃ",["で","ん","しゃ"],null,sheet(0,1),["せんろの うえを はしるよ。","ひとを のせて はこぶよ。"],["vehicle","madeObject"],"電車のおもちゃや絵を使い、前・後ろ・横の言葉で話そう。"),
  item("cake","ケーキ",["ケ","ー","キ"],null,sheet(1,1),["あまい たべものだよ。","この えでは、うえに くだものが のっているよ。"],["food","madeObject"],"食べなくても、絵を見て色・形・飾りを伝えられるよ。"),
  item("trumpet","らっぱ",["ら","っ","ぱ"],null,sheet(2,1),["くちで ふいて おとを だすよ。","がっきの なかまだよ。"],["instrument","madeObject"],"絵を見て、音を出す道具の名前や使い方を話してみよう。")
 ];
 // Pools are deliberately explicit. E.g. a person is an animal biologically, so
 // neither person nor body-part cards appear as negative examples of animals.
 const rules=[
  {id:"body-parts",title:"からだの ぶぶん",tag:"bodyPart",positiveIds:["eye","mouth"],negativeIds:["tree","mountain","moon","stamp","cabbage","cucumber","train","cake","trumpet"],question:"からだの ぶぶんを、ぜんぶ えらんでね。",explanation:"この なかでは、めと くちが からだの ぶぶんだね。",alternative:"『みどりの もの』など、べつの わけかたも はなしてみよう。"},
  {id:"vegetables",title:"やさい",tag:"vegetable",positiveIds:["cabbage","cucumber"],negativeIds:["stamp","train","cake","trumpet","sun","moon","mountain","eye","mouth"],question:"やさいを、ぜんぶ えらんでね。",explanation:"きゃべつと きゅうりは、やさいの なかまだね。",alternative:"かたちで わけると、どう かわるかな。"},
  // The cow card shows only its head. Keep it outside both pools for this
  // visual observation task; the full horse illustration shows all four legs.
  {id:"four-leg-animals",title:"あしが よんほんの どうぶつ",tag:"fourLegAnimal",positiveIds:["horse"],negativeIds:["bird","fish","tree","mountain","stamp","cabbage","cucumber","train","cake","trumpet"],question:"あしが よんほん ある どうぶつを、ぜんぶ えらんでね。",explanation:"この なかでは、うまの あしが よんほん みえるね。",alternative:"どうぶつ ぜんぶを なかまに するなら、とりや さかなも はいるね。"},
  {id:"animals",title:"どうぶつ",tag:"animal",positiveIds:["fish","bird","horse","cow"],negativeIds:["sun","moon","mountain","river","fire","tree","water","field","rain","stamp","train","cake","trumpet"],question:"どうぶつを、ぜんぶ えらんでね。",explanation:"さかな・とり・うま・うしは、どれも どうぶつだね。えに ある ものを えらぼう。",alternative:"あしの かずや くらす ばしょで、さらに わけられるかな。"},
  {id:"vehicles",title:"のりもの",tag:"vehicle",positiveIds:["train"],negativeIds:["stamp","cabbage","cucumber","cake","trumpet","sun","moon","mountain","tree","eye","mouth"],question:"のりものを、ぜんぶ えらんでね。",explanation:"この なかでは、でんしゃが のりものだね。",alternative:"ひとが つくった ものを なかまに すると、えらぶ ものが かわるね。"}
 ];
 const modes=[
  {id:"listen",title:"きいて うごかす",description:"きいた じゅんばんに、えを おこう。",goal:"ことばと ばしょ・じゅんばんを つなげる",previewIds:["bird","horse"],primaryId:"research:L05",secondaryIds:["research:L01","research:M03"],nextMode:"sounds"},
  {id:"sounds",title:"おとの かず",description:"ことばを ゆっくり いって、てを たたこう。",goal:"ことばを おとの まとまりに わける",previewIds:["cabbage","stamp"],primaryId:"research:L02",secondaryIds:["research:L01"],nextMode:"describe"},
  {id:"describe",title:"とくちょうを つたえる",description:"なまえを いわずに、どんな ものか はなそう。",goal:"みつけた とくちょうを ことばに する",previewIds:["horse","bird"],primaryId:"research:L08",secondaryIds:["research:L04"],nextMode:"group"},
  {id:"group",title:"なかまを みつける",description:"おなじ とくちょうの えを えらぼう。",goal:"きめた めじるしで なかまを あつめる",previewIds:["eye","mouth"],primaryId:"research:R01",secondaryIds:["research:L04","research:R02"],nextMode:"story"},
  {id:"story",title:"おはなしを つくる",description:"えを ならべて、じぶんの おはなしを つくろう。",goal:"じゅんばんや りゆうを じゆうに はなす",previewIds:["rain","tree","bird"],primaryId:"research:L07",secondaryIds:["research:L04"],nextMode:"listen"}
 ];
 const sources=[
  {id:"master",title:"まなびたねマスター指示書 v2.8.1 / B48 v2.0 / R07 v1.0",url:"https://docs.google.com/document/d/1qpyrQtGH5PhQ21pgJiOrgvJLbzM48JJi-ANyzyx93uk/edit?tab=t.0",checkedAt:"2026-12-12",scope:"設計方針・既存漢字機能との役割分担"},
  {id:"mora",title:"東京外国語大学 言語モジュール 日本語の拍（モーラ）",url:"https://www.coelang.tufs.ac.jp/mt/ja/pmod/practical/01-10-01.php",checkedAt:"2026-12-12",scope:"語を拍で数える学習上の単位"},
  {id:"contracted",title:"東京外国語大学 言語モジュール 拗音",url:"https://www.coelang.tufs.ac.jp/mt/ja/pmod/practical/01-11-01.php",checkedAt:"2026-12-12",scope:"小さいゃ・ゅ・ょを前の仮名と合わせて1拍"},
  {id:"geminate",title:"東京外国語大学 言語モジュール 促音",url:"https://www.coelang.tufs.ac.jp/mt/ja/pmod/practical/02-01-01.php",checkedAt:"2026-12-12",scope:"促音を1拍として数える"},
  {id:"long-vowel",title:"東京外国語大学 言語モジュール 長音",url:"https://www.coelang.tufs.ac.jp/mt/ja/pmod/practical/02-02-01.php",checkedAt:"2026-12-12",scope:"伸ばす部分も1拍。仮名表記と音声を同一視しない"},
  {id:"nasal",title:"東京外国語大学 言語モジュール 撥音",url:"https://www.coelang.tufs.ac.jp/mt/ja/pmod/practical/02-03-01.php",checkedAt:"2026-12-12",scope:"んを1拍として数える"}
 ];
 const abilityMapVersion={version:"0.2",status:"design_proposal_not_normed",sourceFiles:["ability_map.csv (version 2)","ability_map.json (version 2)","research_master_v0.2.md (version 1)"],checkedAt:"2026-12-12",note:"内部研究の設計仮説。到達年齢・能力診断・効果実証を示さない。親能力と子能力を二重集計しない。"};
 const freeze=value=>{if(value&&typeof value==="object"){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
 return freeze({schemaVersion:1,appId:"kotoba-play",items,rules,modes,sources,abilityMapVersion});
});
