# canvas_qa の結果

- 対象：`/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/dot-npb.O57zc8.html`
- セーブ：`/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r76/pq_state.json`
- 画面：live, catcher, card／表示：390x844, 360x780, 320x640／dpr 2
- 実行時間：119s

## 検査ごとの件数（A：操作を妨げる／B：視認性・理解を妨げる／C：品質を下げる／D：細部）

| 検査 | A | B | C | D |
|---|---|---|---|---|
| text_clip | 0 | 4 | 0 | 0 |
| text_overflow | 0 | 0 | 0 | 0 |
| text_overlap | 0 | 0 | 0 | 0 |
| overdraw | 0 | 0 | 0 | 0 |
| tap_size | 0 | 7 | 190 | 0 |
| tap_overlap | 0 | 0 | 0 | 0 |
| tap_offscreen | 0 | 0 | 0 | 0 |
| pixel | 0 | 0 | 2 | 8 |
| contrast | 0 | 3 | 12 | 0 |
| text_size | 0 | 0 | 114 | 0 |
| idle | 0 | 0 | 0 | 3 |

## 画面ごと

### live 390x844

- 問題：A 0・B 1・C 18・D 0（枠つきの写真：`live_390x844_qa.png`）
- キャンバス npbPortrait：画素 780×1688・CSS 390×844・比 1・命令 184・measureText 40・層 2
- 文字 91（検査 90・切り取りの外 1・下の層 0・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（28 個・うち下の層 0）・検査 28・小さい 16・重なり 0・入れ子 27・画面外 0（基準 44px）
- 重ね塗り：最大 6 回・8 回超 0%・隠れたパネル 0／fillRect 16（整数でない 0）・drawImage 3
- 何もしないとき（#npbPortrait）：描きなおし 1 回／秒（rAF 59.9 回／秒）・224 命令／秒（全キャンバス 403）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | B | contrast | コントラスト 2.74:1（本文 4.5 未満）文字 rgba(255,255,255,1.00) 地 rgb(249,119,9)「投」 |
| 2 | C | contrast | コントラスト 3.05:1（本文 4.5 未満）文字 rgba(255,255,255,1.00) 地 rgb(138,148,168)「外」 |
| 3 | C | contrast | コントラスト 4.23:1（本文 4.5 未満）文字 rgba(145,157,182,1.00) 地 rgb(52,57,71)「+0.1%」 |
| 4 | C | tap_size | 押せる所 64×38px（44px 未満）AI戦略 |
| 5 | C | tap_size | 押せる所 40×38px（44px 未満）Aa |
| 6 | C | tap_size | 押せる所 40×38px（44px 未満）⋯ |
| 7 | C | tap_size | 押せる所 40×38px（44px 未満）采配 |
| 8 | C | tap_size | 押せる所 378×26px（44px 未満）勝率／51% |
| 9 | C | tap_size | 押せる所 75×30px（44px 未満）対戦 |
| 10 | C | tap_size | 押せる所 75×30px（44px 未満）球跡 |
| 11 | C | tap_size | 押せる所 75×30px（44px 未満）打球 |
| 12 | C | tap_size | 押せる所 75×30px（44px 未満）経過 |
| 13 | C | tap_size | 押せる所 75×30px（44px 未満）オーダー |
| 14 | C | tap_size | 押せる所 192×30px（44px 未満）ヘッド「引っ張りシフト」 |
| 15 | C | tap_size | 押せる所 125×30px（44px 未満）配球：おまかせ |
| 16 | C | tap_size | 押せる所 105×30px（44px 未満）継投／+0.1% |
| 17 | C | tap_size | 押せる所 111×30px（44px 未満）シフト：標準 |
| 18 | C | tap_size | 押せる所 84×30px（44px 未満）ブルペン |
| 19 | C | tap_size | 押せる所 46×30px（44px 未満）⋯ |

### live_trk 390x844

