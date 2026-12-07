## 3.1 計画の ID ごとの判定（O57z3・headless146。自動で作った表）

判定は各試験の結果の JSON の st を数えただけ（FAIL が1つでもあれば不合格）。計画の基準は変えていない。

### A〜G（計画 3章・7.4）

| ID | 試験（計画の要約） | 結果の数（ファイル：判定） | 判定 |
|---|---|---|---|
| A-1 | ブラウザ：未知のモード4種と版のちがいのセーブで5つの操作 | s3_browser.json：PASS 24・FAIL 5 | **不合格** |
| A-2 | ヘッドレス：同じセーブで4つの命令 | s3_hl_a.json：PASS 21・INFO 1 | 合格 |
| A-3 | 選びなおして再開（ブラウザ・ヘッドレス） | s3_browser.json：PASS 3<br>s3_hl_a3.json：PASS 1・FAIL 5 | **不合格** |
| A-4 | S2 の U-4a・U-4b・U-4c を S3 の版で | s2_open.json：PASS 2・FAIL 1 | **不合格** |
| B-1 | 3モード×エラーの点（1日と1週間） | s3_browser.json：PASS 39・FAIL 36・INFO 24 | **不合格** |
| B-2 | 復旧のあと1日（対照と同じ）。B-1・B-1d と同じ行の中で判定（分けて数えられない。3日は X-7） | s3_browser.json：PASS 36・FAIL 36・INFO 24 | **不合格** |
| B-3 | ブラウザの乱数（記録だけ） | s3_browser.json：INFO 3 | 記録（合否なし） |
| B-4 | エラーの印がつかなかった回が S2 と同じ | s3_browser.json：FAIL 3・INFO 3 | **不合格** |
| B-5 | kmPlayOne・kmLiveRound のエラー（legacy・shadow）。ブラウザで届く起こし方が無い（計画 7.7）。ヘッドレスの kmPlayOne は G-2a | — | **未確認**（下の文） |
| B-6 | エラーなしの30日が S2 と同じ | s3_b30.json：PASS 3 | 合格 |
| C-1 | ヘッドレスの advanceGames でエラーの点（3モード） | fhl_legacy.json：PASS 34<br>fhl_shadow.json：PASS 34<br>fhl_physics-v1.json：PASS 34 | 合格 |
| C-2 | AI DIRECT の advance でエラー | fhl_legacy.json：PASS 4<br>fhl_shadow.json：PASS 4<br>fhl_physics-v1.json：PASS 5 | 合格 |
| C-3 | 復旧のあとエラーを外して同じ命令。C-1・C-1d の各行の中で一緒に判定 | fhl_legacy.json：PASS 34<br>fhl_shadow.json：PASS 34<br>fhl_physics-v1.json：PASS 34 | 合格 |
| D-1 | ふつうに遊んでエラーの印が出ない。ブラウザ 30日（この行）。ヘッドレス1シーズンは 3.2 の D-1 の表 | s3_b30.json：PASS 3 | 合格 |
| D-2 | S3 の版の全体の回帰試験と本物のペナント（r100 と r102 の比べ：3.2 の D-2 の行。この表は自動で数えられないので未確認と出る） | — | **未確認**（下の文） |
| mode_restore | モードの復元の再発防止（ブラウザ・ヘッドレス、legacy・shadow・physics-v1） | mode_restore.json：PASS 13・FAIL 4 | **不合格** |
| D-3 | __DAYTX_OFF の S3 の版が S2 と同じ | s3_b30.json：PASS 3 | 合格 |
| D-4 | 1035 FINAL の区間・セーブのキー・サッカー | s3_hl_a.json：PASS 1 | 合格 |
| E-1 | ブラウザの1日の時間（増えた分 ≦ 25%） | s3_b30.json：PASS 3 | 合格 |
| E-2 | ブラウザのメモリ | s3_b30.json：PASS 3 | 合格 |
| E-3 | ヘッドレスの30日の時間（±5%） | s3_e3.json：PASS 2 | 合格 |
| F-1 | エラーの窓の写真（縦 390・320） | s3_shots.json：PASS 4 | 合格 |
| G-1 | R1：最後の試合のあとの1日の処理のエラー（ヘッドレス） | rhl_legacy.json：PASS 1・INFO 3<br>rhl_shadow.json：PASS 1・INFO 3<br>rhl_physics-v1.json：PASS 1・INFO 3 | 合格 |
| G-2 | R2：liveStart の前進でのエラー・無効なモード（ヘッドレス） | rhl_legacy.json：PASS 2・INFO 2<br>rhl_shadow.json：PASS 2・INFO 2<br>rhl_physics-v1.json：PASS 2・INFO 2 | 合格 |
| G-3 | R3：監督の1週間の2日目・3日目のエラー（ブラウザ） | review_br.json：PASS 9・INFO 9 | 合格 |
| G-4 | R4：開幕を待つ日のエラー（ブラウザ） | review_br.json：PASS 3・FAIL 6・INFO 15 | **不合格** |
| G-5 | R5：記事の候補をためたあとのエラー | review_br.json：PASS 3・INFO 3<br>rhl_legacy.json：PASS 1・INFO 1<br>rhl_shadow.json：PASS 1・INFO 1<br>rhl_physics-v1.json：PASS 1・INFO 1 | 合格 |
| G-6 | R8：kmPlayOne の中の evDispatch が投げる | review_br.json：INFO 6<br>rhl_legacy.json：INFO 2<br>rhl_shadow.json：INFO 2<br>rhl_physics-v1.json：INFO 2 | 記録（合否なし） |
| G-7 | R9：取り消しのあとの画面の文 | review_br.json：PASS 6・INFO 6 | 合格 |
| G-8 | R10：閉じ忘れの取り消しのあとのエラー | review_br.json：PASS 3・INFO 3 | 合格 |
| G-9 | 1035 の記録の一覧の保存の状態 | review_br.json：PASS 3・INFO 3<br>s3_g9.json：PASS 3・INFO 6 | 合格 |

