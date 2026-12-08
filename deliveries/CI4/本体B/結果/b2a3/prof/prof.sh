#!/bin/bash
# B-2a-3 計画 §4 D1：T12 の比（strict／legacy）が高い原因の調べ（判定には使わない。性能の測りではない。heavy.sh を通す）。
# headless169（B-2a-3）と headless168（B-2a-2）の strict と legacy を、node の CPU プロファイルつきで1回ずつ回す。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; D=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き; O=$S/out/ci4b2a3/prof
cd $S/harness
for hd in headless169 headless168; do for m in strict legacy; do n=${hd}_$m; mkdir -p $O/$n
  bash heavy.sh hl timeout 1800 node --cpu-prof --cpu-prof-dir=$O/$n $D/b2a_perf.js $S/$hd time $m $O/$n.json > $O/$n.log 2>&1; echo "EXIT prof_$n $? $(date +%T)"; grep -a '^B2A_PERF' $O/$n.log | cut -c1-200
done; done
echo "B2A3_PROF_DONE $(date +%T)"
