#!/bin/bash
# 修正28-2（O57zf7・headless153）：W-T4〜W-T6 の列。計画 deliveries/修正28-2/修正28-2_計画.md §2・§5。比べる相手は O57zf6・headless152z（本体A-4）。書いた時刻はファイルの保存の時刻を見ること。
#  W-T4：inj_shot.js を O57zf6・O57zf7（同じセーブ・道具で選んだ同じ選手・縦 390・360・320）→ 並べた1枚（compose_shot.py）
#  W-T6：state_hash（6日）を O57zf6・O57zf7 で描く・描かない、same_hl（headless153 と headless152z）
#  W-T5：canvas_qa（live・catcher・card、縦 390・360・320、dpr 2）を両方 → qa_diff
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/f282/t; mkdir -p $H; W=$S/work/f282; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
ST=$S/out/r76/pq_state.json
trap 'echo "F282_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local k=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $k timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^\{|^SUMMARY|^PICK|^SHOT|^NOPICK|SAME-ALL|ERR|DONE' | cut -c1-300 | tail -6; }
for B in O57zf6 O57zf7; do run browser shot_$B 1800 node $W/inj_shot.js $S/out/dot-npb.$B.html $ST $H/shot_$B $H/shot_$B.json; done
python3 -I $W/compose_shot.py $H/shot_O57zf6 $H/shot_O57zf7 $H/WT4_before_after.png > $H/compose.log 2>&1; echo "EXIT compose $?"; tail -3 $H/compose.log
for B in O57zf6 O57zf7; do for d in 1 0; do run browser sh_${B}_d$d 2400 node state_hash.js $S/out/dot-npb.$B.html $ST 6 $d; done; done
run hl same_hl 5400 node $K/same_hl.js ../headless153 ../headless152z
for B in O57zf6 O57zf7; do run browser qa_$B 3600 node $K/canvas_qa.js $S/out/dot-npb.$B.html $ST $H/qa_$B --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; done
node $K/qa_diff.js $H/qa_O57zf6/report.json $H/qa_O57zf7/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
