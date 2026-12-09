# PRG-2.5（O57zh4h）組み立ての前の審査 2

- 審査役：文面と道具を作った本人ではない 1 人。ほかの審査役とは相談していない。
- 対象の版：git の commit **f3f268a**（/home/user/fastapi）。
  - 審査の途中で HEAD が 56e6d1e（列の台本）、4275212（計画書に追記 5 を入れた・試しの単体の結果の写し）と進んだ。f3f268a と 4275212 のあいだでは、辞書・モジュール・主張の表・prg2_unit.js・prg2_g3.js・prg2_judge4.py は変わっていない（`git diff --stat f3f268a 4275212` で確かめた。変わったのは計画書・unit_g4.json/.log・prg2f の列の台本 7 本）。追記 5 の本文は、E と比べるために 4275212 の計画書で読んだ。
  - 試しの組み立て 2 のモジュール（`scratchpad/work/try_h_gate4/tm_O53_99_zzci4r.js`、PRG2_DICT prg2-d2.7、登録 1,464・意味コード 459）を入れた写しのヘッドレス `scratchpad/work/try_ctrl/headless172hx_g4` で、表示の層の関数を合成した 1 行で呼んで確かめた。試合・乱数・セーブには触っていない。1035（`scratchpad/headless172g/engine.js`）は読んだだけ。
- 確かめに使った台本（どれも作業場所 `scratchpad/work/review2/`。node の台本は最後に process.exit する。重い処理は heavy.sh の hl の鍵で 1 つずつ回した）：
  - `chk.js`：A・B の文面が、どのカウント・形で選ばれるか（prg2Atoms・prg2Facts・prg2RowSlots・prg2Reason・prg2TplFb）。
  - `chk2.js`：追記 4 の旗（notPF・notPF2・notPFany・miss2）を持つ文面のある 42 規則で、旗が働く 4 つの形（pF・pF2・pFany・前の 2 行が外れでない形）×11 カウントのとき、候補が残るか、記録の文にもどるか。
  - `chk3.js`：PRG2_SKIP_TPL の文面を持つ規則で、記録の文にもどるか。
  - `chk4.js`：前の球・前の前の球・打席の流れを読む条件（PRG2_LAST_CONDS・PRG2_LAST_V・PRG2_LAST_ANY）を要件に持つ規則の既存の文面と、旗の有無。
  - `chk5.js`・`chk5b.js`：審査 1 回目の重 1 の表の形を回しなおした。
  - `f46d.js`（＋`f46d_src.txt`・`f46d_src2.txt`）：f3f268a の prg2_unit.js の F46D の「行の動き（beh）」の部分を、そのまま抜き出して回した（src2 は選ばれた文面も書き出すよう 1 行足した写し。判定の式は同じ）。
  - `rules.js`・`condexpr.py`・`fv_line.js`：FINAL_RULES・目的の値の式を engine.js から抜き出した。

## 読んだ物

1. 計画 CI4_PRG2_PLAN.md の §10 D46（722 行〜）と追記 1〜4（f3f268a）。追記 5 の下書き `scratchpad/work/d46a4/plan_add5.md` と、4275212 の計画書の追記 5 の本文。§1 の厳守事項の表。
2. 審査 1 回目 `review_1.md`（判定 fix・重 1 中 3 軽 11〔軽は 15 まで番号〕）。
3. 辞書/新6/文面_D46.tsv（103 行）と上書き_D46.tsv（43 行）。
4. 試しの組み立て_2/（build.json：登録 1,464・意味コード 459・門 版9 の g5 119・g6 33・g7 8、新6 で門に落ちたのは R.tan_finish/314〔版4(12)〕だけ）。
5. 試しの組み立てのモジュール（prg2Reason・prg2Index・prg2TplFb・PRG2_TPL_FB・PRG2_SKIP_TPL・PRG2_LAST_CONDS・PRG2_LAST_V・PRG2_LAST_ANY・lastForced・lastForced2・PRG2_PREV_WORDS）。
6. engine.js の FINAL_RULES・finalFacts・finalFeatureValues・FINAL_VALUE・finalEvidence・finalRank・finalEligible・finalNegotiate・finalMark・finalSetup・finalCommit・leadObservations（読むだけ）。結果/prg2_review/主張の表_O57zh4h/ の 1035の条件の式.txt・規則の条件.tsv。
7. 主張の表 結果/prg2_O57zh4h/主張の表.tsv（1,440 行）、道具/prg2f の prg2_claims.py・prg2_claims_merge.py・prg2_judge4.py（P5C）・prg2_season.js・prg2_g3.js・prg2_condepth.py・prg2_unit.js（F46D・G1・G2・G3）。
8. 試しの単体の結果 `scratchpad/out/prg2/d46a4/unit_g4.json`・`unit_g4.log`（4275212 で入った 結果/…/試しの単体/ の写しと同じ中身。cmp で確かめた）。
9. 審査の途中に届いた取りまとめ役のメッセージ（G3 の試しの数・F46D は読みの直しの前の道具で回った・直したあとの試しで 9 形・9 合格）。F46D は下の D のとおり自分で回して確かめた。

## 判定：**fix**（直してから組み立てる）

