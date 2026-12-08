#!/bin/bash
# 試験のやりなおしの見はり：新しく出た「EXIT（0 以外）」「_DONE」「OOM」を1行ずつ出す（既に出したものは seen に記録）
# 2026-12-07 CI4 O57zc8 の組み立ての印（CI4_C8_・BUILD_FAIL・HL_FAIL・BUILD_WARN・k5 の失敗）も出す（watch.sh の写し）
# 2026-12-07 06:57 r103（O57zc8 の全体の回帰試験）を足した
# 2026-12-07 08:28 r104（O57zc9 の全体の回帰試験）を足した
# watch43.sh：watch42.sh の写しに、合わせ版 O57zg6 の列（out/m6/m6_lane.out：EXIT・M6_ の印・COMPOSE・CMP_・合否・STOP）を足した。
# watch51.sh：watch50.sh の写しに、B-2a-2 計画 D1 の r129 のやりなおし（work/b2a2r/r129fix.out・out/r129fix/*.log の失敗の EXIT・started.txt・R129FIX_ の印）を足した。
# watch50.sh：watch49.sh の写しに、PRG2 PRG-1 の列（out/prg2/prg1/go.out・lane_*.out・prg1_quiet.out：失敗の EXIT・PRG1_ の印・STOP・ERR・合否）を足した。
# watch49.sh：watch48.sh の写しに、PRG2 PRG-0 の列（out/prg2/prg0/*.out・t/*.log の失敗：失敗の EXIT・PRG0_ の印・STOP・ERR・合否）を足した。
# watch48.sh：watch47.sh の写しに、B-2a-3 の列（out/ci4b2a3/*.out：失敗の EXIT・B2A3_ の印・STOP・ERR・合否）と r130（out/r13[0-9]/wait_go.out・started.txt）を足した。
# watch47.sh：watch46.sh の写しに、B-2a-2 の列（out/ci4b2a2/*.out：失敗の EXIT・B2A2_ の印・BUILD_B2A2・UNIT_・STOP・ERR・合否）を足した。
# watch46.sh：watch45.sh の写しに、B-2a を最優先で進める順番（out/go_b2a.out：GO_B2A_・EXIT・==>・B2A_JUDGE）と先回しの2つ目（out/prio_reg2.out）を足した。
# watch45.sh：watch44.sh の写しに、回帰試験の先回し（out/prio_reg.out：PRIO_REG_・STOP・NOTE）と r127〜r129 の開始・終わり・縮めを足した（r12[0-6] → r12[0-9]）。
# watch44.sh：watch43.sh の写し。本体B-1-3 の列は、成功した EXIT を出さない（静かな時間の測り 68 回で知らせが多すぎるため）。かわりに、ほかの試験が 0 でない回（others_end）・B13_Q_ の印・B13CHAIN2_・SHA_・判定の行を出す。合わせ版 O57zg7 の列（out/m7/m7_lane.out）と B-2a の列（out/ci4b2a/*.out：失敗の EXIT・B2A_ の印・STOP・合否）を足した。
# watch42.sh：watch41.sh の写しに、本体B-1-3 の列（out/ci4b13/*.out：EXIT・B13 の印・LGCHK・IDENT_LG_CMP・STOP・B13PRE_RESULT）を足した。
# watch41.sh：watch40.sh の写しに、第3段.5 の列（out/s35/q.out：EXIT・S35_Q_、out/s35/smoke/*.log：EXIT smoke・S35_SAVE・ERR）を足した。
# watch40.sh：watch39.sh の写しに、回帰試験 r124（O57zg3・本体B-1-2）・r125（O57zg4・第3段.4）を足した（r12[0-3] → r12[0-6]）。
# watch39.sh：watch38.sh の写しに、第3段.4 の静かな時間の測りなおし（out/s34/q/quiet.out：EXIT・S34_QUIET）、順番の観察（out/s33/order_obs.out：ORDER_OBS_DONE）、r113 の DBUI-03 の回しなおし（DBUI03_RERUN_DONE・DBUI-03 の合否）を足した。
# watch38.sh：watch37.sh の写しに、第2段.2b-7 の列（out/b2b7_lane.out・out/b2b7/a/*.log：EXIT・B7_ の印・CI4B7_DONE）と画面の試験の回しなおし（out/s33/uifix.out：UIFIX_）を足した。
# watch37.sh：watch36.sh の写しに、第3段.4 の列（out/s34/*.out：EXIT・S34_ の印・UNIT_）を足した。
# watch36.sh：watch35.sh の写しに、第3段.3 の列（out/s33/*.out・out/s33/b/quiet.out：EXIT・S33_ の印）を足した。
# watch35.sh：watch34.sh の写しに、第2段.2b-6 の列（out/b2b6/*.out・out/b2b6/a/*.log：EXIT・B6_ の印・CI4B6_DONE）と #123 の版3（out/i123/probe*.log）を足した。
# watch34.sh：watch33.sh の写しに、本体B-1-2 の列（out/ci4b12/*.out：EXIT・B12 の印・BUILD）と #123 の調べ（out/i123/probe.log：I123_PROBE_DONE・ERR）を足した。
# watch33.sh：watch32.sh の写しに、回帰試験 r115〜r123 の試験のログの失敗（EXIT が 0 でない）・開始と終わり・縮めた印（GZ）と、第3段.2 の shB_157 の回しなおし（out/s32/shb_rerun.out）を足した。
# watch3.sh：watch2.sh の写しに、直し版 RL1 の列（out/rl/*.out、RL_ の印）を足した。書いた時刻はファイルの保存の時刻を見ること。
# watch4.sh：watch3.sh の写しに、r105（O57zd1 の全体の回帰試験）と、RL1 の列の「EXIT 名前 0」（終わった試験）を足した（再起動のあと）。
# watch5.sh：watch4.sh の写しに、CI4 第1段.2 の列（out/ci4b/*.out：EXIT・DIFF・B-T の合否・WAIT）と r106 を足した。書いた時刻はファイルの保存の時刻を見ること。
# watch6.sh：watch5.sh の写しに、O57zd3 の列（out/ci4c/*.out）を足した。
# watch7.sh：watch6.sh の写しに、O57zd4 の列（out/ci4d/*.out、CI4D_ の印）を足した（CI4 第1段.3）。
# watch8.sh：watch7.sh の写しに、O57ze1 の列（out/ci4e/*.out、CI4E_ の印、D-T の合否）を足した（CI4 第2段.1）。
# watch10.sh：watch9.sh の写しに、r107 の開始を待つ台本の出力（out/r107/wait_go.out：WAIT_TIMEOUT・r107 start・R107-DONE）を足した。
# watch11.sh：watch10.sh の写しに、CI4 第2段.2a の列（out/ci4e2/*.out、CI4E2_ の印、E-T の合否）と r108（out/r108/wait_go.out）を足した。
# watch12.sh：watch11.sh の写しに、CI4 第2段.2b の列（out/ci4e3/*.out、CI4E3_ の印、F-T の合否・UNVERIFIED）と r109（out/r109/wait_go.out）を足した。
# watch13.sh：watch12.sh の写しに、CI4 第2段.2b-2 の列（out/ci4e4/*.out、CI4E4_ の印、G-T の合否・UNVERIFIED）と r110（out/r110/wait_go.out）を足した。
# watch14.sh：watch13.sh の写しに、CI4 第2段.2b-3 の列（out/ci4e5/*.out、CI4E5_ の印、I-T の合否・UNVERIFIED）と r111（out/r111/wait_go.out）を足した。
# watch15.sh：watch14.sh の写しに、CI4 第2段.2c-1 の列（out/ci4f1/*.out、CI4F1_ の印、H-T の合否・TRK）と r112 を足した。
# watch32.sh：watch31.sh の写しに、本体A-5 の追加の確かめ（out/ci4a5/x/*.out：EXIT・A5X_・合否）を足した。
# watch31.sh：watch30.sh の写しに、第2段.2b-5 の列（out/b2b5/*.out：EXIT・B5_ の印・CI4B5_DONE）を足した。
# watch30.sh：watch29.sh の写しに、本体B-1 の試験の列（out/ci4b1/t/*.out：EXIT・B1T_ の印）、本体A-5 の列（out/ci4a5/*.out：EXIT・A5_ の印・WAIT）、2.2b-5 の下調べ（out/b2b5/*.log：PROBE・ERR）を足した。
# watch29.sh：watch28.sh の写しに、修正51-2 の T4 の3回目（out/f512/t4c_lane.out out/f512/t4d_lane.out：EXIT・T4C_DONE・F512・FOUND）と、第3段.2 の列（out/s32/*.out：EXIT・S32_ の印）を足した。
# watch28.sh：watch27.sh の写しに、本体B-1 の確かめの列（out/ci4b1/b1val_lane.out）・画面の試験（out/ci4b1/ui1/lane.out）と、修正51-2 の試合采配のやりなおし（out/f512/br2_lane.out）を足した。
# watch27.sh：watch26.sh の写しに、本体B-1 の係数合わせの列（out/ci4b1/b1cal_lane.out：EXIT・B1CAL_ の印・FIT・CHECK）を足した。
# watch26.sh：watch25.sh の写しに、修正51-2 の列（out/f512/f512_lane.out：EXIT・F512_ の印・REUSE・state_hash）を足した。
# watch25.sh：watch24.sh の写しに、第2段.2c-3 の列（out/ci4c3/*.out：EXIT・CI4C3_ の印・M-T の合否・WAIT）を足した。書いた時刻はファイルの保存の時刻を見ること。
# watch24.sh：watch23.sh の写しに、本体A-4 の列（out/ci4a4b/*.out：EXIT・CI4A4_ の印）と修正28-2 の列（out/f282/f282_lane.out：EXIT・F282_DONE）と r117 を足した。
# watch23.sh：watch22.sh の写しに、第3段.1 の列（out/s31t/*.out：EXIT・S31_ の印）を足した。
# watch22.sh：watch21.sh の写しに、第2段.2c-2 の列（out/ci4c2/*.out：EXIT・CI4C2_ の印・L-T の合否・判定できない）を足した。
# watch21.sh：watch20.sh の写しに、c2 のあとの列（out/lane2/lane2.out：EXIT・LANE2_DONE）と、r115・r116 の開始と終わりを足した。
# watch20.sh：watch19.sh の写しに、本体A-3 の列（out/ci4a3/*.log の EXIT・CI4A3_DONE・A3-T の FAIL・UNVERIFIED）を足した。
# watch19.sh：watch18.sh の写しに、本体A-2 の列（out/ci4a2/*.out：EXIT・CI4A2_ の印・A2-T の FAIL・UNVERIFIED）を足した。
# watch18.sh：watch17.sh の写しに、本体A の性能の測りなおし perf2（out/ci4h1/perf2.out：EXIT・CI4H1_PERF2_DONE）を足した。
# watch17.sh：watch16.sh の写しに r114（out/r114/wait_go.out）を足した。watch16.sh：watch15.sh の写しに、CI4 第2段.2b-4 の列（out/ci4g1/*.out・out/ci4g1/a/*.log、CI4G1_ の印、J-T の合否）と r113 を足した。
# watch9.sh：watch8.sh の写しに、場面 D の撮りなおしの印（HIT・MISS）と r107 を足した（CI4 第1段.3・第2段.1）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; SEEN=$S/out/rerun/seen.txt; touch $SEEN
while true; do
  {
    grep -aH -E "^EXIT [^ ]+ [1-9][0-9]*$|_DONE|^EXIT inputs|^r10[0-9a-z]* (start|end)|WAIT_TIMEOUT|^R10[0-9]-DONE|^r108 start|^r109 start|^P61-DONE|S1ALL_DONE|time-only|CI4_C8_|CI4D_|CI4E_|CI4E2_|ci4e2 start|CI4E3_|ci4e3 start|CI4E4_|ci4e4 start|CI4E5_|ci4e5 start|CI4F1_|CI4G1_|^(FAIL|UNVERIFIED) J-T|CI4_OWN4_DONE|^r113 start|^R113-DONE|^r114 start|^R114-DONE|^r111 start|^R111-DONE|^(FAIL|UNVERIFIED) H-T|H-T[0-9]+(\([a-z]\))? (PASS|FAIL)|^r112 start|^R112-DONE|^(FAIL|UNVERIFIED) [FGI]-T|^r11[01] start|^R11[01]-DONE|BUILD_ZE3_DONE|D-T[0-9]+ (PASS|FAIL)|E-T[0-9]+(\([a-z]\))? (PASS|FAIL|未確認)|(HIT|MISS)$|BUILD_FAIL|HL_FAIL|BUILD_WARN|EXIT k5 [1-9]|RL_[A-Z_]*|^x_ils[0-9]+ DIFF|DIFF$|B-T[0-9]+ (PASS|FAIL)|^WAIT|は版でちがう" \
      $S/out/r101f/*.out $S/out/s31/*.out $S/out/ci4/*.out $S/out/rl/*.out $S/out/ci4b/*.out $S/out/ci4c/*.out $S/out/ci4d/*.out $S/out/ci4e/*.out $S/work/s1/s1all.out $S/work/s1/t/lane*.out $S/out/r107/wait_go.out $S/out/r108/wait_go.out $S/out/r109/wait_go.out $S/out/r110/wait_go.out $S/out/r111/wait_go.out $S/out/ci4e2/*.out $S/out/ci4e3/*.out $S/out/ci4e4/*.out $S/out/ci4e5/*.out $S/out/ci4f1/*.out $S/out/r112/wait_go.out $S/out/ci4g1/*.out $S/out/ci4g1/a/*.log $S/out/r113/wait_go.out $S/out/r114/wait_go.out $S/out/ci4h1/perf2.out 2>/dev/null
    for r in r105 r106 r107 r108 r109 r110 r111 r112 r113 r114 r115 r116 r117 r118 r119 r120 r121 r122 r123 ci4g1/a; do for f in $S/out/$r/*.log $S/out/$r/p61/*.log; do [ -f "$f" ] || continue; l=$(tail -1 "$f"); case "$l" in "EXIT 0") ;; EXIT*) echo "$f:$l";; esac; done
      for f in $S/out/$r/started.txt $S/out/$r/done.txt $S/out/$r/p61_done.txt; do [ -f "$f" ] && sed "s#^#$f:#" "$f"; done; done
    for f in $S/work/s1/t/*.log; do l=$(tail -1 "$f" 2>/dev/null); case "$l" in "EXIT 0"|"") ;; EXIT*) echo "$f:$l";; esac; done
    grep -aH -E "^EXIT [^ ]+ 0$" $S/out/rl/*.out $S/out/ci4b/*.out $S/out/ci4c/*.out $S/out/ci4d/*.out $S/out/ci4e/*.out $S/out/ci4e2/*.out $S/out/ci4e3/*.out $S/out/ci4e4/*.out $S/out/ci4e5/*.out $S/out/ci4f1/*.out $S/out/r112/wait_go.out $S/out/ci4g1/*.out $S/out/ci4g1/a/*.log $S/out/r113/wait_go.out $S/out/r114/wait_go.out $S/out/ci4h1/perf2.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+$|CI4A2_|^(FAIL|UNVERIFIED) A2-T|^WAIT|^r115 start|^R115-DONE" $S/out/ci4a2/*.out $S/out/r115/wait_go.out 2>/dev/null
    grep -aH -E "^EXIT [0-9]+$|^EXIT [^ ]+ [0-9]+$|CI4A3_|^(FAIL|UNVERIFIED) A3-T|^Error|OOM|Killed" $S/out/ci4a3/*.log $S/out/ci4a3/*.out 2>/dev/null
    grep -aH -E "^EXIT |LANE2_DONE|^==> " $S/out/lane2/lane2.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|CI4C2_|^(FAIL|判定できない) L-T|^WAIT|^EXIT inputs" $S/out/ci4c2/*.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|S31_|^EXIT inputs|^EXIT qa_diff" $S/out/s31t/*.out 2>/dev/null
    grep -aH -E "^r1[12][0-9] start|^R1[12][0-9]-DONE|WAIT_TIMEOUT" $S/out/r11[2-9]/wait_go.out $S/out/r12[0-9]/wait_go.out 2>/dev/null
    grep -aH -E "^PRIO_REG_|^STOP|^NOTE" $S/out/prio_reg.out $S/out/prio_reg2.out 2>/dev/null
    grep -aH -E "^GO_B2A_|^EXIT|^==>|^B2A_JUDGE" $S/out/go_b2a.out 2>/dev/null
    grep -aH -E "^GZ |inputs check FAILED" $S/out/r11[6-9]/started.txt $S/out/r12[0-9]/started.txt 2>/dev/null
    grep -aH -E "^EXIT |SHB_RERUN_DONE" $S/out/s32/shb_rerun.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|CI4A4_|^EXIT inputs|^WAIT" $S/out/ci4a4b/*.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|F282_|^EXIT inputs|^EXIT (compose|qa_diff)|NOPICK" $S/out/f282/*.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|CI4C3_|^EXIT inputs|^WAIT|^M-T[0-9]+ (PASS|FAIL)|判定できない|^EXIT (compose|qa_diff|judge_c[23]|qcmp22|real_cmp|p1_cmp|fix2_cmp|memo_cmp)" $S/out/ci4c3/*.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|F512_|^EXIT inputs|^EXIT (qcmp22|fix2_cmp|memo_cmp)|^REUSE|^state_hash" $S/out/f512/f512_lane.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|B1CAL_|^FIT|^ERR" $S/out/ci4b1/b1cal_lane.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|B1VAL_|^CAL |^B1-T|^ERR" $S/out/ci4b1/b1val_lane.out 2>/dev/null
    grep -aH -E "^EXIT |_DONE" $S/out/ci4b1/ui1/lane.out 2>/dev/null
    grep -aH -E "^EXIT |F512_BR|BR[23]_DONE" $S/out/f512/br2_lane.out $S/out/f512/br3_lane.out 2>/dev/null
    grep -aH -E "^EXIT |T4C_DONE|T4D_DONE|T4D_FOUND|F512|FAIL|ERROR" $S/out/f512/t4c_lane.out $S/out/f512/t4d_lane.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|S32_|^EXIT inputs|^(FAIL|UNVERIFIED) S32-T" $S/out/s32/*.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|B1T_|^EXIT inputs|^WAIT" $S/out/ci4b1/t/*.out 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|A5_|^EXIT inputs|^WAIT|^==> go" $S/out/ci4a5/*.out 2>/dev/null
    grep -aH -E "^PROBE|^ERR|CI4A5_DONE" $S/out/b2b5/*.log $S/out/ci4a5/try/*.log 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|B5_|^EXIT inputs|^(FAIL|UNVERIFIED) B5-T|CI4B5_DONE|^ERR" $S/out/b2b5/*.out $S/out/b2b5/a/*.log 2>/dev/null
    grep -aH -E "^EXIT |A5X_|^(PASS|FAIL|UNVERIFIED|ERR)" $S/out/ci4a5/x/*.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [0-9]+|B12[A-Z_]*DONE|BUILD_B12|^EXIT inputs|^EXIT rbc|LG_OK|LG_NG|^IDENT_CMP|^ERR|STOP" $S/out/ci4b12/*.out 2>/dev/null | cut -c1-300
    grep -aH -E "I123_PROBE_DONE|^ERR|^EXIT_probe" $S/out/i123/probe*.log 2>/dev/null
    grep -aH -E "^EXIT [^ ]+ [0-9]+|B6_|^EXIT inputs|^(FAIL|UNVERIFIED) B6-T|CI4B6_DONE|^ERR" $S/out/b2b6/*.out $S/out/b2b6/a/*.log 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [0-9]+|S33_|^EXIT inputs|^EXIT quiet" $S/out/s33/*.out $S/out/s33/b/quiet.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [0-9]+|^EXIT unit_|S34_|^EXIT inputs|^UNIT_" $S/out/s34/*.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [0-9]+|B7_|^EXIT inputs|^(FAIL|UNVERIFIED) B7-T|CI4B7_DONE|^ERR|UIFIX_" $S/out/b2b7_lane.out $S/out/b2b7/a/*.log $S/out/s33/uifix.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [0-9]+|S34_QUIET|ORDER_OBS_DONE|DBUI03_RERUN_DONE|^(PASS|FAIL) DBUI-03" $S/out/s34/q/quiet.out $S/out/s33/order_obs.out $S/out/r113/dbui03_rerun/lane.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [0-9]+|S35_Q_|^EXIT inputs|^EXIT smoke|^S35_SAVE|^ERR" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/s35/q.out /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/s35/smoke/*.log 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [1-9][0-9]*|^EXIT [^ ]+ [0-9]+ .*others_end=\[[1-9]|B13[A-Z_0-9]*DONE|B13_Q_[A-Z_]+|B13CHAIN2_|^SHA_|B13_JUDGE|まとめ|B13PRE_RESULT|^EXIT inputs|^EXIT (idcmp|judge)|LGCHK_OK|LGCHK_NG|IDENT_LG_CMP|^ERR|STOP|^(PASS|FAIL|UNVERIFIED) B13|^B13-T|^OBS_E" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/ci4b13/*.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [0-9]+|M6_|^EXIT inputs|^EXIT (unit|idcmp|judge)|^COMPOSE|^CMP_|^(PASS|FAIL|UNVERIFIED)\s+M-T|STOP|^ERR" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/m6/m6_lane.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [0-9]+|M7_|^EXIT inputs|^EXIT (unit|idcmp|judge)|^COMPOSE|^CMP_|^(PASS|FAIL|UNVERIFIED)\s+M-T|STOP|^ERR" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/m7/m7_lane.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [1-9][0-9]*|B2A_[A-Z0-9_]+|^EXIT (build|judge|qa_diff|inputs)|^STOP|^ERR|^(PASS|FAIL|UNVERIFIED)" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/ci4b2a/*.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [1-9][0-9]*|B2A2_[A-Z0-9_]+|BUILD_B2A2|^UNIT_|^EXIT (build|judge|qa_diff|inputs)|^STOP|^ERR|^(PASS|FAIL|UNVERIFIED)" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/ci4b2a2/*.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [1-9][0-9]*|B2A3_[A-Z0-9_]+|^EXIT (build|judge|qa_diff|inputs)|^STOP|^ERR|^NOTE|^(PASS|FAIL|UNVERIFIED)" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/ci4b2a3/*.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [1-9][0-9]*|PRG0_[A-Z0-9_]+(DONE|FAIL|GO|EXIT|WAIT|NOT_QUIET|HOLD|RELEASE|COMPOSE)|PRG0_SAVE_FAIL|^EXIT (build|judge|qa_diff|inputs)|^STOP|^ERR|^NOTE|^(PASS|FAIL|UNVERIFIED|PARTIAL) " /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/prg2/prg0/*.out 2>/dev/null | cut -c1-300
    grep -aH -E "^EXIT [^ ]+ [1-9][0-9]*|PRG1_[A-Z0-9_]+|^EXIT (inputs|p3_selftest) [1-9]|^STOP|^ERR|^SUMMARY|^(FAIL|UNVERIFIED) " /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/prg2/prg1/go.out /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/prg2/prg1/lane_*.out /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/prg2/prg1/prg1_quiet.out 2>/dev/null | grep -av "PRG1_LANE_GO\|PRG1_Q_HOLD" | cut -c1-300
    grep -aH -E "^r13[0-9] start|^R13[0-9]-DONE|WAIT_TIMEOUT" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r13[0-9]/wait_go.out 2>/dev/null
    grep -aH -E "^GZ |inputs check FAILED|end" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r13[0-9]/started.txt 2>/dev/null
    for f in /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r129fix/*.log; do [ -f "$f" ] || continue; l=$(tail -1 "$f"); case "$l" in "EXIT 0") echo "$f:EXIT 0 done";; EXIT*) echo "$f:$l";; esac; done
    grep -aH -E "R129FIX_|start|end|FAILED|\.log$" /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/b2a2r/r129fix.out /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r129fix/started.txt 2>/dev/null
    dmesg 2>/dev/null | grep -i "killed process" | sed 's/^/OOM:/'
  } | sed "s#$S/##" | sort -u > $S/out/rerun/cur.txt
  comm -13 $SEEN $S/out/rerun/cur.txt | while read -r l; do echo "$l" | cut -c1-220; done
  sort -u $SEEN $S/out/rerun/cur.txt -o $SEEN
  sleep 60
done
