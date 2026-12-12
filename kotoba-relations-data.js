"use strict";
(function(root,factory){const v=factory();if(typeof module==="object"&&module.exports)module.exports=v;else root.KotobaRelationsData=v;})(typeof globalThis!=="undefined"?globalThis:this,function(){const pairs=[
  {
    "id": "size",
    "kind": "opposite",
    "theme": "大きさ",
    "words": [
      {
        "word": "大きい",
        "reading": "おおきい",
        "meaning": "ものの 大きさが 大きい ほう。",
        "example": "この 箱は 大きい。"
      },
      {
        "word": "小さい",
        "reading": "ちいさい",
        "meaning": "ものの 大きさが 小さい ほう。",
        "example": "この 箱は 小さい。"
      }
    ],
    "note": "何を 比べるかを はっきりさせると、反対の 意味が わかるよ。",
    "questions": [
      {
        "prompt": "同じ 形の 箱を くらべる。10cmの 箱より、1mの 箱の ほうが（　）。",
        "answer": 0,
        "explain": "1mは100cm。10cmより 大きいね。"
      },
      {
        "prompt": "人が 入れる 箱より、手のひらに のる 箱の ほうが（　）。",
        "answer": 1,
        "explain": "大きさを くらべると、手のひらに のる 箱の ほうが 小さいね。"
      }
    ]
  },
  {
    "id": "length",
    "kind": "opposite",
    "theme": "長さ",
    "words": [
      {
        "word": "長い",
        "reading": "ながい",
        "meaning": "はしから はしまでの 長さが 大きい。",
        "example": "長い ひもを えらぶ。"
      },
      {
        "word": "短い",
        "reading": "みじかい",
        "meaning": "はしから はしまでの 長さが 小さい。",
        "example": "短い ひもを えらぶ。"
      }
    ],
    "note": "ひもの 長さなど、同じ ものさしで くらべよう。",
    "questions": [
      {
        "prompt": "10cmの ひもより、30cmの ひもの ほうが（　）。",
        "answer": 0,
        "explain": "長さが 大きい 30cmの ひもを 長い と いうね。"
      },
      {
        "prompt": "50cmの ひもより、20cmの ひもの ほうが（　）。",
        "answer": 1,
        "explain": "20cmの ほうが 長さが 小さいね。"
      }
    ]
  },
  {
    "id": "height",
    "kind": "opposite",
    "theme": "高さ",
    "words": [
      {
        "word": "高い",
        "reading": "たかい",
        "meaning": "ここでは、地面から 上までの 高さが 大きい。",
        "example": "高い たなに 本が ある。"
      },
      {
        "word": "低い",
        "reading": "ひくい",
        "meaning": "ここでは、地面から 上までの 高さが 小さい。",
        "example": "低い たなに 本が ある。"
      }
    ],
    "note": "高い・低いは 音や 値段などにも 使うけれど、今回は 高さを くらべるよ。",
    "questions": [
      {
        "prompt": "高さ50cmの たなより、高さ150cmの たなの ほうが（　）。",
        "answer": 0,
        "explain": "地面からの 高さが 大きいね。"
      },
      {
        "prompt": "高さ2mの 木より、高さ1mの 木の ほうが（　）。",
        "answer": 1,
        "explain": "地面からの 高さが 小さいね。"
      }
    ]
  },
  {
    "id": "weight",
    "kind": "opposite",
    "theme": "重さ",
    "words": [
      {
        "word": "重い",
        "reading": "おもい",
        "meaning": "ここでは、重さが 大きい。",
        "example": "重い にもつを おく。"
      },
      {
        "word": "軽い",
        "reading": "かるい",
        "meaning": "ここでは、重さが 小さい。",
        "example": "軽い にもつを もつ。"
      }
    ],
    "note": "大きさと 重さは 同じでは ないよ。今回は 重さを くらべるよ。",
    "questions": [
      {
        "prompt": "1kgの にもつより、3kgの にもつの ほうが（　）。",
        "answer": 0,
        "explain": "3kgの ほうが 重さが 大きいね。"
      },
      {
        "prompt": "5kgの にもつより、2kgの にもつの ほうが（　）。",
        "answer": 1,
        "explain": "2kgの ほうが 重さが 小さいね。"
      }
    ]
  },
  {
    "id": "width",
    "kind": "opposite",
    "theme": "広さ",
    "words": [
      {
        "word": "広い",
        "reading": "ひろい",
        "meaning": "場所の 広さが 大きい。",
        "example": "広い へやで あそぶ。"
      },
      {
        "word": "せまい",
        "reading": "せまい",
        "meaning": "場所の 広さが 小さい。",
        "example": "せまい へやに つくえを おく。"
      }
    ],
    "note": "場所の 広さを くらべる 言い方だよ。",
    "questions": [
      {
        "prompt": "二つの 部屋を くらべる。ゆかが 10平方メートルの 部屋より、30平方メートルの 部屋の ほうが（　）。",
        "answer": 0,
        "explain": "ゆかの 広さが 大きい 部屋だね。"
      },
      {
        "prompt": "同じ 長さの 通り道。幅が 3mの 道より、幅が 1mの 道の ほうが（　）。",
        "answer": 1,
        "explain": "通る 場所の 幅が 小さいね。"
      }
    ]
  },
  {
    "id": "brightness",
    "kind": "opposite",
    "theme": "明るさ",
    "words": [
      {
        "word": "明るい",
        "reading": "あかるい",
        "meaning": "光が 十分に あって、ものが 見えやすい。",
        "example": "明るい 部屋で 本を 読む。"
      },
      {
        "word": "暗い",
        "reading": "くらい",
        "meaning": "光が 少なく、ものが 見えにくい。",
        "example": "暗い 部屋の 明かりを つける。"
      }
    ],
    "note": "気持ちにも 使う 言葉だけれど、ここでは 光の 明るさだよ。",
    "questions": [
      {
        "prompt": "夜の 同じ 部屋。明かりを つけた ときの ほうが（　）。",
        "answer": 0,
        "explain": "光が ふえて、見えやすく なるね。"
      },
      {
        "prompt": "夜の 同じ 部屋。明かりを 消した ときの ほうが（　）。",
        "answer": 1,
        "explain": "光が 少なくなるね。"
      }
    ]
  },
  {
    "id": "amount",
    "kind": "opposite",
    "theme": "数",
    "words": [
      {
        "word": "多い",
        "reading": "おおい",
        "meaning": "数や 量が 大きい。",
        "example": "カードの 数が 多い。"
      },
      {
        "word": "少ない",
        "reading": "すくない",
        "meaning": "数や 量が 小さい。",
        "example": "カードの 数が 少ない。"
      }
    ],
    "note": "今回は カードの 枚数を くらべるよ。",
    "questions": [
      {
        "prompt": "カード3まいより、カード8まいの ほうが（　）。",
        "answer": 0,
        "explain": "8まいの ほうが 数が 大きいね。"
      },
      {
        "prompt": "カード10まいより、カード2まいの ほうが（　）。",
        "answer": 1,
        "explain": "2まいの ほうが 数が 小さいね。"
      }
    ]
  },
  {
    "id": "distance",
    "kind": "opposite",
    "theme": "きょり",
    "words": [
      {
        "word": "近い",
        "reading": "ちかい",
        "meaning": "二つの 場所の 間が 短い。",
        "example": "近い ばしょへ 行く。"
      },
      {
        "word": "遠い",
        "reading": "とおい",
        "meaning": "二つの 場所の 間が 長い。",
        "example": "遠い ばしょへ 行く。"
      }
    ],
    "note": "どこからの きょりかを 決めて くらべよう。",
    "questions": [
      {
        "prompt": "家から100mの 公園と、家から500mの 公園。100mの 公園の ほうが（　）。",
        "answer": 0,
        "explain": "同じ 家からの きょりが 短いね。"
      },
      {
        "prompt": "家から200mの 店と、家から800mの 店。800mの 店の ほうが（　）。",
        "answer": 1,
        "explain": "同じ 家からの きょりが 長いね。"
      }
    ]
  },
  {
    "id": "open",
    "kind": "opposite",
    "theme": "開ける 動き",
    "words": [
      {
        "word": "開ける",
        "reading": "あける",
        "meaning": "とじている ものを ひらく。",
        "example": "ふたを 開ける。"
      },
      {
        "word": "閉める",
        "reading": "しめる",
        "meaning": "ひらいている ものを とじる。",
        "example": "ふたを 閉める。"
      }
    ],
    "note": "同じ ふたの 動きを 反対に すると 意味も 反対に なるね。",
    "questions": [
      {
        "prompt": "箱の 中の ものを 取り出すために、とじている 箱の ふたを（　）。",
        "answer": 0,
        "explain": "ふたを ひらく 動きだね。"
      },
      {
        "prompt": "ひらいた 箱の 中に ほこりが 入らないよう、ふたを（　）。",
        "answer": 1,
        "explain": "ふたを とじる 動きだね。"
      }
    ]
  },
  {
    "id": "enter",
    "kind": "opposite",
    "theme": "中と 外",
    "words": [
      {
        "word": "入る",
        "reading": "はいる",
        "meaning": "外から 中へ うつる。",
        "example": "部屋に 入る。"
      },
      {
        "word": "出る",
        "reading": "でる",
        "meaning": "中から 外へ うつる。",
        "example": "部屋から 出る。"
      }
    ],
    "note": "入る 場所と 出る 場所を たしかめよう。",
    "questions": [
      {
        "prompt": "ろうかから 教室の 中へ（　）。",
        "answer": 0,
        "explain": "外から 中へ うつるね。"
      },
      {
        "prompt": "教室の 中から ろうかへ（　）。",
        "answer": 1,
        "explain": "中から 外へ うつるね。"
      }
    ]
  },
  {
    "id": "begin",
    "kind": "opposite",
    "theme": "はじめと おわり",
    "words": [
      {
        "word": "始まる",
        "reading": "はじまる",
        "meaning": "ものごとが はじめの 時に なる。",
        "example": "会が 始まる。"
      },
      {
        "word": "終わる",
        "reading": "おわる",
        "meaning": "ものごとが おしまいに なる。",
        "example": "会が 終わる。"
      }
    ],
    "note": "同じ 会の はじめと おわりを くらべよう。",
    "questions": [
      {
        "prompt": "これから 最初の 曲を えんそうする。音楽会が（　）。",
        "answer": 0,
        "explain": "これから 会が 行われる 時だね。"
      },
      {
        "prompt": "さいごの 曲も すんで、音楽会が（　）。",
        "answer": 1,
        "explain": "会が おしまいに なる 時だね。"
      }
    ]
  },
  {
    "id": "up",
    "kind": "opposite",
    "theme": "上と 下",
    "words": [
      {
        "word": "上がる",
        "reading": "あがる",
        "meaning": "下から 上へ うつる。",
        "example": "エレベーターで 上がる。"
      },
      {
        "word": "下がる",
        "reading": "さがる",
        "meaning": "上から 下へ うつる。",
        "example": "温度が 下がる。"
      }
    ],
    "note": "今回は 上と 下の 向きを くらべるよ。",
    "questions": [
      {
        "prompt": "エレベーターが 1階から 3階へ（　）。",
        "answer": 0,
        "explain": "下の 階から 上の 階へ うつるね。"
      },
      {
        "prompt": "温度計の 数字が 30度から 20度へ（　）。",
        "answer": 1,
        "explain": "温度の 数字が 小さくなることを 下がる と いうね。"
      }
    ]
  },
  {
    "id": "look",
    "kind": "near",
    "theme": "見る ようす",
    "words": [
      {
        "word": "見る",
        "reading": "みる",
        "meaning": "目で ものの ようすを たしかめる。",
        "example": "時計を 見る。"
      },
      {
        "word": "ながめる",
        "reading": "ながめる",
        "meaning": "景色などを、しばらく ゆったりと 見る ことが ある。",
        "example": "まどから 景色を ながめる。"
      }
    ],
    "note": "「見る」は 広い 言い方。「ながめる」は 見ている ようすを より くわしく 表せるよ。文によって 両方 使えるね。",
    "questions": [
      {
        "prompt": "景色を ゆったりと 見ている ようすを より くわしく 表すのは？",
        "answer": 1,
        "explain": "「ながめる」は、見続ける ようすなどを 表せるね。"
      },
      {
        "prompt": "時計の 時こくを ちらっと たしかめる 場面にも 使える、広い 意味の 言葉は？",
        "answer": 0,
        "explain": "「見る」は、短い 時間だけ たしかめる 場面にも 使うね。"
      }
    ]
  },
  {
    "id": "say",
    "kind": "near",
    "theme": "声の 出し方",
    "words": [
      {
        "word": "言う",
        "reading": "いう",
        "meaning": "ことばを 口に 出す。",
        "example": "名前を 言う。"
      },
      {
        "word": "つぶやく",
        "reading": "つぶやく",
        "meaning": "小さな 声で ことばを 口に 出す。",
        "example": "小さな 声で つぶやく。"
      }
    ],
    "note": "「つぶやく」は 声の 出し方を より くわしく 表すね。",
    "questions": [
      {
        "prompt": "小さな 声で ひとりごとの ように 言うことを 表すのは？",
        "answer": 1,
        "explain": "「つぶやく」は 小さな 声で 言う ようすだね。"
      },
      {
        "prompt": "小さな 声でも 大きな 声でも、ことばを 口に 出すことを 表せる 広い 言葉は？",
        "answer": 0,
        "explain": "「言う」は 声の 大きさを 決めないね。"
      }
    ]
  },
  {
    "id": "smile",
    "kind": "near",
    "theme": "笑う ようす",
    "words": [
      {
        "word": "笑う",
        "reading": "わらう",
        "meaning": "おかしい、うれしい などの 気もちを 顔や 声に 表す。",
        "example": "おもしろくて 笑う。"
      },
      {
        "word": "ほほえむ",
        "reading": "ほほえむ",
        "meaning": "にっこりと やわらかい 笑顔に なる。",
        "example": "やさしく ほほえむ。"
      }
    ],
    "note": "「ほほえむ」は、笑い方の 一つを 表しているよ。",
    "questions": [
      {
        "prompt": "声を 出さず、にっこりした 顔に なることを より くわしく 表すのは？",
        "answer": 1,
        "explain": "「ほほえむ」は、やわらかく にっこりする ようすだね。"
      },
      {
        "prompt": "大きな 声で わははと する 場面にも 使える 広い 言葉は？",
        "answer": 0,
        "explain": "「笑う」は、いろいろな 笑い方に 使えるね。"
      }
    ]
  },
  {
    "id": "make",
    "kind": "near",
    "theme": "作る 方法",
    "words": [
      {
        "word": "作る",
        "reading": "つくる",
        "meaning": "材料などから ものを できあがらせる。",
        "example": "紙で かざりを 作る。"
      },
      {
        "word": "組み立てる",
        "reading": "くみたてる",
        "meaning": "いくつかの ぶひんを 組み合わせて 作る。",
        "example": "ブロックを 組み立てる。"
      }
    ],
    "note": "作り方を はっきりさせたい ときは、「組み立てる」の ような 言葉が 使えるよ。",
    "questions": [
      {
        "prompt": "いくつかの ぶひんを 組み合わせて 作ることを 表すのは？",
        "answer": 1,
        "explain": "「組み立てる」は、ぶひんを 合わせる 方法を 表すね。"
      },
      {
        "prompt": "ねん土を 丸める など、組み合わせる 以外の 方法にも 使える 広い 言葉は？",
        "answer": 0,
        "explain": "「作る」は、いろいろな 方法で ものを できあがらせる 言葉だね。"
      }
    ]
  },
  {
    "id": "help",
    "kind": "near",
    "theme": "人を 助ける",
    "words": [
      {
        "word": "助ける",
        "reading": "たすける",
        "meaning": "こまっている 人などに 力を かす。",
        "example": "こまっている 人を 助ける。"
      },
      {
        "word": "手伝う",
        "reading": "てつだう",
        "meaning": "人の しごとや 作業を いっしょに したり、一部を 受け持ったり する。",
        "example": "かたづけを 手伝う。"
      }
    ],
    "note": "助けることの 中には 作業を 手伝うことも あるね。",
    "questions": [
      {
        "prompt": "人の かたづけや じゅんびの 一部を 受け持つことを より くわしく 表すのは？",
        "answer": 1,
        "explain": "「手伝う」は、相手の 作業に 力を かすことだね。"
      },
      {
        "prompt": "こまっている 人を ささえることなども ふくむ、広い 意味の 言葉は？",
        "answer": 0,
        "explain": "「助ける」は、作業 以外で 人を ささえる 場面にも 使えるよ。"
      }
    ]
  },
  {
    "id": "start",
    "kind": "near",
    "theme": "始める 場面",
    "words": [
      {
        "word": "始める",
        "reading": "はじめる",
        "meaning": "ものごとを はじめの 状態に する。",
        "example": "会を 始める。"
      },
      {
        "word": "取りかかる",
        "reading": "とりかかる",
        "meaning": "するべき しごとや 作業を 始める。",
        "example": "じゅんびに 取りかかる。"
      }
    ],
    "note": "「取りかかる」は、作業などに 手を つける 場面に 合うよ。",
    "questions": [
      {
        "prompt": "しなければ ならない 作業に 手を つけることを 表す 言葉は？",
        "answer": 1,
        "explain": "「取りかかる」は、作業に 入る ことを 表すね。"
      },
      {
        "prompt": "会を 開く、話を 開始する などにも 使える 広い 意味の 言葉は？",
        "answer": 0,
        "explain": "「始める」は、作業 以外にも 使えるよ。"
      }
    ]
  },
  {
    "id": "walk",
    "kind": "near",
    "theme": "歩く 目的",
    "words": [
      {
        "word": "歩く",
        "reading": "あるく",
        "meaning": "足で いどうする。",
        "example": "学校まで 歩く。"
      },
      {
        "word": "散歩する",
        "reading": "さんぽする",
        "meaning": "気分を かえたり 楽しんだり するために 歩く。",
        "example": "公園を 散歩する。"
      }
    ],
    "note": "「散歩する」は 歩くことの 目的も 表せるよ。",
    "questions": [
      {
        "prompt": "気分を かえるため、ゆったり 歩くことを より くわしく 表すのは？",
        "answer": 1,
        "explain": "「散歩する」は 楽しんで 歩く ことなどを 表すよ。"
      },
      {
        "prompt": "学校に 向かうとき など、いろいろな 目的で 足で いどうすることを 表せるのは？",
        "answer": 0,
        "explain": "「歩く」は、目的が いろいろでも 使えるね。"
      }
    ]
  },
  {
    "id": "rest",
    "kind": "near",
    "theme": "休む 場面",
    "words": [
      {
        "word": "休む",
        "reading": "やすむ",
        "meaning": "体や 活動を 休めたり、活動に 出なかったり する。",
        "example": "体を 休めるために 休む。"
      },
      {
        "word": "休けいする",
        "reading": "きゅうけいする",
        "meaning": "作業や 活動の とちゅうで、しばらく 休む。",
        "example": "作業の とちゅうで 休けいする。"
      }
    ],
    "note": "「休けいする」は、活動の とちゅうで 一時的に 休む ときに 使えるよ。",
    "questions": [
      {
        "prompt": "作業を また 続けるため、とちゅうで しばらく 休むことを 表すのは？",
        "answer": 1,
        "explain": "「休けいする」は、作業の 合間の 休みだね。"
      },
      {
        "prompt": "学校を 一日 休む など、活動に 出ないことにも 使える 広い 言葉は？",
        "answer": 0,
        "explain": "「休む」は、一時的な 休み 以外にも 使えるね。"
      }
    ]
  }
];
const freeze=x=>{if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};return freeze({schemaVersion:1,pairs});});
