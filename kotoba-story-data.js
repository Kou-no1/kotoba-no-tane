"use strict";
(function(root,factory){const value=factory();if(typeof module==="object"&&module.exports)module.exports=value;else root.KotobaStoryData=value;})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const stories=[
  {
    "id": "park",
    "title": "こうえんで",
    "items": [
      "bird",
      "tree"
    ],
    "sentences": [
      "あおいは、こうえんで とりを みつけました。",
      "とりを おどろかせないように、すこし はなれて みました。",
      "それから いえに かえって、おかあさんに はなしました。"
    ],
    "questions": [
      {
        "kind": "who",
        "prompt": "とりを みつけたのは だれ？",
        "options": [
          {
            "id": "c0",
            "text": "けん"
          },
          {
            "id": "c1",
            "text": "あおい"
          },
          {
            "id": "c2",
            "text": "みお"
          }
        ],
        "correct": "c1",
        "evidence": 0
      },
      {
        "kind": "where",
        "prompt": "あおいは どこで とりを みつけた？",
        "options": [
          {
            "id": "c0",
            "text": "えき"
          },
          {
            "id": "c1",
            "text": "こうえん"
          },
          {
            "id": "c2",
            "text": "おみせ"
          }
        ],
        "correct": "c1",
        "evidence": 0
      },
      {
        "kind": "why",
        "prompt": "どうして すこし はなれて みたの？",
        "options": [
          {
            "id": "c0",
            "text": "とりを おどろかせないため"
          },
          {
            "id": "c1",
            "text": "はやく いえに かえるため"
          },
          {
            "id": "c2",
            "text": "てがみを かくため"
          }
        ],
        "correct": "c0",
        "evidence": 1
      }
    ],
    "events": [
      {
        "id": "e0",
        "text": "とりを みつけた",
        "evidence": 0
      },
      {
        "id": "e1",
        "text": "すこし はなれて みた",
        "evidence": 1
      },
      {
        "id": "e2",
        "text": "いえで おかあさんに はなした",
        "evidence": 2
      }
    ],
    "reflection": "とりを みつけたら、どんな ふうに みてみたい？"
  },
  {
    "id": "rainy",
    "title": "まどの そと",
    "items": [
      "rain",
      "sun"
    ],
    "sentences": [
      "はるは、いえの まどから あめを みました。",
      "あめで そとに でられないので、へやで えを かきました。",
      "あめが やんでから、もういちど まどの そとを みました。"
    ],
    "questions": [
      {
        "kind": "what",
        "prompt": "はじめに まどから みえたのは？",
        "options": [
          {
            "id": "c0",
            "text": "たいよう",
            "imageId": "sun"
          },
          {
            "id": "c1",
            "text": "あめ",
            "imageId": "rain"
          },
          {
            "id": "c2",
            "text": "つき",
            "imageId": "moon"
          }
        ],
        "correct": "c1",
        "evidence": 0
      },
      {
        "kind": "what",
        "prompt": "へやで なにを した？",
        "options": [
          {
            "id": "c0",
            "text": "えを かいた"
          },
          {
            "id": "c1",
            "text": "うたを うたった"
          },
          {
            "id": "c2",
            "text": "てがみを おくった"
          }
        ],
        "correct": "c0",
        "evidence": 1
      },
      {
        "kind": "why",
        "prompt": "どうして へやで えを かいたの？",
        "options": [
          {
            "id": "c0",
            "text": "でんしゃに のるため"
          },
          {
            "id": "c1",
            "text": "あめで そとに でられないから"
          },
          {
            "id": "c2",
            "text": "つきを みるため"
          }
        ],
        "correct": "c1",
        "evidence": 1
      }
    ],
    "events": [
      {
        "id": "e0",
        "text": "まどから あめを みた",
        "evidence": 0
      },
      {
        "id": "e1",
        "text": "へやで えを かいた",
        "evidence": 1
      },
      {
        "id": "e2",
        "text": "あめが やんでから まどの そとを みた",
        "evidence": 2
      }
    ],
    "reflection": "あめの ひ、いえで どんな あそびが できるかな？"
  },
  {
    "id": "letter",
    "title": "けんの おくりもの",
    "items": [
      "stamp",
      "person"
    ],
    "sentences": [
      "けんは、おばあちゃんに てがみを かきました。",
      "てがみを おくるために、ふうとうに きってを はりました。",
      "それから おとなと いっしょに ポストへ いきました。"
    ],
    "questions": [
      {
        "kind": "who",
        "prompt": "だれに てがみを かいた？",
        "options": [
          {
            "id": "c0",
            "text": "おばあちゃん"
          },
          {
            "id": "c1",
            "text": "おとうさん"
          },
          {
            "id": "c2",
            "text": "せんせい"
          }
        ],
        "correct": "c0",
        "evidence": 0
      },
      {
        "kind": "what",
        "prompt": "ふうとうに なにを はった？",
        "options": [
          {
            "id": "c0",
            "text": "きって",
            "imageId": "stamp"
          },
          {
            "id": "c1",
            "text": "キャベツ",
            "imageId": "cabbage"
          },
          {
            "id": "c2",
            "text": "らっぱ",
            "imageId": "trumpet"
          }
        ],
        "correct": "c0",
        "evidence": 1
      },
      {
        "kind": "why",
        "prompt": "どうして きってを はったの？",
        "options": [
          {
            "id": "c0",
            "text": "てがみを おくるため"
          },
          {
            "id": "c1",
            "text": "ふうとうを たべるため"
          },
          {
            "id": "c2",
            "text": "えを かざるため"
          }
        ],
        "correct": "c0",
        "evidence": 1
      }
    ],
    "events": [
      {
        "id": "e0",
        "text": "てがみを かいた",
        "evidence": 0
      },
      {
        "id": "e1",
        "text": "ふうとうに きってを はった",
        "evidence": 1
      },
      {
        "id": "e2",
        "text": "ポストへ いった",
        "evidence": 2
      }
    ],
    "reflection": "だれに、どんな てがみを かいてみたい？"
  },
  {
    "id": "salad",
    "title": "おみせと おうち",
    "items": [
      "cucumber",
      "cabbage"
    ],
    "sentences": [
      "みおは、おみせで きゅうりを みつけました。",
      "サラダを つくるために、きゅうりと キャベツを かいました。",
      "いえで おとなと いっしょに サラダを つくりました。"
    ],
    "questions": [
      {
        "kind": "where",
        "prompt": "はじめに きゅうりを みつけた ばしょは？",
        "options": [
          {
            "id": "c0",
            "text": "こうえん"
          },
          {
            "id": "c1",
            "text": "おみせ"
          },
          {
            "id": "c2",
            "text": "えき"
          }
        ],
        "correct": "c1",
        "evidence": 0
      },
      {
        "kind": "what",
        "prompt": "きゅうりと いっしょに かったのは？",
        "options": [
          {
            "id": "c0",
            "text": "ケーキ",
            "imageId": "cake"
          },
          {
            "id": "c1",
            "text": "きって",
            "imageId": "stamp"
          },
          {
            "id": "c2",
            "text": "キャベツ",
            "imageId": "cabbage"
          }
        ],
        "correct": "c2",
        "evidence": 1
      },
      {
        "kind": "why",
        "prompt": "どうして やさいを かったの？",
        "options": [
          {
            "id": "c0",
            "text": "サラダを つくるため"
          },
          {
            "id": "c1",
            "text": "でんしゃに のるため"
          },
          {
            "id": "c2",
            "text": "おとを だすため"
          }
        ],
        "correct": "c0",
        "evidence": 1
      }
    ],
    "events": [
      {
        "id": "e0",
        "text": "きゅうりを みつけた",
        "evidence": 0
      },
      {
        "id": "e1",
        "text": "きゅうりと キャベツを かった",
        "evidence": 1
      },
      {
        "id": "e2",
        "text": "いえで サラダを つくった",
        "evidence": 2
      }
    ],
    "reflection": "ほかに どんな やさいを サラダに いれたい？"
  },
  {
    "id": "train",
    "title": "おでかけ",
    "items": [
      "train",
      "mountain"
    ],
    "sentences": [
      "ゆうは、おとうさんと でんしゃに のりました。",
      "まどから やまが みえたので、ゆびを さして おとうさんに おしえました。",
      "えきに ついてから、ふたりで でんしゃを おりました。"
    ],
    "questions": [
      {
        "kind": "who",
        "prompt": "だれと でんしゃに のった？",
        "options": [
          {
            "id": "c0",
            "text": "おかあさん"
          },
          {
            "id": "c1",
            "text": "おばあちゃん"
          },
          {
            "id": "c2",
            "text": "おとうさん"
          }
        ],
        "correct": "c2",
        "evidence": 0
      },
      {
        "kind": "what",
        "prompt": "まどから なにが みえた？",
        "options": [
          {
            "id": "c0",
            "text": "やま",
            "imageId": "mountain"
          },
          {
            "id": "c1",
            "text": "うし",
            "imageId": "cow"
          },
          {
            "id": "c2",
            "text": "ケーキ",
            "imageId": "cake"
          }
        ],
        "correct": "c0",
        "evidence": 1
      },
      {
        "kind": "why",
        "prompt": "どうして ゆびを さしたの？",
        "options": [
          {
            "id": "c0",
            "text": "きってを はるため"
          },
          {
            "id": "c1",
            "text": "やまが みえたと おしえるため"
          },
          {
            "id": "c2",
            "text": "てを たたくため"
          }
        ],
        "correct": "c1",
        "evidence": 1
      }
    ],
    "events": [
      {
        "id": "e0",
        "text": "でんしゃに のった",
        "evidence": 0
      },
      {
        "id": "e1",
        "text": "やまを みつけて おしえた",
        "evidence": 1
      },
      {
        "id": "e2",
        "text": "えきで でんしゃを おりた",
        "evidence": 2
      }
    ],
    "reflection": "でんしゃの まどから、なにが みえると うれしい？"
  },
  {
    "id": "moon",
    "title": "よるから あさへ",
    "items": [
      "moon",
      "sun"
    ],
    "sentences": [
      "りんは、よるに いえの まどから つきを みました。",
      "つきの かたちを おぼえておくために、ノートに えを かきました。",
      "あさに なって、ノートの えを おとうさんに みせました。"
    ],
    "questions": [
      {
        "kind": "when",
        "prompt": "つきを みたのは いつ？",
        "options": [
          {
            "id": "c0",
            "text": "あさ"
          },
          {
            "id": "c1",
            "text": "ひる"
          },
          {
            "id": "c2",
            "text": "よる"
          }
        ],
        "correct": "c2",
        "evidence": 0
      },
      {
        "kind": "what",
        "prompt": "ノートに なにの えを かいた？",
        "options": [
          {
            "id": "c0",
            "text": "つき",
            "imageId": "moon"
          },
          {
            "id": "c1",
            "text": "とり",
            "imageId": "bird"
          },
          {
            "id": "c2",
            "text": "うま",
            "imageId": "horse"
          }
        ],
        "correct": "c0",
        "evidence": 1
      },
      {
        "kind": "why",
        "prompt": "どうして ノートに えを かいたの？",
        "options": [
          {
            "id": "c0",
            "text": "つきの かたちを おぼえておくため"
          },
          {
            "id": "c1",
            "text": "きってを はるため"
          },
          {
            "id": "c2",
            "text": "やさいを かうため"
          }
        ],
        "correct": "c0",
        "evidence": 1
      }
    ],
    "events": [
      {
        "id": "e0",
        "text": "よるに つきを みた",
        "evidence": 0
      },
      {
        "id": "e1",
        "text": "ノートに つきの えを かいた",
        "evidence": 1
      },
      {
        "id": "e2",
        "text": "あさに おとうさんに えを みせた",
        "evidence": 2
      }
    ],
    "reflection": "そらで みつけた ものを、どんな ふうに のこしたい？"
  },
  {
    "id": "fish",
    "title": "みずの なか",
    "items": [
      "fish",
      "water"
    ],
    "sentences": [
      "そらは、おとなと すいぞくかんへ いきました。",
      "さかなが およぐ ようすを よく みるために、すいそうの まえで とまりました。",
      "いえに かえってから、みた さかなの えを かきました。"
    ],
    "questions": [
      {
        "kind": "where",
        "prompt": "そらは どこへ いった？",
        "options": [
          {
            "id": "c0",
            "text": "すいぞくかん"
          },
          {
            "id": "c1",
            "text": "ゆうびんきょく"
          },
          {
            "id": "c2",
            "text": "えき"
          }
        ],
        "correct": "c0",
        "evidence": 0
      },
      {
        "kind": "what",
        "prompt": "すいそうで なにを みた？",
        "options": [
          {
            "id": "c0",
            "text": "うま",
            "imageId": "horse"
          },
          {
            "id": "c1",
            "text": "さかな",
            "imageId": "fish"
          },
          {
            "id": "c2",
            "text": "たいよう",
            "imageId": "sun"
          }
        ],
        "correct": "c1",
        "evidence": 1
      },
      {
        "kind": "why",
        "prompt": "どうして すいそうの まえで とまったの？",
        "options": [
          {
            "id": "c0",
            "text": "さかなが およぐ ようすを みるため"
          },
          {
            "id": "c1",
            "text": "あめが やむのを まつため"
          },
          {
            "id": "c2",
            "text": "でんしゃに のるため"
          }
        ],
        "correct": "c0",
        "evidence": 1
      }
    ],
    "events": [
      {
        "id": "e0",
        "text": "すいぞくかんへ いった",
        "evidence": 0
      },
      {
        "id": "e1",
        "text": "すいそうの まえで さかなを みた",
        "evidence": 1
      },
      {
        "id": "e2",
        "text": "いえで さかなの えを かいた",
        "evidence": 2
      }
    ],
    "reflection": "さかなの どんな ところを みてみたい？"
  },
  {
    "id": "music",
    "title": "おとの はなし",
    "items": [
      "trumpet",
      "mouth"
    ],
    "sentences": [
      "なつは、おんがくの かいで らっぱの おとを ききました。",
      "おとが おおきいと おもったので、らっぱから すこし はなれた ところへ うつりました。",
      "かいが おわってから、おとなに きいた おとの はなしを しました。"
    ],
    "questions": [
      {
        "kind": "who",
        "prompt": "らっぱの おとを きいたのは だれ？",
        "options": [
          {
            "id": "c0",
            "text": "りん"
          },
          {
            "id": "c1",
            "text": "なつ"
          },
          {
            "id": "c2",
            "text": "けん"
          }
        ],
        "correct": "c1",
        "evidence": 0
      },
      {
        "kind": "what",
        "prompt": "なにの おとを きいた？",
        "options": [
          {
            "id": "c0",
            "text": "でんしゃ",
            "imageId": "train"
          },
          {
            "id": "c1",
            "text": "さかな",
            "imageId": "fish"
          },
          {
            "id": "c2",
            "text": "らっぱ",
            "imageId": "trumpet"
          }
        ],
        "correct": "c2",
        "evidence": 0
      },
      {
        "kind": "why",
        "prompt": "どうして すこし はなれた ところへ うつったの？",
        "options": [
          {
            "id": "c0",
            "text": "おとが おおきいと おもったから"
          },
          {
            "id": "c1",
            "text": "てがみを かきたいから"
          },
          {
            "id": "c2",
            "text": "サラダを つくりたいから"
          }
        ],
        "correct": "c0",
        "evidence": 1
      }
    ],
    "events": [
      {
        "id": "e0",
        "text": "らっぱの おとを きいた",
        "evidence": 0
      },
      {
        "id": "e1",
        "text": "すこし はなれた ところへ うつった",
        "evidence": 1
      },
      {
        "id": "e2",
        "text": "おとなに おとの はなしを した",
        "evidence": 2
      }
    ],
    "reflection": "どんな おとを きいたことが ある？ どんな おとだった？"
  }
];
 function freeze(x){if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
 return freeze({schemaVersion:1,stories});
});