- 問題：A 0・B 0・C 30・D 0（枠つきの写真：`live_trk_390x844_qa.png`）
- キャンバス npbPortrait：画素 780×1688・CSS 390×844・比 1・命令 134・measureText 63・層 2
- 文字 56（検査 41・切り取りの外 15・下の層 0・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（38 個・うち下の層 0）・検査 38・小さい 29・重なり 0・入れ子 37・画面外 0（基準 44px）
- 重ね塗り：最大 6 回・8 回超 0%・隠れたパネル 0／fillRect 13（整数でない 0）・drawImage 4
- 何もしないとき（#npbPortrait）：描きなおし 0.5 回／秒（rAF 59.9 回／秒）・187 命令／秒（全キャンバス 366）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | C | contrast | コントラスト 4.23:1（本文 4.5 未満）文字 rgba(145,157,182,1.00) 地 rgb(52,57,71)「+0.1%」 |
| 2 | C | tap_size | 押せる所 64×38px（44px 未満）AI戦略 |
| 3 | C | tap_size | 押せる所 40×38px（44px 未満）Aa |
| 4 | C | tap_size | 押せる所 40×38px（44px 未満）⋯ |
| 5 | C | tap_size | 押せる所 40×38px（44px 未満）采配 |
| 6 | C | tap_size | 押せる所 378×26px（44px 未満）勝率／51% |
| 7 | C | tap_size | 押せる所 75×30px（44px 未満）対戦 |
| 8 | C | tap_size | 押せる所 75×30px（44px 未満）球跡 |
| 9 | C | tap_size | 押せる所 75×30px（44px 未満）打球 |
| 10 | C | tap_size | 押せる所 75×30px（44px 未満）経過 |
| 11 | C | tap_size | 押せる所 75×30px（44px 未満）オーダー |
| 12 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 13 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 14 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 15 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 16 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 17 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 18 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 19 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 20 | C | tap_size | 押せる所 41×47px（44px 未満）(文字なし) |
| 21 | C | tap_size | 押せる所 123×24px（44px 未満）(文字なし) |
| 22 | C | tap_size | 押せる所 123×24px（44px 未満）(文字なし) |
| 23 | C | tap_size | 押せる所 24×141px（44px 未満）(文字なし) |
| 24 | C | tap_size | 押せる所 24×141px（44px 未満）(文字なし) |
| 25 | C | tap_size | 押せる所 192×30px（44px 未満）ヘッド「引っ張りシフト」 |
| 26 | C | tap_size | 押せる所 125×30px（44px 未満）配球：おまかせ |
| 27 | C | tap_size | 押せる所 105×30px（44px 未満）継投／+0.1% |
| 28 | C | tap_size | 押せる所 111×30px（44px 未満）シフト：標準 |
| 29 | C | tap_size | 押せる所 84×30px（44px 未満）ブルペン |
| 30 | C | tap_size | 押せる所 46×30px（44px 未満）⋯ |

### catcher_list 390x844

- 問題：A 0・B 0・C 11・D 0（枠つきの写真：`catcher_list_390x844_qa.png`）
- DOM（AI戦略のダイアログ）：文字 48・押せる所 15・コントラスト未確認 43
- 何もしないとき（#npbPortrait）：描きなおし 0.5 回／秒（rAF 59.9 回／秒）・187 命令／秒（全キャンバス 367）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | C | text_size | 文字 10.0px（DOM） |
| 2 | C | text_size | 文字 10.0px（DOM） |
| 3 | C | text_size | 文字 10.0px（DOM） |
| 4 | C | text_size | 文字 10.0px（DOM） |
| 5 | C | text_size | 文字 10.0px（DOM） |
| 6 | C | text_size | 文字 10.0px（DOM） |
| 7 | C | tap_size | 押せる所 72×36px（DOM） |
| 8 | C | tap_size | 押せる所 78×36px（DOM） |
| 9 | C | tap_size | 押せる所 167×42px（DOM） |
| 10 | C | tap_size | 押せる所 167×42px（DOM） |
| 11 | C | tap_size | 押せる所 167×42px（DOM） |

### catcher_detail 390x844

- 問題：A 0・B 0・C 9・D 0（枠つきの写真：`catcher_detail_390x844_qa.png`）
- DOM（AI戦略のダイアログ）：文字 26・押せる所 9・コントラスト未確認 20
- 何もしないとき（#npbPortrait）：描きなおし 0.5 回／秒（rAF 59.9 回／秒）・187 命令／秒（全キャンバス 366）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | C | text_size | 文字 10.0px（DOM） |
| 2 | C | text_size | 文字 10.0px（DOM） |
| 3 | C | text_size | 文字 10.0px（DOM） |
| 4 | C | text_size | 文字 10.0px（DOM） |
| 5 | C | text_size | 文字 10.0px（DOM） |
| 6 | C | text_size | 文字 10.0px（DOM） |
| 7 | C | tap_size | 押せる所 72×36px（DOM） |
| 8 | C | tap_size | 押せる所 78×36px（DOM） |
| 9 | C | tap_size | 押せる所 149×42px（DOM） |

### card 390x844

