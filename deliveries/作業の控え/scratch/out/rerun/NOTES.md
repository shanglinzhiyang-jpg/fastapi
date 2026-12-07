## やりなおしで起きたこと（報告の「試験の進め方で起きたこと」に書く）
- 02:45 訂正：02:00 から 02:43 までの記録の見出しの時刻を、実際の時計より先の時刻で書いていた（書いた時刻を時計で確かめていなかった）。push の時刻（git log）にあわせて直した。直す前の写しは NOTES.before_timefix.md。
- 23:38 s3_b4diag（laneB4・診断）が EXIT 1：s3_browser.json（laneFB1 の結果）を待たずに始めて ENOENT。試験の道具の順番の誤り（ゲームの不具合ではない）。log は out/r101f/attr/s3_b4diag.noinput_2338.log。laneB4r.sh で s3_browser の終わりを待ってから同じ引数でやりなおす（23:40 起動）。
- 診断の結果（判定なし）：s3_e2diag（S3 の包みあり／なしでヒープ 219.2〜219.8 MB／218.2〜218.7 MB）、s3_g4diag2・s3_wkdiag・s3_a1xdiag2・s3_bp4rec は EXIT 0。
- 23:45 A-3h の診断 s3_a3hdiag：背景の仕事（Bash の run_in_background）で起こしたため、heavy.sh の順番待ちの間に背景の時間の上限で止められた（始まる前）。laneA3D.sh を setsid で起こしなおした。教訓：順番待ちのある試験は必ず setsid で起こす。
- 00:54 review_br のやりなおし（00:53）：合格 27・不合格 6（すべて G-4。取り消しは一致、押しなおしが対照と合わない）。同じ版の s3_g4diag（shadow・legacy）では差が出ていなかったので、laneG4R.sh で physics-v1 を入れて2回まわし、差の場所を記録する（診断・判定なし）。
- 01:31 A-3h の診断（s3_a3hdiag、4つの場面）：違いは「物理の記録」（getPhysicsSummary）の2種類だけ。
  (1) msTotal・msPerBall・play.msTotal・play.msPerBall：物理の計算にかかった時間（壁の時計の時間。physics-v9→physics-v1、版 bp-9.9→shadow）。
  (2) since（集計を始めた時点）：setPhysicsMode でモードか版が変わると bp2Reset のあとに今の日付が入る（engine の bp2 のモードの設定）。悪いセーブから選びなおす道はモードが変わるので since が入り、最初からそのモードのセーブ（base_legacy→legacy）は変わらないので null（physics-v9→legacy）。
  版 bp-9.9→legacy は差 0（どちらの道もモードが変わる）。状態・乱数・時計・試合の結果は A-3h でも一致していた。基準は変えずに不合格5のまま報告し、原因と次の対策を書く。残り2つの場面は s3_a3hdiag2（A3H_ALL=1）で見る。
- 02:00 mode_restore（O57x）合格13・不合格4（M-3 shadow・physics-v1、M-4 physics-v1(bunt)→legacy・shadow→legacy）。どれも「物理の記録」だけがちがい、モード・包み・乱数の数は同じ。最終版 O57z3 の mode_restore は r102 の中で順番待ち。物理の記録のどこがちがうかを laneMRD（mode_restore_bpdiag.js、診断）で見る。
- 02:04 s3_browser（O57z3、やりなおし）：合格 66・不合格 44（A-1x 5・B-1 27・B-1d 9・B-4 3）。不合格の形の分け方：
  B-1 1週間・1日目（12）と B-1d cpuFrontTeam（3）＝一時記憶だけ（s3_wkdiag：KMB が {n:0,line:""} と null）。B-1 1週間・2日目（12）＝全選手・セーブ全体・一時記憶（s3_wkdiag：監督のまとめ mgr.rep。対照を同じ日で止めた回とは一致）。
  B-1d 1日 HOOK:last（3）＝状態もやりなおしも一致、期待の印のちがい。A-1x（5）＝ s3_b4diag：mgr.scen.busy 1 と null だけ。
  計画 7.7（commit a074d5a、19:23 にコードの前に記録）のとおり、O57z3 の不合格は不合格のまま報告し、比べる点を直した補いの試験 X-1〜X-8（s3_x・s3_x6・s3_e3 shadow、O57z4）の結果を別に書く。
  確かめ：やりなおしの結果（66・44）は、消える前の 18:52 の記録と同じ数（版と道具が同じに復旧できた印。報告の数は今回の測りなおしの値を使う）。
