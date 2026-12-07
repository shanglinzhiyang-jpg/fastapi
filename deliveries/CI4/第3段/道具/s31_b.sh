#!/bin/bash
# CI4 第3段.1（O57zf5）：ブラウザの列。計画 CI4_S3_1_PLAN.md §2・§6.6。比べる相手は O57zf4（2.2c-2）。書いた時刻はファイルの保存の時刻を見ること。
#  1. s31_t3 の確かめ：O57zf4 で2回（描く）→ hash・hashX が同じこと（道具の確かめ。判定に使わない）
#  2. S3-T3：s31_t3 を O57zf5（描く）・O57zf4／O57zf5（描かない）。canvas_qa（live・catcher・card、縦 390・360・320、dpr 2）を両方 → qa_diff
#  3. S3-T8（ブラウザ）：browser_perf（3日）を O57zf4・O57zf5 の順に4回
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s31t/b; mkdir -p $H; W=$S/work/s31; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
ST=$S/out/r76/pq_state.json; Z4=$S/out/dot-npb.O57zf4.html; Z5=$S/out/dot-npb.O57zf5.html
trap 'echo "S31_B_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh browser timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^\{|^SUMMARY|ERR' | cut -c1-260 | tail -2; }
run t3_O57zf4_d1_c1 2400 node $W/s31_t3.js $Z4 $ST 6 1
run t3_O57zf4_d1_c2 2400 node $W/s31_t3.js $Z4 $ST 6 1
run t3_O57zf5_d1 2400 node $W/s31_t3.js $Z5 $ST 6 1
run t3_O57zf4_d0 2400 node $W/s31_t3.js $Z4 $ST 6 0
run t3_O57zf5_d0 2400 node $W/s31_t3.js $Z5 $ST 6 0
for B in O57zf4 O57zf5; do run qa_$B 3600 node $K/canvas_qa.js $S/out/dot-npb.$B.html $ST $H/qa_$B --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; done
node $K/qa_diff.js $H/qa_O57zf4/report.json $H/qa_O57zf5/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for k in 1 2 3 4; do for B in O57zf4 O57zf5; do run perf_${B}_$k 2400 node $K/browser_perf.js $S/out/dot-npb.$B.html $ST $H/perf_${B}_$k.json 3; done; done