- 問題：A 0・B 0・C 10・D 1（枠つきの写真：`card_390x844_qa.png`）
- キャンバス npbPortrait：画素 780×1688・CSS 390×844・比 1・命令 460・measureText 179・層 3
- 文字 176（検査 71・切り取りの外 64・下の層 41・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（50 個・うち下の層 38）・検査 12・小さい 9・重なり 0・入れ子 11・画面外 0（基準 44px）
- 重ね塗り：最大 10 回・8 回超 0.9%・隠れたパネル 0／fillRect 42（整数でない 18）・drawImage 1
- 何もしないとき（#npbPortrait）：描きなおし 59.3 回／秒（rAF 59.8 回／秒）・38189 命令／秒（全キャンバス 38368）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | C | contrast | コントラスト 4.18:1（本文 4.5 未満）文字 rgba(200,212,236,1.00) 地 rgb(153,75,12)「遊撃手・29歳・右投右打・#7」 |
| 2 | C | tap_size | 押せる所 55×32px（44px 未満）能力 |
| 3 | C | tap_size | 押せる所 64×32px（44px 未満）詳細1 |
| 4 | C | tap_size | 押せる所 64×32px（44px 未満）詳細2 |
| 5 | C | tap_size | 押せる所 64×32px（44px 未満）詳細3 |
| 6 | C | tap_size | 押せる所 70×32px（44px 未満）年度別 |
| 7 | C | tap_size | 押せる所 70×32px（44px 未満）コース |
| 8 | C | tap_size | 押せる所 55×32px（44px 未満）経歴 |
| 9 | C | tap_size | 押せる所 55×32px（44px 未満）指標 |
| 10 | C | tap_size | 押せる所 55×32px（44px 未満）体調 |
| 11 | D | idle | 何もしていないのに #npbPortrait を毎秒 59.3 回描きなおす（rAF 59.8 回／秒のうち。38189 命令／秒） |

### live 360x780

- 問題：A 0・B 1・C 29・D 1（枠つきの写真：`live_360x780_qa.png`）
- キャンバス npbPortrait：画素 720×1560・CSS 360×780・比 1・命令 184・measureText 40・層 2
- 文字 91（検査 91・切り取りの外 0・下の層 0・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（28 個・うち下の層 0）・検査 28・小さい 17・重なり 0・入れ子 27・画面外 0（基準 44px）
- 重ね塗り：最大 5 回・8 回超 0%・隠れたパネル 0／fillRect 17（整数でない 16）・drawImage 3
- 何もしないとき（#npbPortrait）：描きなおし 1 回／秒（rAF 60.4 回／秒）・223 命令／秒（全キャンバス 405）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 4 | B | contrast | コントラスト 2.74:1（本文 4.5 未満）文字 rgba(255,255,255,1.00) 地 rgb(249,119,9)「投」 |
| 1 | C | text_size | 文字 10.2px（CSS）「▶」 |
| 2 | C | text_size | 文字 10.2px（CSS）「OUT」 |
| 3 | C | text_size | 文字 10.2px（CSS）「結果」 |
| 5 | C | text_size | 文字 10.2px（CSS）「キレ100%」 |
| 6 | C | contrast | コントラスト 3.05:1（本文 4.5 未満）文字 rgba(255,255,255,1.00) 地 rgb(138,148,168)「外」 |
| 7 | C | text_size | 文字 10.2px（CSS）「変化＝直球との差（捕手から見て）」 |
| 8 | C | text_size | 文字 10.2px（CSS）「1」 |
| 9 | C | text_size | 文字 10.2px（CSS）「2」 |
| 10 | C | text_size | 文字 10.2px（CSS）「3」 |
| 11 | C | text_size | 文字 10.2px（CSS）「4」 |
| 12 | C | text_size | 文字 10.2px（CSS）「+0.1%」 |
| 13 | C | contrast | コントラスト 4.23:1（本文 4.5 未満）文字 rgba(145,157,182,1.00) 地 rgb(52,57,71)「+0.1%」 |
| 15 | C | tap_size | 押せる所 59×35px（44px 未満）AI戦略 |
| 16 | C | tap_size | 押せる所 37×35px（44px 未満）Aa |
| 17 | C | tap_size | 押せる所 37×35px（44px 未満）⋯ |
| 18 | C | tap_size | 押せる所 37×35px（44px 未満）采配 |
| 19 | C | tap_size | 押せる所 349×41px（44px 未満）結果／阿部　見逃し三振 |
| 20 | C | tap_size | 押せる所 349×24px（44px 未満）勝率／51% |
| 21 | C | tap_size | 押せる所 69×28px（44px 未満）対戦 |
| 22 | C | tap_size | 押せる所 69×28px（44px 未満）球跡 |
| 23 | C | tap_size | 押せる所 69×28px（44px 未満）打球 |
| 24 | C | tap_size | 押せる所 69×28px（44px 未満）経過 |
| 25 | C | tap_size | 押せる所 69×28px（44px 未満）オーダー |
| 26 | C | tap_size | 押せる所 177×28px（44px 未満）ヘッド「引っ張りシフト」 |
| 27 | C | tap_size | 押せる所 115×28px（44px 未満）配球：おまかせ |
| 28 | C | tap_size | 押せる所 97×28px（44px 未満）継投／+0.1% |
| 29 | C | tap_size | 押せる所 102×28px（44px 未満）シフト：標準 |
| 30 | C | tap_size | 押せる所 78×28px（44px 未満）ブルペン |
| 31 | C | tap_size | 押せる所 42×28px（44px 未満）⋯ |
| 14 | D | pixel | 細い線（3px 以下）の端が画素の途中 14 本 → にじむ（例に枠。全 fillRect 17 回のうち 16 回が整数でない座標） |