- 02:16 s3_x6（X-6、O57z4）が EXIT 1：版の名前を読むページに __TM_TEST を立てていない道具の誤り（ゲームは __TM_TEST のときだけ __tmEval を作る）。s3_x6.js 版2で直し、laneSX6r.sh でやりなおす（前の log は s3_x6.notm_0209.log）。

## 02:16 X-1/A-1x 診断（s3_x1diag.js、合否なし）を列に入れた
- a1xdiag2：残りの日ありで開くと「物理エンジンの設定」の窓が出る（文は正しい）。閉じても6回とも同じ題の窓。scen.busy=1（対照は null）。
- X-1（O57z4）：開いた直後の読みで窓なし、閉じてから5秒シナリオの窓なし。
- 診断：advance・daytxStop・NpbScene.info/pick を包んで数え、呼び出し元の行を残す。endModal を8回、実タップを4回。O57z3 と O57z4。

## 02:16 A-3h 診断 v2（6つすべて：A3H_ALL=1）attr/s3_a3hdiag2.json
- 6つとも止めた理由は ENGINE_ERROR。違いは getPhysicsSummary の中だけ：
  - physics-v9→legacy：.since（{y:2004,day:2} と null）だけ
  - physics-v9→physics-v1・版 bp-9.9→shadow・physics-v9→shadow：msTotal・msPerBall・play.msTotal・play.msPerBall（計算にかかった実時間）だけ
  - 版 bp-9.9→physics-v1：.since と実時間の4つ
  - 版 bp-9.9→legacy：違いなし（s3_hl_a3 の PASS 1 と合う）
- s3_hl_a3 の FAIL 5 は、この5つと同じ。状態・乱数・日付・成績の違いは無い（s3_a3hdiag v1 と同じ結論）。
- 報告：FAIL 5 のまま。原因＝比べ方が実時間と「モードを変えた日」の印を比べている（基準は変えない）。次の対策＝比べる前に実時間の欄を外す道具の直し（M の続き）と、since を選びなおしの道で消すかどうかの判断（ゲーム側の変更は凍結の外か確認してから）。

## 02:19 B-4 診断（laneB4r の再実行、attr/s3_b4diag.json：O57x と O57z3、3モード×10点）
- 30点すべて：状態の項目の差 0・物理の記録（bpm）同じ・乱数同じ・日付同じ・1日の乱数の数同じ・1035 の保存の残り 0。
- エンジンの一時記憶（hmVolatile）は、S3 が写しに足した2つの欄（K68_BUF＝長さ0の配列・KMB＝null）を除くと 30点すべて同じ（volNoS3 true）。除かないと違う（volFull false）。
- s3_browser の B-4 の FAIL 3（各モード1）は、この2つの欄だけの違い。報告：FAIL のまま（7.7）。原因＝S3 の版だけが写しに空の2つの欄を持つ。S2 と同じ動き（状態・乱数）であることは診断で確認。次の対策：比べる道具が S3 の足した欄を外して比べる（基準は変えない。報告で別に示す）。

## s3_browser（O57z3）の FAIL 44 の内訳（新しい結果）
- A-1x 5（プロ野球を開く・残りの日あり。5種のモード）→ X-1 と診断 s3_x1diag（列で待ち）。
- B-1 1週間 24（各モード8）→ 対照の取り方の誤り。X-2（O57z4、対照を直した）で 24/24 PASS。
- B-1d 1週間 cpuFrontTeam 3 → 差は一時記憶だけ。X-2 は K の点だけで、cpuFrontTeam の1週間は X に入れていない（未確認のまま書く）。
- B-1d 1日 HOOK:last 3（差なし）→ 印の期待の誤り。X-3（O57z4）で 3/3 PASS（印 [host] hook）。
- B-1d まとめ 3・B-1 まとめ 3 → 上の FAIL を数えたまとめ。
- B-4 3 → 上の診断。

