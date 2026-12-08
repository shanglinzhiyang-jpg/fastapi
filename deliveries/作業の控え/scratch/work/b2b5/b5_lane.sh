#!/bin/bash
# CI4 第2段.2b-5（headless159）：ヘッドレスの試験の列。計画 deliveries/CI4/第2段.2b5/CI4_S2_2b5_PLAN.md §2 の B5-T2〜B5-T6。
# 比べる相手は headless158（本体A-5）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/b2b5/a; mkdir -p $H
P=/home/user/fastapi/deliveries/CI4/第2段.2b5/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; HT=$S/out/dot-npb.O57zg2.html
trap 'echo "B5_LANE_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED|INFO|SAME-ALL|ERR|CI4B5)' | cut -c1-240 | tail -8; }
# B5-T2・B5-T3（159 で判定。158 は B5-T5 の比べ）
for V in 159 158; do run own5_$V 5400 node $P/ci4_own5.js ../headless$V $H/own5_$V.json --save $ST --games 2 --seed 31 --from 2 --days 15; done
# B5-T4
run same_hl 5400 node $K/same_hl.js ../headless159 ../headless158
for V in 159 158; do run quick_$V 3600 node ci4_quick.js ../headless$V $SV $H/quick_$V.json; done
# B5-T5（第2段.2b-4 の列と同じ引数）
for V in 159 158; do
  run own2_$V 3600 node ci4_own2.js ../headless$V $H/own2_$V.json --save $ST --games 2 --seed 31
  run own3_$V 3600 node ci4_own3.js ../headless$V $H/own3_$V.json --save $ST --games 2 --seed 31 --pa 15
  run own4_$V 3600 node ci4_own4.js ../headless$V $H/own4_$V.json --save $ST --html $HT --games 2 --seed 31 --pa 15
done
# B5-T6（158 の側は本体A-5 の列の出力 out/ci4a5/a/fix2_158.json・memo_158.json）
run fix2_159 3600 node ci4_fix2.js ../headless159 $SV $H/fix2_159.json
run memo_159 3600 node ci4_memo.js ../headless159 $H/memo_159.json --save $SV