### live_trk 360x780

- 問題：A 0・B 4・C 32・D 2（枠つきの写真：`live_trk_360x780_qa.png`）
- キャンバス npbPortrait：画素 720×1560・CSS 360×780・比 1・命令 134・measureText 63・層 2
- 文字 56（検査 41・切り取りの外 15・下の層 0・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（38 個・うち下の層 0）・検査 38・小さい 30・重なり 0・入れ子 37・画面外 0（基準 44px）
- 重ね塗り：最大 5 回・8 回超 0%・隠れたパネル 0／fillRect 13（整数でない 12）・drawImage 4
- 何もしないとき（#npbPortrait）：描きなおし 0.5 回／秒（rAF 60.2 回／秒）・186 命令／秒（全キャンバス 367）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 29 | B | tap_size | 押せる所 114×22px（44px 未満）(文字なし) |
| 30 | B | tap_size | 押せる所 114×22px（44px 未満）(文字なし) |
| 31 | B | tap_size | 押せる所 22×130px（44px 未満）(文字なし) |
| 32 | B | tap_size | 押せる所 22×130px（44px 未満）(文字なし) |
| 1 | C | text_size | 文字 10.2px（CSS）「▶」 |
| 2 | C | text_size | 文字 10.2px（CSS）「OUT」 |
| 3 | C | text_size | 文字 10.2px（CSS）「結果」 |
| 4 | C | text_size | 文字 10.2px（CSS）「+0.1%」 |
| 5 | C | contrast | コントラスト 4.23:1（本文 4.5 未満）文字 rgba(145,157,182,1.00) 地 rgb(52,57,71)「+0.1%」 |
| 6 | C | pixel | ドット絵の拡大率が整数でない（×1.85・×1.85）→ ドットの大きさがそろわない HTMLCanvasElement 378x362 |
| 9 | C | tap_size | 押せる所 59×35px（44px 未満）AI戦略 |
| 10 | C | tap_size | 押せる所 37×35px（44px 未満）Aa |
| 11 | C | tap_size | 押せる所 37×35px（44px 未満）⋯ |
| 12 | C | tap_size | 押せる所 37×35px（44px 未満）采配 |
| 13 | C | tap_size | 押せる所 349×41px（44px 未満）結果／阿部　見逃し三振 |
| 14 | C | tap_size | 押せる所 349×24px（44px 未満）勝率／51% |
| 15 | C | tap_size | 押せる所 69×28px（44px 未満）対戦 |
| 16 | C | tap_size | 押せる所 69×28px（44px 未満）球跡 |
| 17 | C | tap_size | 押せる所 69×28px（44px 未満）打球 |
| 18 | C | tap_size | 押せる所 69×28px（44px 未満）経過 |
| 19 | C | tap_size | 押せる所 69×28px（44px 未満）オーダー |
| 20 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 21 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 22 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 23 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 24 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 25 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 26 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 27 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 28 | C | tap_size | 押せる所 38×43px（44px 未満）(文字なし) |
| 33 | C | tap_size | 押せる所 177×28px（44px 未満）ヘッド「引っ張りシフト」 |
| 34 | C | tap_size | 押せる所 115×28px（44px 未満）配球：おまかせ |
| 35 | C | tap_size | 押せる所 97×28px（44px 未満）継投／+0.1% |
| 36 | C | tap_size | 押せる所 102×28px（44px 未満）シフト：標準 |
| 37 | C | tap_size | 押せる所 78×28px（44px 未満）ブルペン |
| 38 | C | tap_size | 押せる所 42×28px（44px 未満）⋯ |
| 7 | D | pixel | ドット絵（smoothing なし）を整数でない画素の位置に 1 回描く → 動くとちらつく |
| 8 | D | pixel | 細い線（3px 以下）の端が画素の途中 10 本 → にじむ（例に枠。全 fillRect 13 回のうち 12 回が整数でない座標） |

### catcher_list 360x780

