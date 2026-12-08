# CI4 本体A-5（直しの版）：計画

書いた時刻はファイルの保存の時刻を見ること。試験の基準は、試験を回す前にこのファイルに書いた（§2）。あとから基準を変えない。

## 0. 直すもの（どこから来たか）
- 本体A-4（O57zf6・headless152z）の試験 A4-T3(c)＝A3-T5c が不合格（`本体A-4/CI4_BODY_A4_PLAN.md` §6・`本体A-4/結果/t/judge_a4.txt`）。
  - `liveRestoreInning`（同じエンジンの中で、イニングの頭から作りなおす）のあと、試合采配の前にあった shadow の記録が 0 になる（前の版 headless152y は 3,730 球とも残った）。
  - 原因：本体A-4 の直し D1 で `liveExport` が `ci4m`（CI4 の記録の印。同じエンジンの中の巻きもどしだけに使う）を書き出さないようにした。`liveRestoreInning` は中で `liveExportInning` → `liveExport` を使うので、印の無い `base` で `liveResume` → `_restoreAll` → `CI4SH_API.rollback(null)` → 記録を空にする。
  - README（headless152z〜157 の 380 行）は「`liveResume`／`liveRestoreInning` で写しにもどしたときは、記録と要約も写しを取った時にもどる」と書いていて、コードが README と合っていない。
  - headless-live.js は headless153〜157 に同じ物が受け継がれている（headless157 の headless-live.js は headless152z とバイト単位で同じ）。だから headless153〜157 にも同じ後退がある。
- 本体A-4 の A4-T3b・A4-T6b の不合格は、道具の手順・数え方の誤りの疑い（§6 に書いた）。この版で道具を直して測りなおす（基準は本体A-4 の計画のまま）。
- 本体A-4 の A4-T10b（ブラウザの性能）の不合格は、ほかの重い試験が多いときの測り。この版で測りなおす（基準は本体A-4 の計画のまま）。

## 1. 直すこと（ヘッドレスの `headless-live.js` と `README.md` だけ。ゲームの HTML とエンジンは変えない）
- **E1**：`liveRestoreInning` だけ、作りなおしに使う `base` に、いまの試合采配の `base` の `ci4m`（試合采配を始めた時の印）を中で足してから `liveResume` を呼ぶ。
  - `liveExport`・`liveExportInning` の答え（外に出す物）には今までどおり `ci4m` を入れない（本体A-4 の A4-T2「書き出しが2回でバイト単位で同じ」を保つ）。
  - 印が無いとき（legacy・記録の無い試合采配）は何も足さない（今と同じ）。
- **E2**：README の 380 行に、`liveExportInning` の答えにも印を入れないことと、`liveRestoreInning` は同じエンジンの中のやり直しなので印を中で渡し、記録を残すことを書き足す。本体A-4〜headless157 では、このとき記録が空になっていたことも書く。
- 組み立て：headless158 ＝ headless157 の写しに E1・E2 を当てた物。ゲームの HTML は O57zg2 のまま（作りなおさない）。直しの台本 `道具/fix_a5.py`（置きかえは全部1回ずつ。1回でなければ止まる）。