### 補い X（計画 7.7。S3.1 の版 O57z4・headless147）

| ID | 試験（計画の要約） | 結果の数（ファイル：判定） | 判定 |
|---|---|---|---|
| X-1 | A-1 のプロ野球を開く（残りの日あり）を窓を閉じてから比べる | s3_x.json：FAIL 1 | **不合格** |
| X-1 版2 | X-1 と同じ基準。道具だけ直した：窓が出るまで待ってから読む（O57z4・O57z3） | s3_x1b_O57z4.json：FAIL 1<br>s3_x1b_O57z3.json：FAIL 1 | **不合格** |
| X-1 版3 | X-1 と同じ基準。道具だけ直した：窓の本文 lines も読む（O57z4・O57z3） | s3_x1c_O57z4.json：PASS 1<br>s3_x1c_O57z3.json：PASS 1 | 合格 |
| X-2 | B-1 の1週間を、対照を直して | s3_x.json：PASS 24 | 合格 |
| X-3 | B-1d の1日 HOOK:last を、期待の印 [host] hook で | s3_x.json：PASS 3 | 合格 |
| X-6 | E-2 の30日のあいだのヒープの最大 | s3_x6.json：PASS 4・FAIL 2 | **不合格** |
| X-7 | B-2 の3日（1日の取り消しのあと） | s3_x.json：PASS 36 | 合格 |
| X-8 | E-3 の shadow | s3_e3_shadow.json：PASS 1 | 合格 |

### S3.1（計画 7.6。O57z4・headless147）

| ID | 試験（計画の要約） | 結果の数（ファイル：判定） | 判定 |
|---|---|---|---|
| S31-2 | S3.1 の物理の失敗の記録と題名 | s3_31.json：PASS 4 | 合格 |
| BP4-UI1〜7 | bp4_ui（O57z4） | bp4_ui.json：PASS 7 | 合格 |
| TX-01〜06 | bp4_tx（headless147） | bp4_tx.json：PASS 6 | 合格 |
| BP4-01〜12 | bp4_commit（headless147） | bp4_commit.json：PASS 11・FAIL 1 | **不合格** |

### 不合格の行（ID の全文）

- A-1x[physics-v9・プロ野球を開く（残りの日あり）]
- A-1x[PHYSICS-V1・プロ野球を開く（残りの日あり）]
- A-1x[空の文字・プロ野球を開く（残りの日あり）]
- A-1x[数の2・プロ野球を開く（残りの日あり）]
- A-1x[版 bp-9.9・プロ野球を開く（残りの日あり）]
- A-3h[physics-v9→legacy]
- A-3h[physics-v9→shadow]
- A-3h[physics-v9→physics-v1]
- A-3h[版 bp-9.9→shadow]
- A-3h[版 bp-9.9→physics-v1]
- U-4a[直した版]
- B-1[legacy] 1週間 K=1
- B-1[legacy] 1週間 K=2
- B-1[legacy] 1週間 K=1213
- B-1[legacy] 1週間 K=1214
- B-1[legacy] 1週間 K=2050
- B-1[legacy] 1週間 K=2051
- B-1[legacy] 1週間 K=3912
- B-1[legacy] 1週間 K=3913
- B-1d[legacy] 1週間 cpuFrontTeam
- B-1d[legacy] 1日 HOOK:last
- B-1d[legacy] まとめ
- B-1[legacy] まとめ
- B-1[shadow] 1週間 K=1
- B-1[shadow] 1週間 K=2
- B-1[shadow] 1週間 K=1213
- B-1[shadow] 1週間 K=1214
- B-1[shadow] 1週間 K=2050
- B-1[shadow] 1週間 K=2051
- B-1[shadow] 1週間 K=3912
- B-1[shadow] 1週間 K=3913
- B-1d[shadow] 1週間 cpuFrontTeam
- B-1d[shadow] 1日 HOOK:last
- B-1d[shadow] まとめ
- B-1[shadow] まとめ
- B-1[physics-v1] 1週間 K=1
- B-1[physics-v1] 1週間 K=2
- B-1[physics-v1] 1週間 K=1319
- B-1[physics-v1] 1週間 K=1320
- B-1[physics-v1] 1週間 K=2145
- B-1[physics-v1] 1週間 K=2146
- B-1[physics-v1] 1週間 K=3962
- B-1[physics-v1] 1週間 K=3963
- B-1d[physics-v1] 1週間 cpuFrontTeam
- B-1d[physics-v1] 1日 HOOK:last
- B-1d[physics-v1] まとめ
- B-1[physics-v1] まとめ
- B-4[legacy]
- B-4[shadow]
- B-4[physics-v1]
- M-3[shadow]
- M-3[physics-v1]
- M-4[physics-v1（追加プレー bunt）→legacy]
- M-4[shadow→legacy]
- G-4[legacy] 直した版 deliverMorning
- G-4[shadow] 直した版 deliverMorning
- G-4[shadow] 直した版 playRoundR
- G-4[physics-v1] 直した版 processDay
- G-4[physics-v1] 直した版 deliverMorning
- G-4[physics-v1] 直した版 playRoundR
- X-1[legacy・physics-v9・プロ野球を開く（残りの日あり）]
- X-6[legacy] 最大
- X-6[shadow] 最大
- BP4-08