- 問題：A 0・B 0・C 11・D 0（枠つきの写真：`catcher_list_360x780_qa.png`）
- DOM（AI戦略のダイアログ）：文字 41・押せる所 14・コントラスト未確認 36
- 何もしないとき（#npbPortrait）：描きなおし 0.5 回／秒（rAF 59.8 回／秒）・186 命令／秒（全キャンバス 366）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | C | text_size | 文字 10.0px（DOM） |
| 2 | C | text_size | 文字 10.0px（DOM） |
| 3 | C | text_size | 文字 10.0px（DOM） |
| 4 | C | text_size | 文字 10.0px（DOM） |
| 5 | C | text_size | 文字 10.0px（DOM） |
| 6 | C | text_size | 文字 10.0px（DOM） |
| 7 | C | tap_size | 押せる所 72×36px（DOM） |
| 8 | C | tap_size | 押せる所 78×36px（DOM） |
| 9 | C | tap_size | 押せる所 152×42px（DOM） |
| 10 | C | tap_size | 押せる所 152×42px（DOM） |
| 11 | C | tap_size | 押せる所 152×42px（DOM） |

### catcher_detail 360x780

- 問題：A 0・B 0・C 9・D 0（枠つきの写真：`catcher_detail_360x780_qa.png`）
- DOM（AI戦略のダイアログ）：文字 26・押せる所 9・コントラスト未確認 20
- 何もしないとき（#npbPortrait）：描きなおし 0.5 回／秒（rAF 59.9 回／秒）・187 命令／秒（全キャンバス 366）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | C | text_size | 文字 10.0px（DOM） |
| 2 | C | text_size | 文字 10.0px（DOM） |
| 3 | C | text_size | 文字 10.0px（DOM） |
| 4 | C | text_size | 文字 10.0px（DOM） |
| 5 | C | text_size | 文字 10.0px（DOM） |
| 6 | C | text_size | 文字 10.0px（DOM） |
| 7 | C | tap_size | 押せる所 72×36px（DOM） |
| 8 | C | tap_size | 押せる所 78×36px（DOM） |
| 9 | C | tap_size | 押せる所 149×42px（DOM） |

### card 360x780

- 問題：A 0・B 0・C 13・D 2（枠つきの写真：`card_360x780_qa.png`）
- キャンバス npbPortrait：画素 720×1560・CSS 360×780・比 1・命令 460・measureText 179・層 3
- 文字 176（検査 71・切り取りの外 64・下の層 41・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（50 個・うち下の層 38）・検査 12・小さい 9・重なり 0・入れ子 11・画面外 0（基準 44px）
- 重ね塗り：最大 10 回・8 回超 0.8%・隠れたパネル 0／fillRect 42（整数でない 41）・drawImage 1
- 何もしないとき（#npbPortrait）：描きなおし 59.7 回／秒（rAF 60.2 回／秒）・38454 命令／秒（全キャンバス 38634）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | C | contrast | コントラスト 4.16:1（本文 4.5 未満）文字 rgba(200,212,236,1.00) 地 rgb(154,75,12)「遊撃手・29歳・右投右打・#7」 |
| 2 | C | text_size | 文字 10.2px（CSS）「出身」 |
| 3 | C | text_size | 文字 10.2px（CSS）「プロ」 |
| 4 | C | text_size | 文字 10.2px（CSS）「サブ守備」 |
| 6 | C | tap_size | 押せる所 51×30px（44px 未満）能力 |
| 7 | C | tap_size | 押せる所 59×30px（44px 未満）詳細1 |
| 8 | C | tap_size | 押せる所 59×30px（44px 未満）詳細2 |
| 9 | C | tap_size | 押せる所 59×30px（44px 未満）詳細3 |
| 10 | C | tap_size | 押せる所 65×30px（44px 未満）年度別 |
| 11 | C | tap_size | 押せる所 65×30px（44px 未満）コース |
| 12 | C | tap_size | 押せる所 51×30px（44px 未満）経歴 |
| 13 | C | tap_size | 押せる所 51×30px（44px 未満）指標 |
| 14 | C | tap_size | 押せる所 51×30px（44px 未満）体調 |
| 5 | D | pixel | 細い線（3px 以下）の端が画素の途中 20 本 → にじむ（例に枠。全 fillRect 42 回のうち 41 回が整数でない座標） |
| 15 | D | idle | 何もしていないのに #npbPortrait を毎秒 59.7 回描きなおす（rAF 60.2 回／秒のうち。38454 命令／秒） |

### live 320x640

