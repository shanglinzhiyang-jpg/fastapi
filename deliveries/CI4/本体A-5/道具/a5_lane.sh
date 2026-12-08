#!/bin/bash
# CI4 本体A-5（headless158）：ヘッドレスの試験の列。計画 deliveries/CI4/本体A-5/CI4_BODY_A5_PLAN.md §2 の A5-T2〜A5-T8。
# 前の版は headless157（第3段.2）。A5-T2 の比べの相手は headless152y（本体A-4 の列の a3_152y.json）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a5/a; mkdir -p $H
P=/home/user/fastapi/deliveries/CI4/本体A-5/道具; W3=$S/work/ci4a3; W4=$S/work/ci4a4; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json
trap 'echo "A5_LANE_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED|INFO|SAME-ALL|ERR|N1|CI4A)' | cut -c1-240 | tail -8; }
# A5-T2：A3-T5（t5・t5c）。158 で判定、157 は参考
for V in 158 157; do mkdir -p $H/tmpA3_$V; run a3_$V 5400 node $W3/ci4_a3.js ../headless$V $H/a3_$V.json --parts t5,t5c --tmp $H/tmpA3_$V; rm -rf $H/tmpA3_$V; done
# A5-T3・T5・T6・T8：ci4_a5.js（158・157）
for V in 158 157; do run a5_$V 5400 node $P/ci4_a5.js ../headless$V $H/a5_$V.json; done
# A5-T3 の後半：書き出し（別のプロセスで2回ずつ）
for V in 158 157; do for k in 1 2; do run exp_${V}_$k 1800 node $W4/ci4_a4.js ../headless$V $H/exp_${V}_$k.json --parts export --exp $H/exp_${V}_$k.live.json; done; done
# A5-T4：A4-T3a・A4-T9b（158・157）
for V in 158 157; do run a4_$V 3600 node $W4/ci4_a4.js ../headless$V $H/a4_$V.json --parts t3,t9b; done
# A5-T7：same_hl と CI4 の試験（第3段.2 の列と同じ引数。157 の側は第3段.2 の列の出力を使う）
run same_hl 5400 node $K/same_hl.js ../headless158 ../headless157
run quick_158 3600 node ci4_quick.js ../headless158 $SV $H/quick_158.json
run fix2_158 3600 node ci4_fix2.js ../headless158 $SV $H/fix2_158.json
run memo_158 3600 node ci4_memo.js ../headless158 $H/memo_158.json --save $SV
run own2_158 3600 node ci4_own2.js ../headless158 $H/own2_158.json --save $ST --games 2 --seed 31