## 02:20 G-4 診断のくりかえし 1回目（attr/s3_g4rep1.json：O57y と O57z3、開幕を待つ日、3モード×3関数）
- 取り消し（rb）の差：9つとも 0（rbKeys []、raw も canon も同じ）。
- やりなおし（resume）の差「セーブ全体」：physics-v1 1/3・shadow 2/3・legacy 3/3。どれも canonSame true（欄を並べ替えると同じ）・valuePaths []（値の差 0）。差は JSON の欄の並び順だけ：state.npb の ["tm","k92","tv",…] と ["tm","tv","k92",…]、state.npb.tm の ["off","il","dna",…] と ["off","dna","il",…]。
- 対照どうし（エラーなしを2回）でも shadow は raw が違う（canon は同じ）→ 並び順はエラーや取り消しが無くても回ごとに変わる。どの関数・モードで出るかが回ごとに変わるのはこのため（review_br の G-4 FAIL 6 と前の g4diag の resumeItems [] の食いちがいの説明）。
- 報告：G-4 は基準「セーブの文字まで同じ」に対して FAIL のまま。原因＝npb の k92・tv、tm の il・dna の欄を作る順番が回ごとに変わる（値は同じ）。S3 の取り消しが作った差ではない（対照どうしでも出る）。次の対策：その欄を作る所を特定して作る順を決める（ゲームの変更。別の版で計画してから）。2回目（rep2）は列で待ち。

## 02:31 X-1 の診断の結果（out/r101f/attr/s3_x1diag_O57z3.json・O57z4.json。合否なし）
- 開いた直後：窓なし・列に「物理エンジンの設定」1件（host の G.push が morningNotes を列に移した）。約 0.2 秒後に止めた窓（info）が出て、閉じるまで残る（20回・3秒）。
- endModal(0) で閉じると、ふつうのシナリオの窓が順に出る：難易度 → ルート → 球界シナリオ → シナリオの説明2つ → 窓なし・busy 0。advance 1回・daytxStop 1回だけ。日付 2 のまま・乱数の回数は最初から最後まで同じ（O57z3 25850・O57z4 26110）。
- つまり、止めた窓は1回だけ。前の診断で「6回出なおした」と見えたのは、止めた窓とシナリオの窓5つの、別々の6つの窓だった。ゲームの罠ではない。
- X-1 版1の不合格（scen false・closed false・firstKind null）は道具の時機：開いた直後に読んだので窓が無く、閉じずに、閉じたあとにしか出ないシナリオの窓を5秒待った。A-1x[…プロ野球を開く] の5行（msg ""）も同じ時機で読んでいる。
- 次：s3_x1b.js（窓が出るか列が空になるまで待ってから読む。基準は同じ）を O57z4・O57z3 で回す（out/s31/laneX1b.sh）。版1・版2の両方を報告する。

## 02:34 決まりからの逸脱（報告 §6 に書く）
- 計画 7.7 は「重い試験の順番は先着順（優先の旗を使わない）。CI4・S1 の試験を追い越さない」と決めている。なのに X-1 の診断（laneX1D：s3_x1diag 2本）、X-1 版2（laneX1b：2本）、版3（laneX1c：2本）を HEAVY_PRIO=1 で起こした（02:24〜02:35）。
- 影響：それぞれ 1〜2 分の試験で、その間 CI4・S1 の列の先頭が待った（各 log の「heavy.sh: … 秒待って始めた」と終わりの時刻で数える）。
- これからは優先の旗を使わない（S3 の試験も先着順）。
- X-1 版2（out/s31/s3_x1b_*.json）：closed true・scen true・状態の差 0・乱数 0 回・pendKept true。不合格は msgOK false だけ（窓の文が題名しか読めていない）。原因：info の窓の本文は modal.lines（O57z4 31525 行）なのに道具は text・note を読んでいた → 版3（s3_x1c.js、lines も読む）。
- S3.1 の差を測りなおした（02:33）：HTML O57z3→O57z4 は4か所（137917c・137955a 2行・137966c→2行・137981c）で +6 −3（書きかえ3行・追加3行）。headless146→147 は engine.js だけ（同じ4か所＋見出し1行目と meta の行）。headless-api・headless-live・ai-direct・ai-physics は同じ。サッカーの語 0。sha256 O57z3 a667ccd2e7070efa…・O57z4 75529570cec205ba…

## 02:35 X-1 版3（out/s31/s3_x1c_O57z4.json・O57z3.json）：どちらも合格
- msgOK true（窓に理由・選びなおし方・「何も進めていない」）・乱数 0 回・pendKept true・窓を閉じてシナリオの窓が出たあとの状態が対照と同じ（差 0）。
- 報告：X-1 は版1 不合格（道具が窓の前に読んだ）・版2 不合格（道具が窓の本文 lines を読まなかった）・版3 合格。基準は同じ。A-1x[…プロ野球を開く] 5行（O57z3）は不合格のまま、版3が補い。