- 問題：A 0・B 2・C 62・D 1（枠つきの写真：`live_320x640_qa.png`）
- キャンバス npbPortrait：画素 640×1280・CSS 320×640・比 1・命令 184・measureText 40・層 2
- 文字 91（検査 77・切り取りの外 14・下の層 0・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（28 個・うち下の層 0）・検査 28・小さい 23・重なり 0・入れ子 27・画面外 0（基準 44px）
- 重ね塗り：最大 5 回・8 回超 0%・隠れたパネル 0／fillRect 13（整数でない 12）・drawImage 3
- 何もしないとき（#npbPortrait）：描きなおし 1 回／秒（rAF 59.9 回／秒）・224 命令／秒（全キャンバス 403）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 14 | B | contrast | コントラスト 2.74:1（本文 4.5 未満）文字 rgba(255,255,255,1.00) 地 rgb(249,119,9)「投」 |
| 48 | B | tap_size | 押せる所 310×21px（44px 未満）勝率／51% |
| 1 | C | text_size | 文字 10.3px（CSS）「4/16 ドーム 14℃」 |
| 2 | C | text_size | 文字 10.3px（CSS）「AI戦略」 |
| 3 | C | text_size | 文字 10.3px（CSS）「采配」 |
| 4 | C | text_size | 文字 9.0px（CSS）「▶」 |
| 5 | C | text_size | 文字 9.0px（CSS）「OUT」 |
| 6 | C | text_size | 文字 10.3px（CSS）「B」 |
| 7 | C | text_size | 文字 10.3px（CSS）「S」 |
| 8 | C | text_size | 文字 9.0px（CSS）「結果」 |
| 9 | C | text_size | 文字 10.3px（CSS）「決め球 ストレート 145km/h 高め内角（4球）」 |
| 10 | C | text_size | 文字 10.3px（CSS）「勝率」 |
| 11 | C | text_size | 文字 10.3px（CSS）「49%」 |
| 12 | C | text_size | 文字 10.3px（CSS）「流れ」 |
| 13 | C | text_size | 文字 10.3px（CSS）「自軍の投手」 |
| 15 | C | text_size | 文字 10.3px（CSS）「左投」 |
| 16 | C | text_size | 文字 10.3px（CSS）「防5.40」 |
| 17 | C | text_size | 文字 10.3px（CSS）「球数」 |
| 18 | C | text_size | 文字 10.3px（CSS）「余力」 |
| 19 | C | text_size | 文字 9.0px（CSS）「キレ100%」 |
| 20 | C | text_size | 文字 10.3px（CSS）「球速」 |
| 21 | C | text_size | 文字 10.3px（CSS）「対左 1-0　対右 2-0」 |
| 22 | C | text_size | 文字 10.3px（CSS）「相手の打者　4番」 |
| 23 | C | contrast | コントラスト 3.05:1（本文 4.5 未満）文字 rgba(255,255,255,1.00) 地 rgb(138,148,168)「外」 |
| 24 | C | text_size | 文字 10.3px（CSS）「左打」 |
| 25 | C | text_size | 文字 10.3px（CSS）「ラインドライブ」 |
| 26 | C | text_size | 文字 10.3px（CSS）「1本 8打点」 |
| 27 | C | text_size | 文字 10.3px（CSS）「ミ」 |
| 28 | C | text_size | 文字 10.3px（CSS）「74」 |
| 29 | C | text_size | 文字 10.3px（CSS）「パ」 |
| 30 | C | text_size | 文字 10.3px（CSS）「66」 |
| 31 | C | text_size | 文字 10.3px（CSS）「今日」 |
| 32 | C | text_size | 文字 10.3px（CSS）「第1打席」 |
| 33 | C | text_size | 文字 10.3px（CSS）「この投手と 初対戦」 |
| 34 | C | text_size | 文字 10.3px（CSS）「次」 |
| 35 | C | text_size | 文字 10.3px（CSS）「栗原 .244」 |
| 36 | C | text_size | 文字 10.3px（CSS）「新井 .200」 |
| 37 | C | text_size | 文字 10.3px（CSS）「シーツ .161」 |
| 38 | C | text_size | 文字 10.3px（CSS）「得点期待値 0.48」 |
| 39 | C | text_size | 文字 9.0px（CSS）「変化＝直球との差（捕手から見て）」 |
| … | | | ほか 25 件（report.json） |

### live_trk 320x640

