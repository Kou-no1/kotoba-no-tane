# ことばのたね 絵カード原画制作記録

2026-12-12 / v0.67 / B48・R07

## 目的と確認

拍の練習で促音・拗音・撥音・長音を実際に扱うため、切手・キャベツ・きゅうり・電車・ケーキ・らっぱを一枚の 3列×2行アトラスとして制作。
GPT Images の組み込み画像生成を使用。生成原画 `data/language/sound-cards.png`（1536×1024 px）を変更せず保存し、表示時は各512×512 pxの窓で使う。
文字・問題・採点値は画像に含めず、独立した台帳とHTMLで表示する。
6題材の同定、セル境界、読めない文字や不要な人物がないことを原画で目視確認。電車・らっぱは語彙用の創作画で、精密な構造の教材には流用しない。
原画と表示条件は `data/language/sound-cards-lock.json` で固定する。

## 最終プロンプト

Use case: illustration-story. Asset type: ONE precisely aligned vocabulary-card sprite atlas for a Japanese preschool learning app, not a diagram. Make a 1536x1024 landscape canvas divided into EXACTLY three equal columns and two equal rows, each cell square, with no gutters, no dividing lines, no text and no labels. Each subject is centered within its own cell with generous clean ivory paper margin, never crosses cell boundaries. In row-major order: top-left a single postage stamp with scalloped perforated edges and an original simple tiny flower painting, NO letters or price; top-middle one fresh round whole green cabbage with layered leaves; top-right a single whole dark-green cucumber angled gently diagonally; bottom-left a friendly ordinary Japanese commuter electric train viewed three-quarter, short two-car length, NO logo or lettering, without people; bottom-middle one recognizable slice of strawberry shortcake on a small white plate, whipped cream layers and one strawberry, NO candles; bottom-right a single realistic brass trumpet with three piston valves, mouthpiece and bell, NO other instrument. Premium children's nature-encyclopedia watercolor and delicate colored-pencil texture on warm ivory paper, anatomically and mechanically plausible objects, calm warm light, crisp silhouettes, muted natural palette with rich detail, consistent scale and equal visual weight across six cells. No UI, no arrows, no numbering, no captions, no watermark, no characters, no extraneous objects. Subjects must be immediately recognizable at a small card size. This atlas will be displayed as six separate square windows by code; respect exact 3 by 2 cell geometry.