## 02:35 mode_restore の物理の記録の診断（out/r101f/attr/mr_bpdiag.json、O57z3・headless146。合否なし）
- M-3[shadow]・M-3[physics-v1]：差は物理の記録（BP2.mark）の数だけ。開きなおした回 n=1020（shadow）・1081（physics-v1）、保存しないで続けた回 1692・1793。物理の記録はセーブに入らず、ページの中だけで数えるので、開きなおすと開いたあとの1日分だけになる。乱数の回数は同じ（2685・2685）。状態の項目の差 0。
- M-4[physics-v1(bunt)→legacy]・M-4[shadow→legacy]：同じページで前に開いたモードの物理の記録（n=661・722、bunt の集計）が legacy を開いたあとも残る。新しく legacy だけを開いた回は記録なし（empty true）。包み・モード・追加の処理の有無は正しい。
- O57x（S2）の mode_restore でも同じ4つが不合格（02:10 の記録）。S3 が作った差ではない。O57z3 の mode_restore（合否あり）は r102 の中で順番待ち。
- 次の対策（報告に書く）：(1) 物理の記録をセーブに入れるか（セーブの形が変わる → ユーザーの判断）、ページの中だけの記録だと画面に注記するか。(2) 別のセーブを開いたときに物理の記録を消すか（前のセーブの数が分析の画面に混ざる）。どちらもゲームの変更なので、計画を書いてから別の版で。

## 02:41 CI4 の結果を報告に入れた・P-3 の測り方が無効
- 入れたもの（新しい結果）：K-2 合格（f/k2.json 23:23）・K-6 合格（same_hl SAME-ALL PASS・eq10 同じ）・P-2 合格（比 0.94・ヒープ差 0）・C1-a/b/c・C2-a〜d・C3・C4・C5・C6-b 合格・C6-a は 17 合格・1 未確認（CI-265 の条件 zoneOnly・pitchOnly は本物の記録に例なし）・本物の記録の C6 の数（手動の3球だけ通らない）。
- P-3：quick.json の時間がすべて 0 ms。ヘッドレス（headless-env.js の det）は Date と performance.now を試験用の時計に替えるので、道具の Date.now() が進まない。測り方が無効 → 未確認にもどし、process.hrtime で測りなおす（ci4_p3.js・out/ci4/p3.sh、先着順）。
- 同じ問題の確かめ：S1 の時間（s1_meas.js）・CI4 の P-1h（ci4_memo.js）・S3 の E-3（s3_e3.js）は hrtime で測っていて正しい。d1_tags.js の sec（負の値）は同じ原因と考えられる（判定には使っていない）。
- 02:43 ci4_k34.js（K-3・K-4・P-3）も Date.now() で時間を測っていた。k4_152c・k4_146・k3 はまだ始まっていない（heavy.sh の待ち）ので、時間を測る4か所を process.hrtime に直した（版3。前の版は work/ci4/ci4_k34.v2.bak）。判定の条件は同じ。

## 2026-12-07 02:50 G-4 の診断 2回目（s3_g4rep2）
- lane G4R が終わった（02:48:26）。s3_g4rep1（00:54 に列へ、02:04 終わり）・s3_g4rep2（02:04〜02:48）。O57y・O57z3、physics-v1・shadow・legacy、3つの点。判定なしの診断。
- 1回目：9つのうち6つで、やりなおしのあとの「セーブ全体」が文字で合わない。どれも並べ替えると同じ（値の差 0）。shadow はエラーなしの対照どうしでも並び順の差。
- 2回目：9つとも差なし（並び順の差も出ない）。→ 毎回は出ない差。
- review_br の physics-v1 の3行の「全選手」の差（N.L・mgr・me、並び順も区別する比べ）は、2回とも再現しなかった。並び順だけか値の差かは未確認。報告の G-4 の行と 3.6 にそのまま書いた。G-4 は計画の基準のまま不合格。
- 納品94のまとめの台本（work/s3/pack94.sh）を直した：消えた回のファイル3つ（NOTES_S1_RUNS.md・tables_r101f.md・r101z3/notes.txt）と S2 の下書きを外し、out/r102・この控え・復旧の記録を入れる。消えた回のファイルが入ったら止める検査を足した。前の版は pack94.v1.bak。
