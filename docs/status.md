# 状況

2026-12-24 1.0.0 を公開した（https://stm28355-ux.github.io/oden-orbit/）。2026-12-25 に人の感想：面白さ 3・また遊びたい いいえ。直さず、分かったことを次のゲームに活かすと決めた（くわしくは `docs/retrospective.md` の「人の感想」）。

- `npm run shots` は、おしながきの大きさがタブで変わるのを 5件（大きさごとに1件）見つける。直していないので、今は × で正しい。
- まだ分からない所：音の好み／GPU の弱い機械での速さ。
- 測り直す時：`npm run bot -- 40`（夜ごとの勝ちやすさ）、`npm run check`、`npm run shots -- <フォルダ>`、`node tools/monkey.mjs 35`。
