#!/bin/bash
# CI4 本体A-4（O57zf6）：ブラウザの列。計画 CI4_BODY_A4_PLAN.md §2・§5。
#  A4-T6：止まったときの窓（ci4_a2ui.js、縦 390・320）を O57zf5・O57zf6 で（案内の回数と写真）。
#  A4-T10b：browser_perf.js（3回）を O57ze7・O57zf6 legacy・O57zf6 shadow・O57ze7 の2つ目で6周（周ごとに順を1つずつずらす）。
#           browser_perf_gc.js（GC のあとのヒープ）を同じ4つ＋O57zf5（A4-T4(b) の前の版の値。判定に使わない）で6周。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a4b/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; G=/home/user/fastapi/deliveries/CI4/本体A-2/道具/browser_perf_gc.js
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json
trap 'echo "CI4A4_B_DONE $(date +%T)"' EXIT
# 自分のほかの列（第3段.1・2.2c-2 のブラウザ）と重ねないため、その終わりを待つ（回帰試験 r110〜 とは重なる。各回の others に書く）
echo "==> wait $(date +%T)"; for i in $(seq 1 1440); do grep -q S31_B_DONE $S/out/s31t/s31_b.out 2>/dev/null && ! pgrep -f "bash ci4c2_b.sh" > /dev/null && break; sleep 30; done; grep -q S31_B_DONE $S/out/s31t/s31_b.out 2>/dev/null && ! pgrep -f "bash ci4c2_b.sh" > /dev/null || { echo "WAIT 待ちが終わらない（回さなかった）"; exit 1; }; echo "==> go $(date +%T)"
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh browser timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|^(PASS|FAIL|UNVERIFIED) A2|ERR' | cut -c1-260 | tail -6; }
for B in O57zf5 O57zf6; do run ui_$B 2400 node ../work/ci4a2/ci4_a2ui.js $S/out/dot-npb.$B.html $ST $H/ui_$B $H/ui_$B.json 390,320; done
L=(ze7 zf6 zf6sh ze7b)
f_of() { case $1 in ze7|ze7b) echo $S/out/dot-npb.O57ze7.html;; zf5) echo $S/out/dot-npb.O57zf5.html;; *) echo $S/out/dot-npb.O57zf6.html;; esac; }
s_of() { case $1 in zf6sh) echo $STS;; *) echo $ST;; esac; }
for k in 1 2 3 4 5 6; do for j in 0 1 2 3; do B=${L[$(( (j + k - 1) % 4 ))]}; run perf_${B}_$k 2400 node $K/browser_perf.js $(f_of $B) $(s_of $B) $H/perf_${B}_$k.json 3; done; done
L5=(ze7 zf6 zf6sh ze7b zf5)
for k in 1 2 3 4 5 6; do for j in 0 1 2 3 4; do B=${L5[$(( (j + k - 1) % 5 ))]}; run gc_${B}_$k 2400 node $G $(f_of $B) $(s_of $B) $H/gc_${B}_$k.json 3; done; done
