#!/bin/bash
# CI4 本体B-1：b1t_a.sh の続き（1回目）。2026-12-08 02:21（UTC）のコンテナの再起動で、B1-T9 の perf の3周目 shadow（perf_155_shadow_3）の途中で止まった。
# 再起動の前に終わったもの：B1-T2・B1-T6・B1-T7・B1-T3 のすべてと、perf の1周目・2周目・3周目の legacy（b1t_a.out の EXIT）。
# ここでは perf の3周目の shadow から5周目までを、b1t_a.sh と同じ命令・同じ順番で回す。出力は b1t_a.out に足す（印 B1T_A_DONE も同じ）。
# 再起動の前と後で機械の状態（キャッシュなど）がちがうので、報告には「3周目 shadow から後ろは再起動のあと」と書く。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b1/t/a; W4=$S/work/ci4a4
trap 'echo "B1T_A_DONE $(date +%T)"' EXIT
echo "==> resume1 $(date +%T)（再起動のあとの続き）"
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED) |SAME-ALL|^ERR|PERF|SUMMARY' | cut -c1-220 | tail -8; }
[ -f $H/perf_155_shadow_3.log ] && mv $H/perf_155_shadow_3.log $H/perf_155_shadow_3.restart1.log
for V in 155 156; do run perf_${V}_shadow_3 1800 node $W4/perf_a4.js ../headless$V shadow $H/perf_${V}_shadow_3.json; done
for k in 4 5; do for M in legacy shadow; do for V in 155 156; do run perf_${V}_${M}_$k 1800 node $W4/perf_a4.js ../headless$V $M $H/perf_${V}_${M}_$k.json; done; done; done
