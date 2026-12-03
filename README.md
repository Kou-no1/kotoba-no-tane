# ことばのたね — 漢字・熟語プリントメーカー

まなびたねの漢字・語彙学習教材。ブラウザ上で動作する静的Webアプリです。アカウント・APIキー不要です。

## 使い方
1. 児童の学年と練習する漢字を選択（複数可）。
2. 配当学年・教科・語句で熟語を絞り込み、必要な語を選択。初期教材語彙は316の異なる表記・読みの組み合わせです。外部辞書候補は個別に確認して選択してください。
3. プリント形式（複数可）、用紙、向き、マス、回数、濃さ、ふりがな、氏名欄、解答用紙を設定。
4. 印刷 / PDF保存 → ブラウザの印刷ダイアログで「PDFに保存」。倍率100%、ヘッダー・フッターなしを推奨。

## GitHub Pages
Settings → Pages → Build and deployment → Source を Deploy from a branch にし、main / (root) を選択して保存します。公開設定後は GitHub Pages が表示するURLで利用できます。別のホスティングへは index.html を配置するだけで動作します。

## 学年分類
平成29年告示・2020年度全面実施の教育漢字1026字（80/160/200/202/193/191）。熟語の分類は構成漢字の中で最も上の配当学年で、語彙そのものの指導学年・児童の実際の習得状況とは異なります。小学校配当外には常用漢字以外も含みます。
出典：文部科学省 https://www.mext.go.jp/a_menu/shotou/new-cs/1384661.htm

## データ
内蔵語彙の説明・関連教科は初期教材例。教科書別の指導順ではありません。選択と自作語彙は端末内に保存。辞書検索を選んだ場合のみ注目中の漢字を外部APIへ送信します。一般辞書候補は未校閲で、日本語の意味は付いていません。
Dictionary data: https://kanjiapi.dev/ (JMdict / KANJIDIC). These files are the property of the Electronic Dictionary Research and Development Group, and are used in conformance with the Group's licence. https://www.edrdg.org/edrdg/licence.html / https://creativecommons.org/licenses/by-sa/4.0/ . Dictionary results are filtered and formatted for display; fetched on demand.

## 初版の検証
JS構文、学年配当数・重複、学年フィルター、8形式と2種類の解答、6用紙・向き設定、練習回数、モックによる辞書候補・自作語彙・保存・空状態を確認。実機印刷、フォントの見え方、外部APIの実際の応答、GitHub Pagesの公開状態は未確認です。PDFはブラウザの印刷機能を利用し、教科書体は端末依存です。PWA、筆順、完全オフライン辞書、直接PDF生成は未実装です。