理由：追記 4 の旗（notPF など）と PRG2_SKIP_TPL で「外した」既存の文面が、候補が無くなる形では記録の文としてそのまま画面にもどる（重 1）。もどる規則は 35（ほかに SKIP の 2 規則）で、G3・P5・P5C・F46D のどれも数えない。そのため、追記 3 の「線の種類で支えが無い物は…全部 0 にした」と、追記 5 の「G3 の残りは見込みの 4 規則だけ（ほかの規則は 0）」は、道具が数える範囲の中でだけ成り立つ。あわせて、主張の表と判定の線の語が「続き」「続いた」を取りこぼしていて、支えなしの「続いている」主張が線の外にある（重 2）。

## 数

| 重さ | 数 |
|---|---|
| 重 | 2 |
| 中 | 4 |
| 軽 | 3 |

| # | 題名 |
|---|---|
| 重 1 | 旗と PRG2_SKIP_TPL で外した既存の文面が、候補の無い形で記録の文として画面にもどる（35 規則＋SKIP の 2 規則）。G3・P5・P5C・F46D は数えない |
| 重 2 | 主張の表と判定の線の語が「続き」「続いた」を取りこぼし、支えなしの「続いている」主張（HID-02・YAN-10・POWER-05-1〜5）と未審査の XRECV-08-1〜3 が線に入らない |
| 中 3 | 追記 5 の「G3 が FAIL のまま組み立てる」扱いが、計画 D46 の「組み立ての前に U（G2・G3）を回して bad 0 を確かめる」と合わない |
| 中 4 | 前の球・前の前の球・打席の流れを読む規則の既存の文面のうち、線の語を持たずに観測や流れを言う物に旗が無い（旗の無い物 101 件。未審査） |
| 中 5 | R.high_to_low/331・/333・/334（と追記 3 の R.outside_to_inside/335）の「〜ので」が、1035 が読まないカウントを理由にしている |
| 中 6 | R.pitch_new_reliever_unknown/313〜/318 の「制球しやすい」は、目的 probe（ゾーンの中か・資料の少なさ）に支えが無い |
| 軽 7 | fork_to_fast・slider_to_fast・curve_to_fast の「押して」「力勝負」「球速のある」は、規則の差に支えの無い語の差（同じ目的 fast の文が 3 規則に 5 本ずつ） |
| 軽 8 | R.tsu_secondary_setup/322（behind・forbids two）は出ない文面（条件 adapted は 2 ストライクでしか立たない） |
| 軽 9 | 主張の表の「直し（追記 4・5）」の欄が 140 行で、ブリーフの 101 行と合わない。POWER-05-1〜5・XSAFE-05-1・-3 は除外 notPFany があるのに欄が空 |

## 指摘

### 重 1：旗と PRG2_SKIP_TPL で外した既存の文面が、候補の無い形で記録の文として画面にもどる（35 規則＋SKIP の 2 規則）。G3・P5・P5C・F46D は数えない

- 場所：モジュールの `prg2Reason`。候補が 0 になると `{ why: 'skip', text: orig }` を返し、画面には記録の文（1035 が選んだ既存の文面そのもの）が出る。旗は `PRG2_TPL_FB`（notPF・notPF2・notPFany・miss2。追記 4）、全部の行で外すのは `PRG2_SKIP_TPL`（追記 4 の 11 件）。
- 確かめ方：`chk2.js` で、旗のある文面を持つ 42 規則それぞれについて、行の原子をカウント・打席の何球目・捕手の型だけにした合成の行（前の行・前の前の行の実投球と指定の球の印、pFany、pM を手で与える）で prg2Reason を select で呼んだ。旗が働く形で 11 カウントのどれでも候補が 0 になり、記録の文にもどった規則は 35。候補が残ったのは追記 5 で代わりの文面 /331〜/335 を足した 7 規則（fast_to_fork・fork_to_fast・slider_to_fast・curve_to_fast・fast_to_change・inside_to_outside・high_to_low）だけ。もどった 35 規則の新しい文面とむすんだ意味の文面は、全部「前の球を言う文面」（lastDep・lastForced2 で外れる）か 0 本なので、走者・点差の原子を立てなかったことで多めに出た結果ではない（規則ごとの requires を chk2.json で見た）。
  - notPF（前の行が指定の球の形 pF で、11 カウント全部）：late_swing（REACT-01）・foul_timing（REACT-03）・whiff_repeat（REACT-04）・take_edge（REACT-05）・hard_foul（REACT-06）・repeat_effective（PAIR-08）・low_to_high（HEIGHT-02）・speed_gap（SPEED-01、条件 last）・ish_recovery（ISH-03）・abe_whiff（ABE-04）・tan_repeat（TAN-03）・fur_newobs（FUR-04）・joh_miss（JOH-05）・hid_repeat（HID-05）・ito_repeat（ITO-01）・seq_vertical_same_speed（XSEQ-02、last）・seq_horizontal_same_height（XSEQ-03、last）・seq_break_direction_reverse（XSEQ-04、last）・seq_same_pitch_new_height（XSEQ-05、last）・seq_same_zone_new_shape（XSEQ-06、last）・seq_setup_failed_location（XSEQ-09）・react_check_swing（XREACT-09）・tan_missed_setup_abort（TAN-13）・nis_route_miss_dependency（NIS-14）、command_pitch_bad（COMMAND-03。0-1・1-1 だけ）。
  - notPF2（pF と、前の前の行が指定の球の形 pF2）：command_recover（COMMAND-05）・fast_to_slider（PAIR-03）・side_repeat（SIDE-06）・react_take_close_twice（XREACT-05）・ito_reuse_location_change（ITO-13）・sat_disconfirm_chase（SAT-13）。
  - notPFany（pF・pF2・この打席の前の行に指定の球がある形 pFany）：power_repeat（POWER-05）・safe_avoid_hot_repeat（XSAFE-05）・tan_repeat_break_cycle（TAN-12）。
  - miss2（前の 2 行がどちらも外れ、でない形）：command_bad（COMMAND-02「要求位置からのズレが続いている」）。前の行が外れた形では R.command_bad/21 が選ばれ、外れていない形でもどる。
  - 旗のある既存の文面 143 件のうち、もどる規則にある物が 108 件（「直し」の欄がある 136 件のうち 101 件）、候補が残る 7 規則にある物が 35 件。
  - `chk3.js`：PRG2_SKIP_TPL の prior_take（HISTORY-03-1〜5）と pitch_stamina_vs_quality（XPITCH-09-1〜3）は、規則が立てば全部の行で記録の文にもどる（新しい文面 0）。XREACT-08 の規則（softContact＝l.k が inplay）は打席が終わる球なので、finalSetup で h.last が消え、立たない。
  - `f46d.js`（src2）：tan_repeat_break_cycle は pF2・pFany の形で S.tan_cycle/1 が lastForced2 で外れ、選ばれたのは TAN-12（ok＝false、記録の文）。F46D はこれを合格に数える（合格の式が「lastForced2 が数えられ、選ばれた物が前の球を言う新しい文面でない」だけ）。
