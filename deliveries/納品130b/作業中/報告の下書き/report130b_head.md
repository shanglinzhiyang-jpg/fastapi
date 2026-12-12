# 納品130b 報告：複数条件同時達成AI（キャンペーン）探索の効率（130 の CM-11 の直し）

- 土台：納品130a（ゲーム O57zk2・headless175／キャンペーン v7）
- 直したもの：納品130 の CM-11 の不合格（探索の効率。24 組で全条件の達成 smart 14・単純探索 15、両方が達成した組の試行の比 0.92 倍。基準は 0.8 倍以下）
- 新しいヘッドレス：**headless176k**（zip の中では `headless/`）。探索の版 2（`searchVersion: 2`、新しいキャンペーンの既定）：`headless-campaign.js` sha256 `0b488d5332bb80fa…`（892 行）
- 変えたのは `headless-campaign.js`・`README.md`・`AI_DIRECT_COMMAND.md`・`schemas/campaign-1.0.schema.json` だけです。ゲームの本体（HTML）・`engine.js`・ほかのヘッドレスのファイルは 130a と同じです
- 合格基準：`設計と合格基準_納品130b.md`（実装・試験の前に書いて commit した。9a5fc21）。試験のあとで基準を変えていません

## 0. 結論（短く）

FILL_0

## 1. 納品物

| もの | 場所 |
|---|---|
| ゲーム（変更なし） | `dot-npb.html`（O57zk2。納品129・130・130a と同じ sha256） |
| ヘッドレス一式 | zip の `headless/`（作業の場所では `headless176k/`） |
| 説明 | `headless/README.md` の「複数条件同時達成AI」に「選び方の版 2」（1〜11）と制限を足した。`headless/AI_DIRECT_COMMAND.md` と `headless/schemas/campaign-1.0.schema.json` に `searchVersion` を足した |
| 報告・基準 | `書類/新要素報告_納品130b.md`（この報告）・`書類/設計と合格基準_納品130b.md`。130・130a の報告と基準も同じ場所に入れた |
| 試験の結果・道具 | `書類/試験/`（`結果/` に版ごとの JSON・ログ・集計、`dev/` に開発の組、`probe/` に道具と直しの差分〈`patch176*.js`〉、`headless176f/`〜`headless176k/` に途中の版の写し） |
| sha256 | `SHA256SUMS.txt`（全ファイル） |

使い方：新しいキャンペーンは何も指定しなければ版 2 で探します。130a と同じ探し方にしたいときは、条件の JSON に `"searchVersion": 1` を書きます。130a までに始めて止めたキャンペーン（`campaign.json` に `searchVersion` が無い）は、130b で再開しても版 1 のまま進みます（CMB-05 の (b)）。
