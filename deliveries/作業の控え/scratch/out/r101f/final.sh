#!/bin/bash
# r101f（2026-12-06 17:05）：修正版 S3 の最終版 O57z3（a667ccd2e7070efa）・headless146 の最終の試験。
#  (1) S3 の受入試験の全部（測り方の直し M1〜M5 の版）：ブラウザ（s3_browser・review_br・g9・b30・shots・idle 確かめ）とヘッドレス（review_hl・fault_hl）
#  (2) 回帰試験：r101z（O57z・headless144）は 17:01 に背景の時間の上限で止まった（終わっていたもの 45 本は合格。bp5_map MAP-13 は r98 から同じ不合格）。
#      O57z → O57z3 の差は2か所だけ（daytx-3：開幕を待つ日の比べ方、zzzzz4arc：bp4TxRestore の包み）。どちらも取り消しの道すじだけで動く。
#      そこで O57z3 では：終わらなかったもの（laneE・p61_years）、取り消しにかかわるもの（bp4_tx・bp4_commit・bp4_ui・eq10）、
#      ふだんの動きがヘッドレスで同じこと（same_hl headless146 と headless144）をやる。ほかは r101z の結果を使う（報告に書く）。
#  timeout は heavy.sh の中に入れる（待ちの時間を数えない。16:13・17:05 の教訓）。背景の時間の上限で止まらないよう setsid で起こす。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
# 復旧後のやりなおし（2026-12-06 23時）：優先の旗は使わない（先着順）
F=$S/out/r101f; H=../out/dot-npb.O57z3.html; HD=../headless146; PH=../out/r98/p61/three/s0.browser.json; HOLD=$S/work/s3/g/hold.browser.json
echo "r101f start $(date +%T)"
node inputs_protect.js check > $F/inputs_check.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
sha256sum $H $HD/engine.js | cut -c1-16 > $F/sha.txt
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $F/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $F/$n.log | tail -1; }
laneFH1() { for m in legacy shadow physics-v1; do run hl rhl_$m 5400 node s3_review_hl.js $HD ../headless143 $S/work/s3/f_rhl_$m $F/rhl_$m.json $m 41; done
            run hl fhl_physics-v1 7200 node s3_fault_hl.js $HD ../headless142 $S/work/s3/f_fhl_physics-v1 $F/fhl_physics-v1.json physics-v1 41; echo "LANE_FH1_DONE $(date +%T)"; }
laneFH2() { for m in legacy shadow; do run hl fhl_$m 7200 node s3_fault_hl.js $HD ../headless142 $S/work/s3/f_fhl_$m $F/fhl_$m.json $m 41; done; echo "LANE_FH2_DONE $(date +%T)"; }
laneFB1() { run browser s3_idle2 3600 node s3_idle.js $H $PH $F/s3_idle2.json legacy,shadow,physics-v1 3000 stopfx=1
            run browser s3_browser 10800 node s3_browser.js ../out/dot-npb.O57x.html $H $PH $F/s3_browser.json legacy,shadow,physics-v1 8
            run browser s3_g9 5400 node s3_g9.js ../out/dot-npb.O57z.html $H $PH $F/s3_g9.json
            run browser s3_shots 3600 node s3_shots.js $H $PH $F/shots $F/s3_shots.json; echo "LANE_FB1_DONE $(date +%T)"; }
laneFB2() { run browser review_br 10800 node s3_review_br.js ../out/dot-npb.O57y.html $H $PH $HOLD $F/review_br.json legacy,shadow,physics-v1
            run browser s3_b30 7200 node s3_b30.js ../out/dot-npb.O57x.html $H $PH $F/s3_b30.json 30; echo "LANE_FB2_DONE $(date +%T)"; }
laneRF() { # 復旧後（2026-12-06 23時）：laneRF の回帰の分（bp4_tx・bp4_commit・bp4_ui・eq10・p7_*・bp2_api・s2_*・mode_restore・p61_years）は、
           # 最終版 O57z3 の全体の回帰 out/r102 で回すので、ここでは r102 に無い same_hl（headless146 と headless144）だけを回す。
           run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js $HD ../headless144
           echo "LANE_RF_DONE $(date +%T)"; }
laneD1B() { mkdir -p $S/work/s3/t; for m in legacy shadow physics-v1; do run hl d1_before_$m 5400 node d1_tags.js ../headless142 $S/work/s3/t/d1_$m.json $m 41; done; echo "LANE_D1B_DONE $(date +%T)"; }
laneFH1 > $F/laneFH1.out 2>&1 & laneFH2 > $F/laneFH2.out 2>&1 & laneFB1 > $F/laneFB1.out 2>&1 & laneFB2 > $F/laneFB2.out 2>&1 & laneRF > $F/laneRF.out 2>&1 & laneD1B > $F/laneD1B.out 2>&1 &
wait; echo "r101f end $(date +%T)"