- 1035 で起こるか（読むだけ）：finalMark は指定の球（d.source==='M'）で h.last・h.prev・h.repeat を書きかえず、finalCommit も `!forced` のときだけ h.count などを書く。指定の球の次の球で、前の球を読む条件の規則が立つと、上の形になる。実際の試合でどれだけ起こるかは**未確認**（シーズンを回していない。prg2_season.js の lfRec2〔前の球を読む条件の規則で、前の球が指定の球の行の記録の文〕が近い数だが、判定では参考の数）。
- どの試験も数えない：
  - G3（prg2_g3.js）の bad は P5 の線の語と表（p1〜p12・e・eSide・hW など）に当たる主張だけを数える。REACT-01「直前の速球に振り遅れた」のような主張は線の語を持たないので、もどっても bad にならない。unit_g4 の G3 の bad 1,881,856 が「見込みの 4 規則だけ」になったのはこのため。
  - P5C は主張の表の「支える物」の欄を見る。旗のある 140 行の欄には「追記 4 の表示の層の除外 notPF: true で、1035 が読んだ行と表示の行が同じ行だけ出す」とあり、支えありに数える。
  - G1：追記 5 の試験の道具の直しで「規則の既存の文面が全部 notPF・notPF2・notPFany か PRG2_SKIP_TPL の時は、追記 4 の設計どおり記録の文にもどる（skip）ことを見る」とした。もどることを期待にしている。
- 計画と合わない所：D46 の直しの決まり「どれも表示の候補から外すだけで、外したあと記録の文にもどる形が無いことを G3 で見る」（737 行）、線「支える物が無い文面＝0（ある時は表示の候補から外すか、照らしを足すまで組み立てない）」（765 行）、追記 3「線の種類…で支えが無い物は、追記 4 の照らし（notPF など）と PRG2_SKIP_TPL で全部 0 にした」（814 行）。審査 1 回目の重 1 と同じ型が、追記 4 の旗で別の 35 規則に広がった。
- 直し案：
  1. G3（G3_SRC）と季節の P5 に、「PRG2_TPL_FB の旗か PRG2_SKIP_TPL で外れる文面が、記録の文として出た形」を bad に数える線を足す（P5_EXCL・P5_REC を旗と SKIP の表から作る。厳しくする向き）。G1 の「設計どおりもどる」の期待は、その形を数えて報告に出す形にする。F46D の合格の式に「選ばれた物が記録の文でない（ok が真）」を足す。
  2. 条件 last でない 29 規則（と HISTORY-03・XPITCH-09 の 2 規則）は、7 規則と同じく前の球を言わない代わりの文面をカウントの原子で足す。門 版4(12)（規則・段ごと 6 まで）に当たる規則（seq_same_pitch_new_height・seq_vertical_same_speed は新しい文面がすでに 6 本）は先に数を見る。
  3. 条件 last の 6 規則（speed_gap と XSEQ の 5 規則。tan_height は G1 の照らしで同じ形）は、lastOnly で新しい文面が出ないので代わりの文面では覆えない。「前の球を言わない文面には lastOnly を効かせない」か「候補が無い時は記録の文でなく理由を出さない」などの設計を、組み立ての前に決める（PRG-2.6 にまわすなら、規則・形・数を全部報告に書き、追記 3 の「全部 0」の書き方を直す）。

