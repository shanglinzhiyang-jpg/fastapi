#!/bin/bash
# CI4 第2段.2b-7（headless163）：ヘッドレスの試験の列。計画 deliveries/CI4/第2段.2b7/CI4_S2_2b7_PLAN.md §2 の B7-T2〜B7-T6。
# 比べる相手は headless161。161 の側の出力は第2段.2b-6 の列（out/b2b6/a。同じ道具・同じ引数。own6b は own6 の出力）を使う。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/b2b7/a; mkdir -p $H
P=/home/user/fastapi/deliveries/CI4/第2段.2b7/道具; P5=/home/user/fastapi/deliveries/CI4/第2段.2b5/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; HT=$S/out/dot-npb.O57zg2.html
trap 'echo "B7_LANE_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED|INFO|SAME-ALL|ERR|CI4B)' | cut -c1-240 | tail -8; }
# B7-T2・B7-T3
run own7_163 5400 node $P/ci4_own7.js ../headless163 $H/own7_163.json --save $ST --seed 31 --from 2 --games 2,3
# B7-T4（第2段.2b-6 の列と同じ引数）
run own6b_163 5400 node $P/ci4_own6b.js ../headless163 $H/own6b_163.json --save $ST --games 2 --seed 31 --from 2 --days 15
run own2_163 3600 node ci4_own2.js ../headless163 $H/own2_163.json --save $ST --games 2 --seed 31
run own3_163 3600 node ci4_own3.js ../headless163 $H/own3_163.json --save $ST --games 2 --seed 31 --pa 15
run own4_163 3600 node ci4_own4.js ../headless163 $H/own4_163.json --save $ST --html $HT --games 2 --seed 31 --pa 15
run own5_163 5400 node $P5/ci4_own5.js ../headless163 $H/own5_163.json --save $ST --games 2 --seed 31 --from 2 --days 15
# B7-T5
run same_hl 5400 node $K/same_hl.js ../headless163 ../headless161
run quick_163 3600 node ci4_quick.js ../headless163 $SV $H/quick_163.json
# B7-T6
run fix2_163 3600 node ci4_fix2.js ../headless163 $SV $H/fix2_163.json
run memo_163 3600 node ci4_memo.js ../headless163 $H/memo_163.json --save $SV