- 問題：A 0・B 2・C 42・D 2（枠つきの写真：`live_trk_320x640_qa.png`）
- キャンバス npbPortrait：画素 640×1280・CSS 320×640・比 1・命令 134・measureText 63・層 2
- 文字 56（検査 41・切り取りの外 15・下の層 0・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（37 個・うち下の層 0）・検査 37・小さい 29・重なり 0・入れ子 36・画面外 0（基準 44px）
- 重ね塗り：最大 5 回・8 回超 0%・隠れたパネル 0／fillRect 13（整数でない 12）・drawImage 4
- 何もしないとき（#npbPortrait）：描きなおし 1 回／秒（rAF 60.3 回／秒）・186 命令／秒（全キャンバス 367）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 23 | B | tap_size | 押せる所 310×21px（44px 未満）勝率／51% |
| 35 | B | tap_size | 押せる所 101×20px（44px 未満）(文字なし) |
| 1 | C | text_size | 文字 10.3px（CSS）「4/16 ドーム 14℃」 |
| 2 | C | text_size | 文字 10.3px（CSS）「AI戦略」 |
| 3 | C | text_size | 文字 10.3px（CSS）「采配」 |
| 4 | C | text_size | 文字 9.0px（CSS）「▶」 |
| 5 | C | text_size | 文字 9.0px（CSS）「OUT」 |
| 6 | C | text_size | 文字 10.3px（CSS）「B」 |
| 7 | C | text_size | 文字 10.3px（CSS）「S」 |
| 8 | C | text_size | 文字 9.0px（CSS）「結果」 |
| 9 | C | text_size | 文字 10.3px（CSS）「決め球 ストレート 145km/h 高め内角（4球）」 |
| 10 | C | text_size | 文字 10.3px（CSS）「勝率」 |
| 11 | C | text_size | 文字 10.3px（CSS）「49%」 |
| 12 | C | text_size | 文字 10.3px（CSS）「流れ」 |
| 13 | C | text_size | 文字 9.0px（CSS）「+0.1%」 |
| 14 | C | contrast | コントラスト 4.23:1（本文 4.5 未満）文字 rgba(145,157,182,1.00) 地 rgb(52,57,71)「+0.1%」 |
| 15 | C | pixel | ドット絵の拡大率が整数でない（×1.64・×1.64）→ ドットの大きさがそろわない HTMLCanvasElement 378x362 |
| 18 | C | tap_size | 押せる所 53×31px（44px 未満）AI戦略 |
| 19 | C | tap_size | 押せる所 33×31px（44px 未満）Aa |
| 20 | C | tap_size | 押せる所 33×31px（44px 未満）⋯ |
| 21 | C | tap_size | 押せる所 33×31px（44px 未満）采配 |
| 22 | C | tap_size | 押せる所 310×36px（44px 未満）結果／阿部　見逃し三振 |
| 24 | C | tap_size | 押せる所 61×25px（44px 未満）対戦 |
| 25 | C | tap_size | 押せる所 61×25px（44px 未満）球跡 |
| 26 | C | tap_size | 押せる所 61×25px（44px 未満）打球 |
| 27 | C | tap_size | 押せる所 61×25px（44px 未満）経過 |
| 28 | C | tap_size | 押せる所 61×25px（44px 未満）オーダー |
| 29 | C | tap_size | 押せる所 34×39px（44px 未満）(文字なし) |
| 30 | C | tap_size | 押せる所 34×39px（44px 未満）(文字なし) |
| 31 | C | tap_size | 押せる所 34×39px（44px 未満）(文字なし) |
| 32 | C | tap_size | 押せる所 34×39px（44px 未満）(文字なし) |
| 33 | C | tap_size | 押せる所 34×39px（44px 未満）(文字なし) |
| 34 | C | tap_size | 押せる所 34×39px（44px 未満）(文字なし) |
| 36 | C | tap_size | 押せる所 158×25px（44px 未満）ヘッド「引っ張りシフト」 |
| 37 | C | tap_size | 押せる所 103×25px（44px 未満）配球：おまかせ |
| 38 | C | tap_size | 押せる所 86×25px（44px 未満）継投／+0.1% |
| 39 | C | tap_size | 押せる所 91×25px（44px 未満）シフト：標準 |
| 40 | C | tap_size | 押せる所 69×25px（44px 未満）ブルペン |
| 41 | C | tap_size | 押せる所 38×25px（44px 未満）⋯ |
| 42 | C | tap_size | 押せる所 58×39px（44px 未満）一球 |
| … | | | ほか 6 件（report.json） |

### catcher_list 320x640

- 問題：A 0・B 3・C 10・D 0（枠つきの写真：`catcher_list_320x640_qa.png`）
- DOM（AI戦略のダイアログ）：文字 26・押せる所 12・コントラスト未確認 22
- 何もしないとき（#npbPortrait）：描きなおし 0.5 回／秒（rAF 59.9 回／秒）・187 命令／秒（全キャンバス 366）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | B | text_clip | 横に切れている（DOM：scrollWidth 329 > 296） |
| 2 | B | text_clip | 横に切れている（DOM：scrollWidth 94 > 54） |
| 3 | B | text_clip | 横に切れている（DOM：scrollWidth 92 > 54） |
| 4 | C | text_size | 文字 10.0px（DOM） |
| 5 | C | text_size | 文字 10.0px（DOM） |
| 6 | C | text_size | 文字 10.0px（DOM） |
| 7 | C | text_size | 文字 10.0px（DOM） |
| 8 | C | text_size | 文字 10.0px（DOM） |
| 9 | C | tap_size | 押せる所 72×36px（DOM） |
| 10 | C | tap_size | 押せる所 78×36px（DOM） |
| 11 | C | tap_size | 押せる所 132×42px（DOM） |
| 12 | C | tap_size | 押せる所 132×42px（DOM） |
| 13 | C | tap_size | 押せる所 132×42px（DOM） |