### 重 2：主張の表と判定の線の語が「続き」「続いた」を取りこぼし、支えなしの「続いている」主張（HID-02・YAN-10・POWER-05-1〜5）と未審査の XRECV-08-1〜3 が線に入らない

- 場所：道具/prg2f/prg2_claims.py 21 行（「前の前の球・続いている」の語 `続いて|続け|続く|連続|継続|重ね|二球|2球|2球続|もう一球|同じ球を`）と prg2_judge4.py 719 行の CL_LINE（同じ語）。「続き」（連用形）・「続いた」（過去形）に当たらない。
- 確かめ方：主張の表.tsv の「文」に、この語の表で当たらず、欄「線のある種類」も空の行を python で探した。
  - HID-02「ボールが続き制球を立て直す球を選ぶ」：審査役の判定は支えなし（wild はズレの指数平均で、ボールの続きを言わない）。
  - YAN-10「強い打球が続き打球目標を変更する」：支えなし（hardContact は l 1 球）。条件 hardContact は h.last を読むが、旗も無い。
  - POWER-05-1〜5「同じ軌道が続き長打リスクが上がったと推定」：支えなし（h.repeat は指定の球で切れない・「軌道」は球種だけ）。
  - XRECV-08-1〜3「これまでの球審傾向と異なる判定が続いた」：審査役の判定が空（未審査）。
  - どれも P5C では「線なしの未確認」に入り、線（支えなし 0）にかからない。SAT-13「反応が続いたため」も同じく語に当たらないが、欄「線のある種類」は空・直しは notPF2（重 1 で記録の文にもどる）。
- 計画と合わない所：D46 の線は「続いている」の主張で支えが無い文面＝0。
- 直し案：両方の道具の語に `続き|続いた|続かな` を足す（厳しくする向き）。HID-02・YAN-10・POWER-05 は照らしを足すか表示から外す。ただし hid_wild・yan_adjust は既存の文面が 1 本で新しい文面も無いので、外すと重 1 と同じく記録の文にもどる。代わりの文面と組みで直す。XRECV-08 は審査役が答える。

### 中 3：追記 5 の「G3 が FAIL のまま組み立てる」扱いが、計画 D46 の「組み立ての前に U（G2・G3）を回して bad 0 を確かめる」と合わない

- 場所：計画 D46「組み立ての前の審査」の項（781 行）「fix なら直してから組み立てる。組み立ての前に試しの組み立てで U（G2・G3 をふくむ）を回し、bad 0 を確かめる（D45 の追記 2 の見落としをくりかえさない）」。追記 5「G3 は FAIL の見込みで、U も FAIL になる。線はゆるめず、notPF も外さない」。
- 確かめ方：unit_g4.json を読んだ。G3_fallback_sweep は calls 270,986,120・bad 1,881,856（＝badForced）・skip 77,402,432・selBad 3,174,680（参考）・forcedOnly 174,720。規則ごとの bad は取りまとめ役の知らせと追記 5 の数（tan_finish 43,264・tan_height 262,656・seq_vertical_same_speed 787,968・seq_horizontal_same_height 787,968）と合う。単体は 41/43 合格で、落ちたのは F46D と G3。
- 読み：線（bad＝0）をゆるめず、notPF も外さず、残りを報告に書く扱いは、厳守事項と「線は変えない」には合う（隠していない）。けれども計画は組み立ての**前に** bad 0 を確かめると決めていて、FAIL の見込みのまま組み立てに進むのは、その段を飛ばすことになる。そのうえ重 1 のとおり、G3 の「ほかの規則は 0」は道具の語の範囲の 0 で、もどる形はほかにもある。
- 直し案：重 1 の 1 で G3 の数える範囲を広げてから、bad 0 を確かめて組み立てる。どうしても FAIL のまま組み立てるなら、それは計画の段を変えることなので、ユーザーの判断を仰いで計画書に書く（取りまとめ役の判断だけで進めない）。

### 中 4：前の球・前の前の球・打席の流れを読む規則の既存の文面のうち、線の語を持たずに観測や流れを言う物に旗が無い（旗の無い物 101 件。未審査）

- 場所：PRG2_TPL_FB（追記 4）。旗は主張の表で線の種類に入った文面にだけ付けた。
- 確かめ方：`chk4.js`。PRG2_LAST_CONDS（l 37・v 13・any 4 条件）を要件に持つ規則の既存の文面 265 件のうち、旗も SKIP も無い物が 101 件。主張の表で見ると、多くは「審査役の判定」が空。
  - v・any（h.prev・h.repeat・h.cycle）を読み、流れを言う物の例：XSEQ-07-1〜3「球種の交互使用が予測されやすくなった可能性」（cycle）、ITO-12「ここまで通用した球でも読まれる危険が増えた」（repeated・adapted）、ITO-09「同球種の予測リスクが高まり」（repeated）、HID-10「制球回復の観測を受けて」・HID-11「投手の制球が戻りつつある」（recovery）、XREACT-06-1〜3「ゾーン外への反応が確認できた」（chaseRecovered）、ITO-07「相手の対応が改善したため反復を止める」（adapted）。追記 4 は recovery・chaseRecovered・cycle・repeated を読む文面のうち COMMAND-05・SAT-13・TAN-12・POWER-05・XSAFE-05 にだけ旗を付けた。
  - l（h.last）を読み、前の球の結果を言う物の例：XREACT-07-1〜3「空振りは奪ったが要求と実投球が異なった」、XREACT-01-1〜3「引っ張り側へのファウルから」、XREACT-04-1〜3「甘めの球を見送った反応」、SAT-15「見逃しただけで」、ITO-02「空振りを奪った球」。
  - 追記 5 の F46D の行の動きで、tan_deception は S.tan_deceive/3 が外れたあと TAN-06「球種予測の偏りを崩す候補を選ぶ」（repeated。旗なし・未審査）が選ばれた。
