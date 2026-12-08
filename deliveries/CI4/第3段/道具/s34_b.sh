#!/bin/bash
# CI4 第3段.4（O57zg4）：ブラウザの列。計画 deliveries/CI4/第3段/CI4_S3_4_PLAN.md §2 の S34-T5・S34-T6（ブラウザ）。
# O57zg2 の state_hash は第3段.2 の列（out/s32/b）、3つの画面は第3段.3 の列（out/s33/b）の出力を使う（同じ入力・同じ道具）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s34/b; mkdir -p $H
D3=/home/user/fastapi/deliveries/CI4/第3段/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
ST=$S/out/r76/pq_state.json; IN=$S/work/s32/in; O=$S/out; G2=$O/dot-npb.O57zg2.html; G4=$O/dot-npb.O57zg4.html
trap 'echo "S34_B_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh browser timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^S33_|^SUMMARY|^ERR|"hash"' | cut -c1-260 | tail -4; }
# S34-T5：state_hash（6日、描く・描かない）と3つの画面（1年分・2年分）
for d in 1 0; do run sh_O57zg4_d$d 2400 node state_hash.js $G4 $ST 6 $d; done
for y in 1y 2y; do run ui_O57zg4_$y 2400 node $D3/s33_ui.js $G4 $IN/s32_$y.json $H/ui_O57zg4_$y.json; done
# S34-T6（ブラウザ）：browser_perf（3回）を O57zg2・O57zg4・O57zg2 の2つ目（同じ版どうし）で6周、周ごとに順を1つずらす
L=(zg2 zg4 zg2b); f_of() { case $1 in zg4) echo $G4;; *) echo $G2;; esac; }
for k in 1 2 3 4 5 6; do for j in 0 1 2; do B=${L[$(( (j + k - 1) % 3 ))]}; run perf_${B}_$k 2400 node $K/browser_perf.js $(f_of $B) $ST $H/perf_${B}_$k.json 3; done; done
