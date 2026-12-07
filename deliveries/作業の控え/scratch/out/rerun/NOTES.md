## やりなおしで起きたこと（報告の「試験の進め方で起きたこと」に書く）
- 23:38 s3_b4diag（laneB4・診断）が EXIT 1：s3_browser.json（laneFB1 の結果）を待たずに始めて ENOENT。試験の道具の順番の誤り（ゲームの不具合ではない）。log は out/r101f/attr/s3_b4diag.noinput_2338.log。laneB4r.sh で s3_browser の終わりを待ってから同じ引数でやりなおす（23:40 起動）。
- 診断の結果（判定なし）：s3_e2diag（S3 の包みあり／なしでヒープ 219.2〜219.8 MB／218.2〜218.7 MB）、s3_g4diag2・s3_wkdiag・s3_a1xdiag2・s3_bp4rec は EXIT 0。
- 23:45 A-3h の診断 s3_a3hdiag：背景の仕事（Bash の run_in_background）で起こしたため、heavy.sh の順番待ちの間に背景の時間の上限で止められた（始まる前）。laneA3D.sh を setsid で起こしなおした。教訓：順番待ちのある試験は必ず setsid で起こす。
- 01:00 review_br のやりなおし（00:53）：合格 27・不合格 6（すべて G-4。取り消しは一致、押しなおしが対照と合わない）。同じ版の s3_g4diag（shadow・legacy）では差が出ていなかったので、laneG4R.sh で physics-v1 を入れて2回まわし、差の場所を記録する（診断・判定なし）。
- 01:31 A-3h の診断（s3_a3hdiag、4つの場面）：違いは「物理の記録」（getPhysicsSummary）の2種類だけ。
  (1) msTotal・msPerBall・play.msTotal・play.msPerBall：物理の計算にかかった時間（壁の時計の時間。physics-v9→physics-v1、版 bp-9.9→shadow）。
  (2) since（集計を始めた時点）：setPhysicsMode でモードか版が変わると bp2Reset のあとに今の日付が入る（engine の bp2 のモードの設定）。悪いセーブから選びなおす道はモードが変わるので since が入り、最初からそのモードのセーブ（base_legacy→legacy）は変わらないので null（physics-v9→legacy）。
  版 bp-9.9→legacy は差 0（どちらの道もモードが変わる）。状態・乱数・時計・試合の結果は A-3h でも一致していた。基準は変えずに不合格5のまま報告し、原因と次の対策を書く。残り2つの場面は s3_a3hdiag2（A3H_ALL=1）で見る。
- 02:10 mode_restore（O57x）合格13・不合格4（M-3 shadow・physics-v1、M-4 physics-v1(bunt)→legacy・shadow→legacy）。どれも「物理の記録」だけがちがい、モード・包み・乱数の数は同じ。最終版 O57z3 の mode_restore は r102 の中で順番待ち。物理の記録のどこがちがうかを laneMRD（mode_restore_bpdiag.js、診断）で見る。
- 02:20 s3_browser（O57z3、やりなおし）：合格 66・不合格 44（A-1x 5・B-1 27・B-1d 9・B-4 3）。不合格の形の分け方：
  B-1 1週間・1日目（12）と B-1d cpuFrontTeam（3）＝一時記憶だけ（s3_wkdiag：KMB が {n:0,line:""} と null）。B-1 1週間・2日目（12）＝全選手・セーブ全体・一時記憶（s3_wkdiag：監督のまとめ mgr.rep。対照を同じ日で止めた回とは一致）。
  B-1d 1日 HOOK:last（3）＝状態もやりなおしも一致、期待の印のちがい。A-1x（5）＝ s3_b4diag：mgr.scen.busy 1 と null だけ。
  計画 7.7（commit a074d5a、19:23 にコードの前に記録）のとおり、O57z3 の不合格は不合格のまま報告し、比べる点を直した補いの試験 X-1〜X-8（s3_x・s3_x6・s3_e3 shadow、O57z4）の結果を別に書く。
  確かめ：やりなおしの結果（66・44）は、消える前の 18:52 の記録と同じ数（版と道具が同じに復旧できた印。報告の数は今回の測りなおしの値を使う）。
- 02:30 s3_x6（X-6、O57z4）が EXIT 1：版の名前を読むページに __TM_TEST を立てていない道具の誤り（ゲームは __TM_TEST のときだけ __tmEval を作る）。s3_x6.js 版2で直し、laneSX6r.sh でやりなおす（前の log は s3_x6.notm_0209.log）。

## 02:20 X-1/A-1x 診断（s3_x1diag.js、合否なし）を列に入れた
- a1xdiag2：残りの日ありで開くと「物理エンジンの設定」の窓が出る（文は正しい）。閉じても6回とも同じ題の窓。scen.busy=1（対照は null）。
- X-1（O57z4）：開いた直後の読みで窓なし、閉じてから5秒シナリオの窓なし。
- 診断：advance・daytxStop・NpbScene.info/pick を包んで数え、呼び出し元の行を残す。endModal を8回、実タップを4回。O57z3 と O57z4。

## 02:15 A-3h 診断 v2（6つすべて：A3H_ALL=1）attr/s3_a3hdiag2.json
- 6つとも止めた理由は ENGINE_ERROR。違いは getPhysicsSummary の中だけ：
  - physics-v9→legacy：.since（{y:2004,day:2} と null）だけ
  - physics-v9→physics-v1・版 bp-9.9→shadow・physics-v9→shadow：msTotal・msPerBall・play.msTotal・play.msPerBall（計算にかかった実時間）だけ
  - 版 bp-9.9→physics-v1：.since と実時間の4つ
  - 版 bp-9.9→legacy：違いなし（s3_hl_a3 の PASS 1 と合う）
- s3_hl_a3 の FAIL 5 は、この5つと同じ。状態・乱数・日付・成績の違いは無い（s3_a3hdiag v1 と同じ結論）。
- 報告：FAIL 5 のまま。原因＝比べ方が実時間と「モードを変えた日」の印を比べている（基準は変えない）。次の対策＝比べる前に実時間の欄を外す道具の直し（M の続き）と、since を選びなおしの道で消すかどうかの判断（ゲーム側の変更は凍結の外か確認してから）。