- 読み：これらは「前の球」「続いて」の語が無いので線の種類に入っていない。指定の球のあとでは、1035 が読んだ球（指定でない最後の球）と、画面の前の行（指定の球）が別の球になり、読者には前の行のことと読める物がある。どれが線の種類かは読み方の判断で、**未確認**（101 件の全部を審査してはいない）。
- 直し案：主張の表の審査を、「前の球を読む条件の規則の既存の文面」全部に広げる（語でなく条件で選ぶ）。旗を足すときは、重 1 のとおり代わりの文面と組みで足す。

### 中 5：R.high_to_low/331・/333・/334（と追記 3 の R.outside_to_inside/335）の「〜ので」が、1035 が読まないカウントを理由にしている

- 場所：辞書/新6/文面_D46.tsv。/331「ストライクが先行しているので、ここは低めを突いて打ち取りにいく」、/333「{count}の平行カウントなので、ここは低めを狙っていく」、/334「{count}と追い込んでいるので、低めを突いて勝負を決めにいく」。追記 3 の R.outside_to_inside/335「フルカウントになったので、内角のコースを選んで…」も同じ型（A の外。参考）。
- 確かめ方：FINAL_RULES の high_to_low は条件 prevHigh・目的 low（FINAL_VALUE は v=>v.low、low＝finalLow(z)）。outside_to_inside は条件 prevOuter・目的 inner。どちらもカウントを読まない。requires ahead・cnt=1-1・cnt=2-2 は「いまのカウントがそうだ」という事実は支えるが、「だから低め」という理由は支えない。辞書の「ので」の文面 22 本のうち、ほかの物（tan_finish/311 の「追い込んだので」〔reached は s===2〕、abe_lead/312 の「リードがあるので」〔big〕、setup_fast の「主武器がストレート以外の球なので」〔finishSlow〕など）は条件が理由を支える。chk2 で、これらの文面は指定の球のあとだけでなく、ふつうの行でも候補になる（例：fork_to_fast は pFany の形の 0-2 で /331 が選ばれた）。
- 厳守事項 2（実際の配球判断と一致する理由のみ）に当たる。high_to_low は重複の門（inside_to_outside と Jaccard）を通すために「〜ので」の形にしたと追記 5 にある。
- 直し案：「ので」をやめ、時を言う形にする（例：/331「ストライクが先行しているこの場面で、低めを突いて打ち取りにいく」、/333「{count}の平行カウントで、低めを突いていく」、/334「{count}と追い込んだところで、低めを突いて勝負を決めにいく」）。重複の門に当たるなら、低めの語の側（「低めいっぱいを突いて」など、目的 low の範囲の中の言い方）で差をつける。

### 中 6：R.pitch_new_reliever_unknown/313〜/318 の「制球しやすい」は、目的 probe（ゾーンの中か・資料の少なさ）に支えが無い

- 場所：辞書/新6/文面_D46.tsv の /313〜/318「救援の投手が制球しやすい{pitch}を…」。/313〜/315 は審査 1 回目の軽 11 の直し案で、この形にそろえた（1 回目の審査役の案が持ちこんだ語）。1035 の既存の文面 XPITCH-10-1〜3 も「制球しやすい{pitch}から状態を確認する」で、主張の表は支えあり（支える物は relFirst・reliever・sparse・目的 probe）としている。
- 確かめ方：pitch_new_reliever_unknown は条件 reliever・sparse、目的 probe。finalFeatureValues の probe は `clamp((ins?.9:.32)/(1+.14*e[3]),0,1)`、ins＝z<9（要求のコースがゾーンの中）、e＝st.est[id]＝leadObservations の返り値で、e[3]＝`p+.38*t+pn*.55+tn*.28`（そのコースと球種の観測の重み＝資料の量）。投手がその球種を制球しやすいか（制球の値）は式に無い。
- 「救援の投手」は条件 reliever（st.F.pit!==st.F.starter）で支えがある（線の種類「投手交代」の語）。支えが無いのは線の種類でない「制球しやすい」。
- 直し案：目的 probe のとおり言う（例：「救援の投手に、ゾーンの中へ{pitch}を要求して反応を確かめる」）。「資料がまだ少ない」を言うなら sparse（h.n<5＝この打者への球数）で、観測の語の線にかかるので支える物を書く。XPITCH-10 は既存の文面で直せないので、主張の表の判定を見なおして、報告に書く。