### catcher_detail 320x640

- 問題：A 0・B 1・C 8・D 0（枠つきの写真：`catcher_detail_320x640_qa.png`）
- DOM（AI戦略のダイアログ）：文字 21・押せる所 8・コントラスト未確認 16
- 何もしないとき（#npbPortrait）：描きなおし 0.5 回／秒（rAF 59.9 回／秒）・187 命令／秒（全キャンバス 367）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | B | text_clip | 横に切れている（DOM：scrollWidth 329 > 296） |
| 2 | C | text_size | 文字 10.0px（DOM） |
| 3 | C | text_size | 文字 10.0px（DOM） |
| 4 | C | text_size | 文字 10.0px（DOM） |
| 5 | C | text_size | 文字 10.0px（DOM） |
| 6 | C | text_size | 文字 10.0px（DOM） |
| 7 | C | tap_size | 押せる所 72×36px（DOM） |
| 8 | C | tap_size | 押せる所 78×36px（DOM） |
| 9 | C | tap_size | 押せる所 149×42px（DOM） |

### card 320x640

- 問題：A 0・B 0・C 24・D 2（枠つきの写真：`card_320x640_qa.png`）
- キャンバス npbPortrait：画素 640×1280・CSS 320×640・比 1・命令 460・measureText 179・層 3
- 文字 176（検査 62・切り取りの外 73・下の層 41・隠れた 0・コントラスト未確認 0）
- 押せる所：PT.hits（49 個・うち下の層 37）・検査 12・小さい 11・重なり 0・入れ子 11・画面外 0（基準 44px）
- 重ね塗り：最大 10 回・8 回超 2.1%・隠れたパネル 0／fillRect 36（整数でない 35）・drawImage 1
- 何もしないとき（#npbPortrait）：描きなおし 59.4 回／秒（rAF 59.9 回／秒）・38284 命令／秒（全キャンバス 38464）・Math.random 0 回／秒

| # | 重 | 検査 | 内容 |
|---|---|---|---|
| 1 | C | contrast | コントラスト 4.29:1（本文 4.5 未満）文字 rgba(200,212,236,1.00) 地 rgb(150,74,12)「遊撃手・29歳・右投右打・#7」 |
| 2 | C | text_size | 文字 10.3px（CSS）「総合力」 |
| 3 | C | text_size | 文字 10.3px（CSS）「2005年」 |
| 4 | C | text_size | 文字 9.0px（CSS）「出身」 |
| 5 | C | text_size | 文字 9.0px（CSS）「プロ」 |
| 6 | C | text_size | 文字 9.0px（CSS）「サブ守備」 |
| 7 | C | text_size | 文字 10.3px（CSS）「360打席」 |
| 8 | C | text_size | 文字 10.3px（CSS）「セ35位」 |
| 9 | C | text_size | 文字 10.3px（CSS）「セ40位」 |
| 10 | C | text_size | 文字 10.3px（CSS）「セ43位」 |
| 11 | C | text_size | 文字 10.3px（CSS）「セ34位」 |
| 12 | C | text_size | 文字 10.3px（CSS）「セ12位」 |
| 13 | C | text_size | 文字 10.3px（CSS）「セ41位」 |
| 15 | C | tap_size | 押せる所 39×39px（44px 未満）(文字なし) |
| 16 | C | tap_size | 押せる所 45×26px（44px 未満）能力 |
| 17 | C | tap_size | 押せる所 53×26px（44px 未満）詳細1 |
| 18 | C | tap_size | 押せる所 53×26px（44px 未満）詳細2 |
| 19 | C | tap_size | 押せる所 53×26px（44px 未満）詳細3 |
| 20 | C | tap_size | 押せる所 57×26px（44px 未満）年度別 |
| 21 | C | tap_size | 押せる所 57×26px（44px 未満）コース |
| 22 | C | tap_size | 押せる所 45×26px（44px 未満）経歴 |
| 23 | C | tap_size | 押せる所 45×26px（44px 未満）指標 |
| 24 | C | tap_size | 押せる所 45×26px（44px 未満）体調 |
| 25 | C | tap_size | 押せる所 287×39px（44px 未満）とじる |
| 14 | D | pixel | 細い線（3px 以下）の端が画素の途中 17 本 → にじむ（例に枠。全 fillRect 36 回のうち 35 回が整数でない座標） |
| 26 | D | idle | 何もしていないのに #npbPortrait を毎秒 59.4 回描きなおす（rAF 59.9 回／秒のうち。38284 命令／秒） |

