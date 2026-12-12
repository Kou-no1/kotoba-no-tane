"use strict";
(function(root,factory){const v=factory();if(typeof module==="object"&&module.exports)module.exports=v;else root.KotobaLearningData=v;})(typeof globalThis!=="undefined"?globalThis:this,function(){const data={
  "schemaVersion": 1,
  "domains": [
    {
      "id": "listen",
      "label": "きく",
      "mark": "聞",
      "description": "音や 言葉を 聞いて、意味を たしかめる。",
      "items": [
        "listen",
        "beats",
        "chain",
        "story",
        "guide"
      ]
    },
    {
      "id": "speak",
      "label": "はなす",
      "mark": "話",
      "description": "絵や できごとを、じぶんの 言葉で つたえる。",
      "items": [
        "describe",
        "compose",
        "story",
        "guide"
      ]
    },
    {
      "id": "vocabulary",
      "label": "ことば",
      "mark": "語",
      "description": "なかまや 意味の つながりを ひろげる。",
      "items": [
        "group",
        "sort",
        "map",
        "relations",
        "homophones",
        "chain",
        "vocabwork",
        "homophonework"
      ]
    },
    {
      "id": "kanji",
      "label": "かん字",
      "mark": "漢",
      "description": "漢字の 形・読み・意味・書き方を 学ぶ。",
      "items": [
        "study",
        "library",
        "contrast",
        "homophones",
        "practice",
        "test"
      ]
    },
    {
      "id": "read",
      "label": "よむ",
      "mark": "読",
      "description": "文を 読んで、答えや 大切なことを 見つける。",
      "items": [
        "story",
        "reading",
        "explain",
        "storywork",
        "readingwork"
      ]
    },
    {
      "id": "write",
      "label": "かく",
      "mark": "書",
      "description": "漢字を 練習し、じぶんの 考えを 文に する。",
      "items": [
        "explain",
        "library",
        "practice",
        "readingwork",
        "storywork",
        "test"
      ]
    }
  ],
  "activities": [
    {
      "id": "listen",
      "title": "きいて おこう",
      "desc": "聞いた ことばに 合う 絵を、ばしょへ おく。",
      "href": "./kotoba-play.html?mode=listen",
      "styles": [
        "picture"
      ],
      "sample": "きく",
      "image": "./data/origins/collection-06/scenes/bird.webp"
    },
    {
      "id": "beats",
      "title": "おとを たたこう",
      "desc": "ことばの 音を 一つずつ たしかめる。",
      "href": "./kotoba-play.html?mode=sounds",
      "styles": [
        "picture"
      ],
      "sample": "とん・とん",
      "image": "./data/origins/scenes/moon.webp"
    },
    {
      "id": "chain",
      "title": "しりとり・はじめの 音",
      "desc": "ことばの おとを つなげて あそぶ。",
      "href": "./kotoba-sound-chain.html",
      "styles": [
        "picture",
        "text"
      ],
      "sample": "しりとり",
      "image": null
    },
    {
      "id": "story",
      "title": "みじかい おはなし",
      "desc": "3文の 物語を 聞いたり 読んだり して、こたえる。",
      "href": "./kotoba-story.html",
      "styles": [
        "picture",
        "text"
      ],
      "sample": "8話",
      "image": "./data/language/story-scenes/park-e0.webp"
    },
    {
      "id": "describe",
      "title": "ことばで つたえよう",
      "desc": "なまえを いわず、形や 特ちょうを つたえる。",
      "href": "./kotoba-play.html?mode=describe",
      "styles": [
        "picture"
      ],
      "sample": "どんな？",
      "image": "./data/origins/collection-06/scenes/horse.webp"
    },
    {
      "id": "compose",
      "title": "おはなしを つくろう",
      "desc": "絵を ならべて、じぶんの おはなしを つくる。",
      "href": "./kotoba-play.html?mode=story",
      "styles": [
        "picture"
      ],
      "sample": "それから？",
      "image": "./data/origins/collection-02/scenes/person.webp"
    },
    {
      "id": "guide",
      "title": "親子の 絵カード",
      "desc": "紙の 絵カードで、聞く・話す 活動を する。",
      "href": "./kotoba-play-guide.html",
      "styles": [
        "picture",
        "paper"
      ],
      "sample": "4ページ",
      "image": "./data/origins/collection-06/scenes/fish.webp"
    },
    {
      "id": "group",
      "title": "なかまを みつけよう",
      "desc": "同じ なかまの 絵を、きまりに 合わせて えらぶ。",
      "href": "./kotoba-play.html?mode=group",
      "styles": [
        "picture"
      ],
      "sample": "なかま",
      "image": "./data/origins/collection-06/scenes/cow.webp"
    },
    {
      "id": "sort",
      "title": "なかまを わけかえる",
      "desc": "分ける きまりを 変えて、ことばを くらべる。",
      "href": "./kotoba-sort.html",
      "styles": [
        "picture"
      ],
      "sample": "わける",
      "image": null
    },
    {
      "id": "map",
      "title": "ことばの つながり",
      "desc": "8テーマから 絵を えらび、意味の つながりを みる。",
      "href": "./kotoba-map.html",
      "styles": [
        "picture",
        "text"
      ],
      "sample": "22語",
      "image": "./data/origins/collection-06/scenes/fish.webp"
    },
    {
      "id": "relations",
      "title": "にた 意味・はんたいの 意味",
      "desc": "例文を 読んで、言葉の 意味や 使い方を くらべる。",
      "href": "./kotoba-relations.html",
      "styles": [
        "text"
      ],
      "sample": "大・小",
      "image": null
    },
    {
      "id": "homophones",
      "title": "おなじ 読み・ちがう 意味",
      "desc": "文から 意味を 考えて、合う 漢字を えらぶ。",
      "href": "./kotoba-homophones.html",
      "styles": [
        "text"
      ],
      "sample": "橋・箸",
      "image": null
    },
    {
      "id": "study",
      "title": "漢字ミニ図鑑",
      "desc": "漢字の 形・筆順・熟語を しらべる。",
      "href": "./kanji-study.html",
      "styles": [
        "text"
      ],
      "sample": "木",
      "image": null
    },
    {
      "id": "library",
      "title": "漢字まるごと図鑑",
      "desc": "音訓・部首・成り立ち・書く練習を えらぶ。",
      "href": "./kanji-library.html",
      "styles": [
        "text",
        "paper"
      ],
      "sample": "1,026字",
      "image": null
    },
    {
      "id": "contrast",
      "title": "漢字の 意味の 使い分け",
      "desc": "学年コースで 同じ 読みの 言葉を くらべる。",
      "href": "./kanji-contrast.html#familyCourse",
      "styles": [
        "text",
        "paper"
      ],
      "sample": "日・火",
      "image": null
    },
    {
      "id": "test",
      "title": "漢字テスト",
      "desc": "範囲を えらび、漢字の テストを 作る。",
      "href": "./test.html",
      "styles": [
        "paper"
      ],
      "sample": "テスト",
      "image": null
    },
    {
      "id": "practice",
      "title": "漢字の 練習プリント",
      "desc": "なぞり書き・熟語など、紙の 練習用紙を 作る。",
      "href": "./index.html",
      "styles": [
        "paper"
      ],
      "sample": "なぞる",
      "image": null
    },
    {
      "id": "reading",
      "title": "文から こたえを みつけよう",
      "desc": "6文の 物語で、答えと 根拠の 文を えらぶ。",
      "href": "./kotoba-reading.html",
      "styles": [
        "text"
      ],
      "sample": "6話",
      "image": "./data/language/story-scenes/moon-e0.webp"
    },
    {
      "id": "explain",
      "title": "せつめい文・短い 作文",
      "desc": "大切なことを まとめ、じぶんの 言葉で 書く。",
      "href": "./kotoba-explain.html",
      "styles": [
        "text"
      ],
      "sample": "6題",
      "image": null
    },
    {
      "id": "storywork",
      "title": "おはなしの プリント",
      "desc": "基礎物語8話の 問題と 解答を 印刷する。",
      "href": "./kotoba-story-work.html",
      "styles": [
        "paper"
      ],
      "sample": "A4・8話",
      "image": null
    },
    {
      "id": "readingwork",
      "title": "読解・作文プリント",
      "desc": "発展物語・説明文12題の 本文・根拠・作文を 印刷する。",
      "href": "./kotoba-reading-work.html",
      "styles": [
        "paper"
      ],
      "sample": "A4・12題",
      "image": null
    },
    {
      "id": "vocabwork",
      "title": "ことばの プリント",
      "desc": "絵と 意味の つながり・反対の 意味・言いかえを 紙で たしかめる。",
      "href": "./kotoba-vocabulary-work.html",
      "styles": [
        "paper"
      ],
      "sample": "A4・13題",
      "image": null
    },
    {
      "id": "homophonework",
      "title": "同じ 読み・違う 意味の プリント",
      "desc": "文の 意味と 漢字の 表し方を 紙で たしかめる。",
      "href": "./kotoba-homophone-work.html",
      "styles": [
        "paper"
      ],
      "sample": "A4・64種類",
      "image": null
    }
  ]
};
const freeze=x=>{if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};return freeze(data);});
