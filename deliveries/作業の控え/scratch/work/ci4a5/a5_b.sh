#!/bin/bash
# CI4 本体A-5：A5-T9（本体A-4 の A4-T10b の測りなおし。ブラウザ）。計画 CI4_BODY_A5_PLAN.md §2。
# 測り方は本体A-4 の ci4a4_b.sh の A4-T10b の部分と同じ（同じ HTML・同じセーブ・同じ並べ方）。ほかのブラウザの列（第3段.2・本体B-1・2.2c-3）が終わるのを待ってから回す。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a5/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; G=/home/user/fastapi/deliveries/CI4/本体A-2/道具/browser_perf_gc.js
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json
trap 'echo "A5_B_DONE $(date +%T)"' EXIT
busy() { pgrep -f 's32_b\.sh|b1t_b\.sh|ci4c3_b\.sh' > /dev/null; }
echo "==> wait $(date +%T)"; for i in $(seq 1 2880); do busy || break; sleep 30; done; busy && { echo "WAIT 待ちが終わらない（回さなかった）"; exit 1; }; echo "==> go $(date +%T)"
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh browser timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|ERR' | cut -c1-260 | tail -3; }
L=(ze7 zf6 zf6sh ze7b)
f_of() { case $1 in ze7|ze7b) echo $S/out/dot-npb.O57ze7.html;; zf5) echo $S/out/dot-npb.O57zf5.html;; *) echo $S/out/dot-npb.O57zf6.html;; esac; }
s_of() { case $1 in zf6sh) echo $STS;; *) echo $ST;; esac; }
for k in 1 2 3 4 5 6; do for j in 0 1 2 3; do B=${L[$(( (j + k - 1) % 4 ))]}; run perf_${B}_$k 2400 node $K/browser_perf.js $(f_of $B) $(s_of $B) $H/perf_${B}_$k.json 3; done; done
L5=(ze7 zf6 zf6sh ze7b zf5)
for k in 1 2 3 4 5 6; do for j in 0 1 2 3 4; do B=${L5[$(( (j + k - 1) % 5 ))]}; run gc_${B}_$k 2400 node $G $(f_of $B) $(s_of $B) $H/gc_${B}_$k.json 3; done; done
