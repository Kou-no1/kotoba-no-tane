"use strict";
(function(root,factory){const v=factory();if(typeof module==="object"&&module.exports)module.exports=v;else root.KotobaBookData=v;})(typeof globalThis!=="undefined"?globalThis:this,function(){const data=[
  {
    "id": "reading",
    "number": "01",
    "title": "読んで伝える 国語ワーク",
    "lead": "短い物語から、根拠・要点・作文へ。",
    "description": "基礎物語8題、発展物語6題、説明文6題。文章の手がかりを見つけ、自分の言葉で伝えます。",
    "forms": 20,
    "pages": 44,
    "trialPages": 8,
    "example": [
      "読む",
      "根拠",
      "伝える"
    ],
    "learning": {
      "label": "読解の教材を開く",
      "href": "./kotoba-learning.html?area=read"
    },
    "works": [
      {
        "label": "基礎物語のプリントを試す",
        "href": "./kotoba-story-work.html?story=park"
      },
      {
        "label": "発展物語のプリントを試す",
        "href": "./kotoba-reading-work.html?kind=reading&text=rainy"
      }
    ],
    "note": "音楽会は場面絵ではなく文字カードで学ぶ教材です。"
  },
  {
    "id": "vocabulary",
    "number": "02",
    "title": "ことばを広げる 語彙ワーク",
    "lead": "絵・意味・使う場面をつなげる。",
    "description": "語彙マップ8題、反対の意味3題、近い意味2題。70問と自由記述で、言葉の関係を考えます。",
    "forms": 13,
    "pages": 30,
    "trialPages": 8,
    "example": [
      "魚",
      "水",
      "どうぶつ"
    ],
    "learning": {
      "label": "ことばの教材を開く",
      "href": "./kotoba-learning.html?area=vocabulary"
    },
    "works": [
      {
        "label": "水のつながりを印刷する",
        "href": "./kotoba-vocabulary-work.html?kind=map&text=water"
      },
      {
        "label": "反対の意味を印刷する",
        "href": "./kotoba-vocabulary-work.html?kind=opposite&text=opposite-1"
      }
    ],
    "note": "意味の近い言葉は、すべての場面で置き換えられるとは限りません。"
  },
  {
    "id": "homophones",
    "number": "03",
    "title": "同じ読み・違う意味 国語ワーク",
    "lead": "文の意味を考えて、漢字を選ぶ。",
    "description": "32組69語の例文A・B、計64種類・138例文。意味を考えてから漢字の表し方を選びます。",
    "forms": 64,
    "pages": 135,
    "trialPages": 8,
    "example": [
      "橋",
      "箸",
      "端"
    ],
    "learning": {
      "label": "同音異義語を学ぶ",
      "href": "./kotoba-homophones.html"
    },
    "works": [
      {
        "label": "「はし」の例文Aを印刷する",
        "href": "./kotoba-homophone-work.html?kind=daily&text=bridge-chopsticks-edge&variant=0"
      },
      {
        "label": "「はし」の例文Bを印刷する",
        "href": "./kotoba-homophone-work.html?kind=daily&text=bridge-chopsticks-edge&variant=1"
      }
    ],
    "note": "配当外の漢字も読みを添えて紹介し、意味の理解を優先します。"
  }
];const freeze=x=>{if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};return freeze(data);});