### 軽 7：fork_to_fast・slider_to_fast・curve_to_fast の「押して」「力勝負」「球速のある」は、規則の差に支えの無い語の差（同じ目的 fast の文が 3 規則に 5 本ずつ）

- 場所：R.fork_to_fast/331〜/335「直球で押して」、R.slider_to_fast/331〜/335「直球で力勝負を挑む」、R.curve_to_fast/331〜/335「球速のある直球を選んで」。
- 確かめ方：3 規則とも目的は fast（t==='st'）だけで、ちがうのは条件（lastFork・lastSlider・lastCurve＝前の球）。文は前の球を言わないので、同じカウントで同じことを言う。語の差は重複の門（Jaccard 0.75）を通すための言いかえに近い。どれも事実に反してはいない（「力勝負」「押して」は直球を選ぶことの言いかえ）。
- 直し案：登録数・新しい文面の数とは分けて「代わりの文面」として数えて報告する（追記 5 は G2 の 8 件についてそう書いているので、37 件にも同じことを書く）。語の差を残すなら、規則の差（前の球）を言わずに説明できる差にする。

### 軽 8：R.tsu_secondary_setup/322（behind・forbids two）は出ない文面（条件 adapted は 2 ストライクでしか立たない）

- 場所：辞書/新6（追記 4 の /321〜/323）。
- 確かめ方：adapted＝`!!v&&v.t===l.t&&(v.k が swing か strike)&&(l.k が foul か inplay)`。v でストライクが 1 つ増え、l はファウル（打球なら打席が終わり、finalSetup で h.last が消える）なので、立つのは 2 ストライクのときだけ。behind かつ two でない行は無い。2 ストライクは /321（ahead＝0-2・1-2）・/323（2-2）・/324（3-2）が覆うので、穴にはならない（chk.js で 3-2→/324 を確かめた）。
- 直し案：/322 を辞書から外す（登録数が 1 減る）か、出ない文面として報告に書く。

### 軽 9：主張の表の「直し（追記 4・5）」の欄が 140 行で、ブリーフの 101 行と合わない。POWER-05-1〜5・XSAFE-05-1・-3 は除外 notPFany があるのに欄が空

- 確かめ方：主張の表.tsv で欄が空でない行を数えた。追記 4 の notPF 110・notPF2 20・miss2 5（COMMAND-02）・notPFany 1（TAN-12）、追記 3 の lastDep 4（S.tan_cycle/1〜/3・S.tan_deceive/3）＝140。140 行とも「支える物」は同じ型の文（「追記 4 の表示の層の除外 X: true で…」か「追記 3・5 の表示の層の守りで…」）で、欄「表示の層の除外」の旗とモジュールの PRG2_TPL_FB が合う（python で照らした）。POWER-05-1〜5・XSAFE-05-1・-3 の 7 行は、モジュールに notPFany があり欄「表示の層の除外」にも書いてあるが、「直し」の欄が空で判定も支えなしのまま（POWER-05 の支えなしの理由の半分〔h.repeat が指定の球で切れない〕は notPFany で消え、「軌道」の半分は残る。XSAFE-05 の理由〔repeated はコースを見ない・cool の重なり〕は旗では消えない）。
- 直し案：欄を書きそろえ、報告の数（101 か 140 か）をどちらかに決めて書く。

## A：追記 5 で足した文面 45 件（r_2回目.tsv の A の行）

- 結果：支えあり 42・支えなし 3（R.high_to_low/331・/333・/334。中 5）。
- 確かめたこと：
  - 選ばれ方（chk.js・chk2.js）：7 規則とも、pF の形で 0-1・0-2・1-2→/331、1-0・2-0・3-0・2-1・3-1→/332、1-1→/333、2-2→/334、3-2→/335 が選ばれ、記録の文にもどらない。tan_finish は 0-2→/311・1-2→/312・2-2→/313。3-2 で finishPitch が要求とちがう形は TAN-05 が finishDiff で外れて記録の文にもどる（/314 は門 版4(12) で落ちて未登録。追記 5 の報告のとおり）。agree_reject_risky は reject=1 の全カウントで /321〜/325（reject=2 は G.risk_limit/101）。tsu_secondary_setup は 3-2→/324。
  - (1) 判断との一致：目的の球種を名前で書いた文面は、finalEvidence が「選んだ球の目的の値＞0」のときだけ規則を理由にするので、fork（t==='fk'＝フォーク。sk はシンカーで別）・fast（t==='st'＝直球）・changeup（t==='ch'）と要求の球種がずれる行は無い（1035 の式を読んで確かめた。試合の行での確かめはしていない）。「外角へ要求」は outer＝finalOuter(z,side)、「低めを突いて」は low＝finalLow(z)（6〜8 と 10）と合う。agree_reject_risky の「（最初の）要求どおり」は、首振り 1 回で refused のとき finalNegotiate が agreed＝要求にする（(g5) の reject=1→kept）ことで支えがある。「長打や四球の危険が大きい」は refused（代案が legal でない：失点の見込みの上限・0-2 の中央・高めのフォーク・くりかえしの禁止）を 1035 の XAGREE-07 と同じ語でまとめた物。tan_finish の「追い込んだ」「布石を受けて」「段階を終えて」は reached（s===2・l.hyp==='布石'）と、s===2 で urgent になり plan.intent が決着になることで支えがある。high_to_low の 3 本は中 5。
  - (2) 判断のときに無かった事実：使っていない（行の原子はカウント・reject だけ）。
  - (3) 前の球・前の前の球・前の打席：言っていない。tan_finish の「ここまでの布石」は h.last（指定でない最後の球）の布石を言い、「前の球」と名ざししない。
  - (4) strict の中央：中央の語は無い。
  - (5) 未実装の戦術：無い。
  - (6) 言いかえ・水増し：カウントの原子で場面を分けているので同じ場面の言いかえではない。3 規則の直球の文は軽 7。
  - (7) 日本語：おおむね自然。「〜ので」の 3 本（中 5）。

