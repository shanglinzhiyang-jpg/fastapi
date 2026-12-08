#!/bin/bash
# CI4 本体B-2a-3：T12 の比が高い原因の調べ（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §4 D3。判定には使わない。T12 の結果は t/t12_perf.json〔版2〕のまま）。
#  b2a3_quiet_v2.sh の写し。静かな時間の作り方（heavy.sh の印を2つ置いて新しい試験を始めさせず、ほかの試験・道具の外のブラウザ・node・python3 などが 0 本になるのを待つ）は同じ。
#  変えた所：(1) PRG-1 の台本 prg1_go.sh（その中の静かな時間 prg1_quiet.sh）が終わるのを待ってから始める（静かな時間の台本を2つ同時に動かすと、たがいの印を待って止まるため）。
#            (2) 測る物：headless169（B-2a-3）と headless168（B-2a-2）の legacy・strict を、CPU プロファイルつきで、同じ静かな時間の中で2周（1周目 169L→169S→168L→168S、2周目は逆の順）。
#            (3) 出力は $S/out/ci4b2a3/qprof（t12_perf.json は書かない）。
#  書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_env.sh || exit 2
Q=$S/out/ci4b2a3/qprof; mkdir -p $Q
GO=$(pgrep -f "work/prg1/run/prg1_go.sh" | head -1)
while [ -n "$GO" ] && kill -0 $GO 2>/dev/null; do sleep 30; done; echo "B2A_QP_AFTER_PRG1 $(date +%T)"; touch $Q/HOLD
L=$S/locks; P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2 $Q/HOLD; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "B2A_Q_RELEASE $(date +%T)"; }
trap 'cleanup; echo "B2A_Q_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $Q/inputs_q.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] || { echo "STOP $HD が無い"; exit 1; }
ME=$$; holder() { local t=0; while kill -0 $ME 2>/dev/null && [ $t -lt 86400 ]; do sleep 5; t=$((t+5)); done; }
holder & P1=$!; holder & P2=$!; touch $L/run/zh.$P1 $L/run/zh.$P2; echo "B2A_Q_HOLD $(date +%T) markers zh.$P1 zh.$P2"
others() { local n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); local d; d=$(pgrep -f '^node ' 2>/dev/null | wc -l); local e; e=$(pgrep -x 'python3|du|find|gzip|tar|rsync' 2>/dev/null | wc -l); echo $((n + c + d + e)); }
snap() { { echo "--- $1 $(date +%T) load=$(cat /proc/loadavg)"; ps -eo pid,pcpu,etimes,args --sort=-pcpu | grep -v ' ps -eo ' | head -8 | cut -c1-200; } >> $Q/procs.log; }
t0=$(date +%s); quiet=0
while :; do o=$(others); [ "$o" = 0 ] && { quiet=1; break; }; [ $(( $(date +%s) - t0 )) -ge 43200 ] && break; sleep 20; done
snap wait_end; echo "B2A_Q_WAIT quiet=$quiet waited=$(( $(date +%s) - t0 ))s others=$(others) $(date +%T)"
if [ $quiet != 1 ]; then echo "B2A_QP_NOT_QUIET 12時間で静かにならなかったので測らない"; exit 0; fi
one() { local hd=$1 m=$2 k=$3 n=prof_${1}_${2}_$3
  snap "before $n"; echo "==> $n $(date +%T) others=[$(others)] quiet=$quiet load=$(cut -d' ' -f1 /proc/loadavg)"; mkdir -p $Q/$n
  ( cd $S/harness && timeout 1800 node --cpu-prof --cpu-prof-dir=$Q/$n $D/b2a_perf.js $S/$hd time $m $Q/$n.json ) > $Q/$n.log 2>&1
  local e=$?; snap "after $n"; echo "EXIT $n $e end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^B2A_PERF\|^ERR' $Q/$n.log | cut -c1-240; }
one headless169 legacy 1; one headless169 strict 1; one headless168 legacy 1; one headless168 strict 1
one headless168 strict 2; one headless168 legacy 2; one headless169 strict 2; one headless169 legacy 2
echo "B2A_QP_RUNS_DONE $(date +%T)"
