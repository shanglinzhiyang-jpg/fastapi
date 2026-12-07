## やりなおしで起きたこと（報告の「試験の進め方で起きたこと」に書く）
- 23:38 s3_b4diag（laneB4・診断）が EXIT 1：s3_browser.json（laneFB1 の結果）を待たずに始めて ENOENT。試験の道具の順番の誤り（ゲームの不具合ではない）。log は out/r101f/attr/s3_b4diag.noinput_2338.log。laneB4r.sh で s3_browser の終わりを待ってから同じ引数でやりなおす（23:40 起動）。
- 診断の結果（判定なし）：s3_e2diag（S3 の包みあり／なしでヒープ 219.2〜219.8 MB／218.2〜218.7 MB）、s3_g4diag2・s3_wkdiag・s3_a1xdiag2・s3_bp4rec は EXIT 0。
- 23:45 A-3h の診断 s3_a3hdiag：背景の仕事（Bash の run_in_background）で起こしたため、heavy.sh の順番待ちの間に背景の時間の上限で止められた（始まる前）。laneA3D.sh を setsid で起こしなおした。教訓：順番待ちのある試験は必ず setsid で起こす。
- 01:00 review_br のやりなおし（00:53）：合格 27・不合格 6（すべて G-4。取り消しは一致、押しなおしが対照と合わない）。同じ版の s3_g4diag（shadow・legacy）では差が出ていなかったので、laneG4R.sh で physics-v1 を入れて2回まわし、差の場所を記録する（診断・判定なし）。