## 2. 試験と合格の基準（この版で回す）
| 試験 | 何を見る | 合格の基準 |
|---|---|---|
| A5-T1 | 組み立て | headless157 と headless158 でちがうファイルは `headless-live.js` と `README.md` だけ（ほかはバイト単位で同じ。engine.js も同じ）。`headless-live.js` の差は `liveRestoreInning` の1行だけ |
| A5-T2 | E1 の効き目（A4-T3(c)） | `ci4_a3.js --parts t5,t5c`（本体A-3 の道具。本体A-4 と同じ引数）を headless158 で回す：A3-T5c が PASS で、その値（`before`・`after`〔total・kept・dropped・live・otherNew〕・`dup`・`done`・`liveGid`）が headless152y（本体A-4 の列の `a3_152y.json`）と全部同じ。A3-T5 のほかの項目の合否も headless152y と同じ。参考に headless157 でも回す（直す前に起きているか。判定に使わない） |
| A5-T3 | 書き出しに印が入らない | `ci4_a5.js --parts xi`：shadow で試合采配の途中に (1) `liveExport`、(2) `liveExportInning`、(3) `liveRestoreInning` のあとの `liveExport`・`liveExportInning` のどれの `base` にも `ci4m` の欄が無い。あわせて `ci4_a4.js --parts export` を headless158 で2回（別のプロセス）：2回の書き出しがバイト単位で同じで `ci4m` が無く、headless157 で同じく2回回した書き出しともバイト単位で同じ |
| A5-T4 | 本体A-4 の直しを壊していない | `ci4_a4.js --parts t3,t9b` を headless158 で：A4-T3a・A4-T9b(a)・A4-T9b(b) が PASS で、A4-T3a の `endHash` が headless157 で同じく回した値と同じ |
| A5-T5 | A4-T3b の測りなおし（道具の手順を直した） | `ci4_a5.js --parts t3b`：shadow で試合采配の途中に `liveExport` → `liveAbort` → 同じエンジンで `liveResume`：再開した直後の記録に、試合采配の前の試合の記録が無い（README のとおり記録は空から）・試合の終わりまで進められる。headless158 と headless157 で回し、どちらも合格（この直しは `liveRestoreInning` だけなので、この道の答えは変わらない見こみ。2つの版で `pre`・`total` と終わりの状態の hash が同じ） |
| A5-T6 | A4-T6b の測りなおし（道具の数え方を直した） | `ci4_a5.js --parts t6b`：本体A-4 の A4-T6b と同じ指示の送り方で、サインの指示の間にできた記録を「試合采配の試合の記録」（指示の間の記録にいちばん多く出る `gid`）だけで数える。基準は A4-T6b と同じ：cons ≥ 1、cons の球の記録は cons 1 で exc 無し、サインの指示の間にできた試合采配の試合の記録は全部 cons（区画 0 もふくむ）、reqN の増え＝cons でも manual でもなく要求のある球の数、申告敬遠があれば manual ≥ 1。headless158 で判定し、headless157 の値も並べる（manual＋cons の和が同じ） |
| A5-T7 | ほかを変えていない | `same_hl.js ../headless158 ../headless157` が SAME-ALL PASS。`ci4_quick`・`ci4_fix2`・`ci4_memo`・`ci4_own2`（第3段.2 の列と同じ引数）の合否が headless157（第3段.2 の列の出力）と同じ・quick のちがう所 0（ms を除く） |
| A5-T8 | 試合の結果を変えていない | `liveRestoreInning`（rng same）で試合を終えたあとのセーブ（`saveText` の hash）が headless157 と headless158 で同じ（CI4 の記録はセーブに入らないので、印を渡してもセーブは変わらない見こみ）。`ci4_a5.js --parts ri` で出す |
| A5-T9 | 本体A-4 の A4-T10b の測りなおし（ブラウザ） | 本体A-4 の計画 §5 と同じ測り方・同じ予算（`browser_perf.js` 3回 × O57ze7・O57zf6 legacy・O57zf6 shadow・O57ze7 の2つ目を6周、周ごとに順をずらす。`browser_perf_gc.js` も同じ）。ほかの重い試験が少ないとき（heavy.sh の同時の数を記録する）に回す。判定は本体A-4 の A4-T10b と同じ。この版の HTML は O57zg2 のまま変えていないので、これは本体A-4 の不合格の測りなおし |
| A5-T10 | 回帰 | ゲームの HTML は変えていない（O57zg2 のまま）。ヘッドレスは A5-T7 の same_hl（2004 巨人・2011 日本ハムの1シーズン）と A5-T2〜T8 で見る。全体の回帰試験（HTML）は第3段.2 の S32-T10 で受ける（同じ HTML） |
| A5-T11 | 独立した審査 | 作った本人でない審査役が、差分・計画・試験の出力だけで ship／fix を出す |

## 3. 手順
1. この計画を書く（いまここ）。
2. 道具 `道具/fix_a5.py`・`道具/ci4_a5.js`・`道具/a5_lane.sh`・`道具/judge_a5.py` を書き、試しに1回だけ道具の動きを確かめる（判定には使わない）。
3. headless158 を組み立てる（A5-T1）。
4. 列を回す（heavy.sh で1つずつ）。判定の台本で判定する。
5. 独立した審査、報告。

## 4. 危ないところ
- 印を足すと、`liveRestoreInning` のあとの試合采配の `base` に印が入る。そのあとの `liveExport` が印を外すこと（A5-T3 (3)）を確かめる。
- 印は試合采配を始めた時のもの。`liveRestoreInning` を2回以上続けても、同じ印（試合采配を始めた時）にもどる。A3-T5c はこの道の1回だけを見る。
- headless153〜157 を使う人には、この後退を報告に書く（`liveRestoreInning` のあと shadow の記録が空になる。試合・セーブ・乱数は変わらない）。

