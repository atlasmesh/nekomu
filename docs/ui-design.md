# UI デザイン方針

`nekomu` のシミュレーター画面（`src/index.html`, `src/style.css`）および研究ノート（`src/notes/`, `docs/media/walk.html`）における UI・CSS の設計方針です。

## 1. タイポグラフィとフォント

- **主フォント**: `Noto Sans JP`（Google Fonts Variable Font）に統一し、OS やブラウザー間の字幅差によるレイアウト崩れを防ぐ。
  - シミュレーター（`src/style.css`）・歩行比較（`docs/media/walk.html`）: `wght@400..700`
  - 研究ノート（`src/notes/notes.css`）: `wght@400..800`
- **読み込み方法とオフライン対応**:
  - `dist/nekomu.html` は単体オフライン配布を前提とするため、外部 `<link>` タグは使わず、CSS 先頭の `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400..700&display=swap');` で読み込む。
  - オフライン時はエラーを出さずフォールバックフォント（`'Hiragino Sans', 'Yu Gothic UI', sans-serif`）で表示されるようにする。
- **CSS カスタムプロパティ**:
  - 本文・UI 全体は `--font-sans: 'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic UI', sans-serif;` を使用する。
  - コミットハッシュや等幅数値などには `--font-mono: 'Cascadia Mono', Consolas, ui-monospace, monospace;` を使用する。
- **行高と数値揃え**:
  - `body` に明示的な `line-height`（シミュレーターは `1.45`、研究ノートは `1.8`）を設定し、ボタンには `line-height: 1.2` を指定して、フォント差異による上下位置のズレを抑える。
  - 動的に変化する数値（猫の数 `#number`、時刻・天気の表示、再生時間 `#demoTime`、角度 `#hindReadout`）には `font-variant-numeric: tabular-nums;` を指定する。

## 2. カラーとサーフェス

### シミュレーター画面（`src/style.css`）

猫の部屋（暖色の木目・クリーム系）に馴染む、柔らかく視認性の高い配色を維持する。

- **ベースガラス面（`.glass`）**: `#fffaf0eb` + `border: 1px solid #fffaf4bd` + `backdrop-filter: blur(13px)`
- **本文・基本文字色**: `#493526`（補助テキスト: `#725a47` / `#77563d`）
- **選択・アクティブ色**: テラコッタ / ブラウン系（`#af5027`, `#914623`, `#61402a`）＋ 白文字（`#fff`）
- **パネル内の非選択ボタン**: 背景 `#f5e6d1`、文字 `#63351b`、ホバー `#ebc199`

### 研究ノート（`src/notes/notes.css`）

長文の可読性を重視した落ち着いた紙面トーンを維持する。

- **背景**: `--paper: #fcfaf5`
- **文字・見出し**: `--ink: #233e36`
- **主要アクセント**: `--green: #146658`、`--mint: #e4efe7`、`--rust: #aa522d`

## 3. レイアウト崩れを防ぐ CSS ルール

### ボタンの幅と配置

- **文字数が異なるボタングループに `flex: 1`（`flex-basis: 0%`）＋ `min-width: 0` を使わない**。
  - 均等割りを強制すると、長いラベル（「おまかせ」など）がパディング領域を突き抜けて右側にはみ出す。
  - 文字長にばらつきがある横並びボタンには `flex: 1 0 auto;` を使い、テキスト幅＋左右パディングを下回らないようにする。
- **均等幅にしたい2〜3分割行は CSS Grid で明示する**。
  - 例: `.sky > div:first-of-type { display: grid; grid-template-columns: 1fr 1fr; }`（`いまの時刻` / `早回し`）。
- **ボタン内の中央揃えは明示的に行う**。
  - 共通 `button` は `display: grid; place-content: center; place-items: center;`、テキストのみの横長ピルボタン（`#reviewTop button`, `#reviewBar button`）は `display: inline-flex; align-items: center; justify-content: center;` を使う。`display: block` の暗黙的な中央揃えに依存しない。
- **`white-space: nowrap` を使う要素は最長ラベル基準で幅を決める**。
  - Noto Sans JP は `Yu Gothic UI` より全角かなの幅が広いため、固定幅や `clamp()` を設定する際は最長ラベル（例: 「毛づくろい」「箱から出る」「動きを見る」「おまかせ」）が左右に十分な余白を持って収まることを確認する。

### ポップオーバーとコンテナ

- ポップオーバー（`.options`, `.sky`）に幅を指定するときは、`width: min(352px, 95vw);` のように必ずビューポート幅に対する上限を設ける。
- セーフエリアを考慮し、下部固定要素には `env(safe-area-inset-bottom)` を使う。

## 4. レスポンシブとアクセシビリティ

- **主な確認ビューポート**:
  - デスクトップ: `1280×800`
  - タブレット・境界幅: `960×800` / `780×800`
  - スマートフォン縦: `390×844` / `360×640`
  - スマートフォン横（低画面）: `667×375`
- **状態表現とキーボード操作**:
  - トグル状態は `aria-pressed` / `aria-selected` で表現し、CSS セレクタと同期させる。
  - アイコンのみのボタンには必ず `aria-label` と `title` を設定する。
  - キーボード操作用の `:focus-visible` スタイルを消さない。

## 5. UI 変更時の確認チェックリスト

1. `npm test` がすべて通過すること（単体 HTML に外部 `<link>` 等が混入していないこと）。
2. `npm run test:browser` がオフライン環境で通過すること。
3. 上記ビューポートで通常画面・`#extras` の全メニュー（「棚・タワー」「くつろぐ」「おもちゃ」「窓の外」）・「動きを見る」画面を開き、ボタン文字のはみ出し・偏り・意図しない折り返しがないことを確認する。
4. 初期表示では下の操作が「もっと」を含めて1列に収まること。右上と下のシェブロンがそれぞれ「‹」で開き「›」で閉じること、上下の開閉4通りでボタンが重ならず、再読み込み後もそれぞれの状態が保たれることを確認する。動きを減らす設定では開閉のアニメーションを省く。
5. 上の「− 100匹 ＋」と「遊び方」の「動きを見る」「研究ノート」が小さい画面でも収まること。右上の長押しや `H` で操作を隠すと「‹」だけが残り、再表示すると直前の画面に戻ることを確認する。「動きを見る」では右上の「›」と `H` で同じ動作を確認する。