## B：主張の表の線のある種類で支える物が空の 10 行（r_2回目.tsv の B の行）

- 結果：支えあり 7（TAN-15・R.tan_prior_count_reverse/311〜/316）・支えなし 3（R.pitch_new_reliever_unknown/316〜/318。中 6）。
- TAN-15「ここでは意識誘導を続けるより目の前のアウトが重要。{pitch}で勝負する。」の読み方を決めた：**比べの読み**（読み B）。「意識誘導を続ける」は、型 2（谷繁・「前の球と違う球を伏線にする」）の捕手のふだんの組み立て（布石・意識誘導）を指し、ここではそれより決着をとる、と比べる言い方と読む。進行中の布石（前の球が布石だった）を言う文とは読まない。理由：規則の名が tan_no_setup_high_leverage、型 2 の規則、文が「より…が重要」の比べの形。支える物は条件 setup（s<2・b<3・球種 2 以上＝布石を置ける場面）・pressure（close か bit===7。urgent なので plan.intent が決着）と目的 finish。残る危険：setup は 0-0 でも立つので、「続ける」を進行中と読む読者には、打席の初球で食いちがって見えうる（読み A なら h.plan・l.hyp を見ないので支えなし）。既存の文面で直せないので、報告に書く。
- R.tan_prior_count_reverse/311〜/316：「前の打席にも（同じカウントが）あった」は条件 priorCount（old && h.priorCounts[b*3+s]。h は捕手・投手・打者・左右ごとで、finalSetup が打席の変わり目に h.count を priorCounts に写す）、「その時の配球を踏まえて」の「踏まえて」は、規則が前の打席のそのカウントの記録（finalCommit が指定でない球ごとに球数と球種を書く）があるときだけ立つことで支える（主張の表の TAN-14 と同じ読み）。記録の中身と比べたことは言っていない（目的 priorChange は前の打席の最後の球 h.prior と比べるので、言えば支えなし）。chk5 で priorSame あり・なしの 1-1 とも /314 が選ばれ、TAN-14 にもどらない。まれな形：救援の投手がまた同じ打者に投げる形（B-C-B）では、h のキーが投手ごとなので「前の打席」はその投手との前の打席になる（**未確認**：試合で回していない）。
- R.pitch_new_reliever_unknown/316〜/318：「救援の投手」は reliever で支えあり。「制球しやすい」は中 6 のとおり支えが無い。chk5 で relFirst 偽の 0-0→/316・0-1→/317・3-2→/318、relFirst 真→XPITCH-10-1。

## C：主張の表の「直し（追記 4・5）」の行（r_2回目.tsv の「C の確かめ」の行）

- 種類ごとに 2〜4 行を選んで確かめた（chk2・chk3・f46d src2）。残りの行は「支える物」が同じ型の文で、旗がモジュールと合うことを表で照らした（軽 9）。
- 旗そのものは書いたとおりに働く：notPF は pF で、notPF2 は pF・pF2 で、notPFany は pF・pF2・pFany で、その文面を候補から外す。miss2 は前の 2 行がどちらも外れの時だけ残す。lastForced2 は S.tan_cycle/1・S.tan_deceive/3・S.ish_zone_fix/2 を pF2（any は pFany も）で外す。
- けれども「支えなし」の理由が画面から消えるのは、代わりの文面がある 7 規則（PAIR-01・PAIR-02・PAIR-04・PAIR-05・PAIR-06・SIDE-01・HEIGHT-01 の 35 行）だけ。ほかの 101 行は、旗が働く形で同じ文が記録の文として出る（重 1）。S.tan_cycle/1〜/3 のあとは TAN-12（記録の文）にもどり、S.tan_deceive/3 のあとは TAN-06（旗なし・未審査。中 4）が選ばれる。
- 結果（足した 14 行）：支えあり 4（PAIR-01-1・SIDE-01-1・S.tan_cycle/1・S.tan_deceive/3）・支えなし 10。

## D：lastForced2 と F46D