## 5. ここまでに起きたこと
- 道具の試し（判定に使わない）：`ci4_a5.js` を headless157 で1回（`out/ci4a5/try/`）。A5-T3・A5-T5・A5-T6 が PASS の形、A5-T8 が出ることを確かめた。
- A5-T1（組み立て）：headless157 と headless158 でちがうファイルは `README.md` と `headless-live.js` だけ（`out/ci4a5/a5t1_files.txt`）。`headless-live.js` の差は 175 行の1行だけ（`liveRestoreInning` に E1 の1文とコメントを足した。`a5t1_live.diff`）。
- 試験の列 `a5_lane.sh` の1回目（01:01:51）は、最初の入力の確かめ（`inputs_protect.js check`）で止まった（`out/ci4a5/a5_lane_inputsfail.out`）。原因は、ディスクを空けるために私が gzip で圧縮した r98 のセーブ3つ（`r46.save.json`・`r47.save.json`・`r48_old.save.json`）が、守っている入力の一覧に入っていたこと（第3段.2 の計画 §5 で「回帰試験の比べと納品の台本はこれらを読まない」と書いたが、入力の確かめは読む）。gunzip で元にもどし、確かめが「41 件・不合格 0」になってから、列を同じ台本で始めなおした（01:02:24）。基準・台本は変えていない。
- 本体A-4 の審査（A4-T12）が「`liveRestoreInning` のあとの `liveAbort` でも記録が空になる道がある」とコードを読んで書いたので、**合格の基準の外の追加の確かめ A5-X1** を足した（`道具/ci4_a5x.js`・`道具/a5x_lane.sh`。§2 の表と基準は変えていない）。手順：shadow で1日進めたあと、試合采配を始めて5回まで進め、`liveRestoreInning`（2回の表・rng same）→ 命令 20 → `liveAbort`。記録と要約が `liveStart` の前と JSON で同じかを見る。
  - headless158：**PASS**。前 3,730 球。やり直しの直前 3,814 → 直後 3,785 → 命令 20 のあと 3,845。`liveAbort` のあと 3,730 球で、記録と要約の hash が前と同じ（77934452298c84f6・f36c656fecda5803）。
  - headless157（直す前。参考）：**FAIL**。やり直しの直後 55 球（試合采配の前の 3,730 球が消えた）→ 命令 20 のあと 115。`liveAbort` のあと **0 球**。審査役がコードを読んで書いた道（`liveAbort` でも空になる）が、本当に起きることを確かめた。直した 158 では起きない。

## 6. A5-T9 の静かな時間の測りなおし（観察。結果を見る前に書いた。もとの判定 A5-T9 は FAIL のまま残し、この測りなおしの判定は別の行として書く）
- わけ：A5-T9 の legacy の予算は、ほかの重い試験が 3〜13 本（heavy.sh の数）重なった中で測り、同じ版どうし（O57ze7 の2つ目）も5項目で予算の外だった（報告 §3.1）。第3段.4 の S34-T6 と同じく、静かな時間で測りなおして、版の差か測りの幅かを見る。
- やり方：`道具/a5_quiet.sh`（第3段.4 の `s34_quiet.sh` の写し。heavy.sh の予算の印を2つ置いて新しい重い試験を始めさせず、いま動いている重い試験とブラウザが 0 になるのを待つ。待つのは最大 3 時間。静かにならなければ印を消して heavy.sh を通して回し、重なった数を書く）。静かな時間に `browser_perf.js`（3回）を O57ze7・O57zf6 legacy・O57zf6 shadow・O57ze7 の2つ目で6周、周ごとに順を1つずらす（`a5_b.sh` と同じ HTML・同じセーブ・同じ並べ方）。入力の sha256 を前後に書く。出力は `out/ci4a5/q`・`out/ci4a5/q.out`。
- GC のあとのヒープ（`browser_perf_gc.js`）は回さない（A5-T9 で合格し、静かな時間を短くするため）。
- 判定：`道具/judge_a5_t9q.py`（`judge_a5.py` の A5-T9 の browser_perf の部分の写し。予算は A5-T9＝A4-T10b と同じ）。項目ごとに、O57zf6 が予算の内なら「予算の内」。外で、同じ版どうしが内なら「版による差が残る」。両方外なら「測りの幅が予算より大きい（未確認）」。静かな時間にならなかった（待ちのあとにほかが 0 でない、または1回でも始めか終わりにほかが 0 でない）ときは「未確認」。shadow の1フレームの間隔 ≦ legacy×1.10 も同じく書く。
- この測りなおしの判定がどうでも、もとの A5-T9 の FAIL は消さない。報告には両方を分けて書く。
- 結果（回したあとで書いた。基準は上のまま）：`結果/judge_a5_t9q.txt`。静かな時間（701 秒待ち、24 回とも始めと終わりにほかの試験 0、入力の sha256 は前後で同じ）。legacy の予算は、起動・1日・1フレーム・ヒープが「予算の内」、**読みこみとセーブが「測りの幅が予算より大きい（未確認）」**（O57zf6 も同じ版どうしも予算の外）。shadow の1フレームの間隔 33.3ms ≦ legacy 33.3ms×1.10。もとの A5-T9 の FAIL は消さない。報告 §3.1。

## 7. 審査 A5-T11 のあとの訂正（書き方だけ。基準は変えない。上の試験の前の文は消さずに残す）
- §1 E1 の「印が無いとき（legacy・記録の無い試合采配）は何も足さない」は、legacy については誤り。印は試合采配の写し（`bp4TxSnap`）に legacy でも付くので、legacy の試合采配でも E1 は印を渡す（審査の軽1）。「いまの試合采配の `base` に印が無いときは何も足さない」が正しい。legacy での `liveRestoreInning` は試していない（報告 §3.5）。
- §5 の「道具の試し（判定に使わない）：`ci4_a5.js` を headless157 で1回」は、列の始め（01:02:24）より前に終えたのではなく、01:12:19 まで列の1つ目と重なって動いていた（審査の軽8）。
