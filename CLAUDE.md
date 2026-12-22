# boki3-video（簿記3級 大問2・3 予習ムービー）

- 静的サイト。ビルド不要。`index.html` が js/ css/ lessons/ audio/ を読む（file:// でも動く）。
- プレビュー：`.claude/launch.json` の "boki3-video"（port 8782）。
- 台本：`lessons/lNN.js`。ステップ＝`S('ナレーション', アクション...)`、`Q(...)` は終わったら一時停止（例題）。
  ヘルパーは `lessons/_lib.js`、アクションの実装は `js/engine.js`（text/box/block/jr=仕訳/t=T字勘定/tbl=表/cell/arrow/tl=数直線/flow など）。
  ステージ座標は 1280×720、ヘッダーは y=0〜60。
- 読みにくい用語の読みは `js/key.js` の READ、または台本中で `{表示|よみ}`。
- ナレーションを変えたら：`node tools/dump.js` → `python tools/build_audio.py`（新しい行だけ edge-tts ja-JP-NanamiNeural で生成し、js/durations.js も更新）。
- 金額の例は講をまたいで共通（第10講の精算表＝第11講の財務諸表＝第12講の損益勘定）。変えるときは3講そろえる。

## 公開

- GitHub Pages（public）：https://mame2007-code.github.io/boki3-video/ （リポジトリ mame2007-code/boki3-video、main ブランチのルート）
- スマホ対応：横向きで「左に動画・右に字幕と操作」レイアウト（css/style.css の「スマホ」節）。ホーム画面に追加できる（manifest.webmanifest・sw.js・icons/）。
- `_lib.js` があるので `.nojekyll` は消さないこと。sw.js の FILES を変えたら CACHE の版を上げる。
- 全画面：js/player.js の `cine`＋css の `body.cine`。CSSで画面いっぱいにし、使える端末ではブラウザ本体の全画面も重ねる（iPhoneはCSSのみ）。縦持ちスマホは `.pleft.rot` で90度回す。回転中は `E.rot=true` で、engine.js の座標計算と進行バーが縦横を入れ替える。字幕の有無は全画面用に `set.cineSubs`（スマホは初期オフ）。
