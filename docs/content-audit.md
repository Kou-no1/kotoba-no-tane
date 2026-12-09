# 教材品質監査（v0.18 ベース・独立追加）

教材の全件校閲を支援する読み取り専用ツールです。既存の語彙、例文、保存済みテスト、localStorage、本番画面には変更を加えません。

## 実行

Node.js 22 を推奨します。外部パッケージは不要です。

```sh
node scripts/content-audit.cjs --self-test
node scripts/content-audit.cjs --out artifacts/qa/content-audit
```

任意で `--strict` を指定すると、構造エラー等の検出時に終了コード1になります。初回のCIでは監査結果を収集するため strict にしていません。

## 出力

- `content-audit.json` : 学年・形式別集計、全漢字の候補数、検出項目。
- `kanji-coverage.csv` : 各配当漢字について読み・書き取り・指定漢字・文章書き取りの候補数。
- `content-review.csv` : 教員が校閲すべき問題、語彙ID、正答、文脈、判定理由。Excelで読めるUTF-8 BOM付き。

GitHub Actions の Kotoba QA では `kotoba-qa` アーティファクト内の `content-audit/` に保存します。

## 判定の意味

| コード | 確認事項 |
|---|---|
| INVALID_WORD / INVALID_ID / DUPLICATE_ID / DUPLICATE_WORD_READING | 登録形式・識別子の不整合 |
| INVALID_SENTENCE | 例文、読み分割、穴埋め記号の不整合 |
| MISSING_MEANING / NO_SENTENCE | 意味・例文の不足。必ずしも教材誤りではない |
| CONTEXT_HIGHER_GRADE | 語の配当学年に対し例文に上級学年の漢字がある。上級での利用は可能 |
| NO_CANDIDATE / SINGLE_CANDIDATE | 同一配当学年・既習限定・全教科・文字数指定なしで候補が0件／1件 |
| EMPTY_MASKED_CLUE | 正答を隠した後に意味を判別しにくいヒント |
| ANSWER_LEAK | 表示文・ヒントに正答漢字が残っている候補 |
| AMBIGUOUS_VISIBLE_QUESTION | 同じ学年、形式、選択方法で表示が同一なのに異なる正答がある候補 |

候補数は既存エンジンの判定を使用します。学年内の全対象漢字をまとめて指定した場合の数であり、1字だけを指定した場合や教科・文字数別の網羅性を保証しません。警告は学年や選択方法ごとの出現件数で、同一語が複数回含まれることがあります。自動で修正しません。

この監査は構造・表示の衝突の確認であり、日本語の自然さ、正答の意味の妥当性、同音異義語の網羅、字形や筆順、教科書の指導順は別途、人による確認が必要です。内蔵データのみを対象にし、外部辞書・児童の学習記録・前回報告の別開発データは読み込みません。