- v・any の分け方：prg2_condepth.py が engine.js の finalFacts の式から作る表（v 13・any 4）と、モジュールの PRG2_LAST_V・PRG2_LAST_ANY（any は cycle・lostWeak・repeated・variedSuccess）が同じ（unit_g4 の F46D で vEq・aEq が真。条件の式も condexpr.py で読んで合うことを見た）。
- F46D：unit_g4.json では beh の n＝0・used が空で FAIL。取りまとめ役の知らせのとおり、読みの直しの前の道具で回った物。f3f268a の prg2_unit.js の beh の部分をそのまま `f46d.js` で回すと、**9 形・9 合格**（used v：ish_miss_recovery_zone S.ish_zone_fix/2、any：tan_deception S.tan_deceive/3・tan_repeat_break_cycle S.tan_cycle/1）。ただし合格の式は記録の文へのもどりを見ない（tan_repeat_break_cycle の pF2・pFany は TAN-12〔ok＝false〕で合格に数えた。重 1）。
- 守りの抜け：旗の無い既存の文面の件は中 4。YAN-10（条件 hardContact は l を読む・旗なし・「続き」）は重 2。

## E：G3 の見込み（追記 5）

- 追記 5 の見込み（条件 last の 3 規則と tan_finish の 3-2）は、unit_g4 の数と合う。線をゆるめず、notPF も外さず、報告に書く、という扱いは厳守事項（線は変えない・厳しくする向きだけ）には合う。
- 合わない所：計画 D46 の「組み立ての前に…bad 0 を確かめる」（中 3）。
- ほかにもどる形：残っている。G3 の語の外で、35 規則（重 1）と SKIP の 2 規則が記録の文にもどる。条件 last の規則は 3 でなく、speed_gap・seq_break_direction_reverse・seq_same_pitch_new_height・seq_same_zone_new_shape もふくめて 6（ほかに tan_height）で、どれも代わりの文面では覆えない。
- selBad 3,174,680 は参考の数で、例の PAIR・SIDE・HEIGHT の既存の文面は pv＝null の組で作った形、という取りまとめ役の読みに異論は無い（G3 の selEx の形を見た範囲。試合の行では前の球の条件で出る）。

## 1 回目の指摘の直りぐあい

| 1 回目 | いま | 確かめ方 |
|---|---|---|
| 重 1（(B)・drop で記録の文にもどる 11 形） | 直った（11 形とも新しい文面が選ばれる）。ただし同じ型が追記 4 の旗で別の 35 規則に出た（今回の重 1） | chk5・chk5b：救援 0-0・0-1（relFirst 偽）→/316・/317、TAN-14 の 2 形→/314、speed_reverse 0-0→/315、early_swing・slow_again・change_to_break・outside_to_inside の 3-2→/335、abe_lead 3-2（big）→/312、bat_pinch_hitter 3-2→/315、救援 3-2→/318 |
| 中 2「並行カウント」 | 直った（辞書に「並行」0・「平行」18） | grep |
| 中 3 R.outside_to_inside/322 | 直った（辞書から外した） | grep |
| 中 4「意識させた」の語 | 直った（PRG2_PREV_WORDS に「意識させた」「意識させて（ある）」） | モジュールを grep |
| 軽 5 cycle・repeated | 直った（PRG2_LAST_ANY に cycle・repeated・lostWeak・variedSuccess） | モジュールを grep・F46D |
| 軽 6 speed_reverse/311 | 直った（forbids two） | 辞書 |
| 軽 7 change_to_break/311 の 2 行 | 直った（drop の 1 行だけ） | 上書き_D46 |
| 軽 8 2-2 の型 | 直った（「{count}と追い込んだこの場面で…」） | 辞書 |
| 軽 9 ish_pressure_no_assume/302 | 直った | 辞書 |
| 軽 10 change_to_break/322 | 直った（外した） | 辞書 |
| 軽 11 救援の「確かめるため」 | 直した形の「制球しやすい」に支えが無い（今回の中 6。1 回目の審査役の直し案が持ちこんだ） | engine.js の probe の式 |
| 軽 12・13（門 (g7)・(g6) の誤検出） | 門はゆるめず、報告に書く（計画どおり） | 計画 追記 4 |
| 軽 14「見せたので」「見せたから」 | 直った | モジュールを grep |
| 軽 15 前の球を主張する既存の文面の除外 | 追記 4 の notPF などで外すようにした。ただし外した文が記録の文としてもどる（今回の重 1） | chk2 |

## 薄めてはいけないもの

G3 の bad＝0 と主張の表の線（線のある種類で支えなし 0）は、記録の文にもどった形も数えたうえで守る（線をゆるめない・notPF などの旗を外さない・もどりを数から外さない）。

## 見なかった物・回さなかった物（未確認）

- シーズン・ui・equiv は回していない。重 1 の形が実際の試合でどれだけ出るか（lfRec2 の数）は未確認。
- 単体の試験（prg2_unit.js）の全体は回しなおしていない（F46D の beh の部分だけ回した）。G3 は unit_g4.json を読んだだけ。
- 中 4 の 101 件は全部を審査していない（例に挙げた物を読んだ）。
- TAN-15 の読み B の残る危険、tan_prior の B-C-B の形は、試合の行では確かめていない。
- 目的の球種と要求の球種がずれないこと（A の (1)）は 1035 の式を読んで確かめ、試合の行では確かめていない。
