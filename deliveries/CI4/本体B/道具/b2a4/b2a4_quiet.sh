#!/bin/bash
# CI4 本体B-2a-4：T9（性能。計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §2 T9・§3）。b2a3/b2a3_quiet_v2.sh の静かな時間の作り方を写した（版・道具・並べ方だけ変えた）。書いた時刻はファイルの保存の時刻を見ること。
#  ・heavy.sh の予算の印（$L/run/zh.<pid>）を見張りの子の pid で2つ置き、heavy.sh を通す新しい試験を始めさせない（heavy.sh は変えない）。
#  ・静かになる条件：ほかの印 0・道具の外のブラウザ 0・node のプロセス 0・ディスクを大きく読む／書くプロセス（python3・du・find・gzip・tar・rsync）0。最大 12 時間待つ。
#    12 時間で静かにならなければ測らない（quiet.json に quiet=0。判定は未確認。高負荷のまま測る道は無い）。
#  ・測る物：新版の既定（default）・土台の strict（setCi4Mode strict）・土台の既定（legacy。参考）の1シーズン（finishSeason）を各3回。1回ごとに別のプロセス。
#    並べ方は周ごとに順を回す（1周目 新既定→土台strict→土台既定、2周目 土台strict→土台既定→新既定、3周目 土台既定→新既定→土台strict）。
#  ・まとめは判定の台本 b2a4_judge.py が $Q の perf_*.json と quiet.json を読む。
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a4/b2a4_env.sh || exit 2
L=$S/locks; P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "B2A4_Q_RELEASE $(date +%T)"; }
trap 'cleanup; echo "B2A4_Q_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $Q/inputs_q.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] && [ -f $S/$BHD/engine.js ] || { echo "STOP 版が無い"; exit 1; }
ME=$$; holder() { local t=0; while kill -0 $ME 2>/dev/null && [ $t -lt 86400 ]; do sleep 5; t=$((t+5)); done; }
holder & P1=$!; holder & P2=$!; touch $L/run/zh.$P1 $L/run/zh.$P2; echo "B2A4_Q_HOLD $(date +%T) markers zh.$P1 zh.$P2"
others() { local n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); local d; d=$(pgrep -f '^node ' 2>/dev/null | wc -l); local e; e=$(pgrep -x 'python3|du|find|gzip|tar|rsync' 2>/dev/null | wc -l); echo $((n + c + d + e)); }
snap() { { echo "--- $1 $(date +%T) load=$(cat /proc/loadavg)"; ps -eo pid,pcpu,etimes,args --sort=-pcpu | grep -v ' ps -eo ' | head -8 | cut -c1-200; } >> $Q/procs.log; }
t0=$(date +%s); quiet=0
while :; do o=$(others); [ "$o" = 0 ] && { quiet=1; break; }; [ $(( $(date +%s) - t0 )) -ge 43200 ] && break; sleep 20; done
waited=$(( $(date +%s) - t0 )); snap wait_end; echo "B2A4_Q_WAIT quiet=$quiet waited=${waited}s others=$(others) $(date +%T)"
echo "{\"quiet\": $quiet, \"waited\": $waited}" > $Q/quiet.json
[ $quiet = 1 ] || { echo "B2A4_Q_NOT_QUIET 12時間で静かにならなかったので測らない"; exit 0; }
one() { local hd=$1 m=$2 k=$3 n=perf_${2}_${1}_$3
  snap "before $n"; echo "==> $n $(date +%T) others=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"
  ( cd $S/harness && timeout 3600 node $D4/b2a4_perf.js $S/$hd $m $Q/$n.json ) > $Q/$n.log 2>&1
  local e=$?; snap "after $n"; echo "EXIT $n $e end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^B2A4_PERF\|^ERR' $Q/$n.log | cut -c1-240; }
one $HD default 1; one $BHD strict 1; one $BHD legacy 1
one $BHD strict 2; one $BHD legacy 2; one $HD default 2
one $BHD legacy 3; one $HD default 3; one $BHD strict 3
echo "B2A4_Q_MEASURED $(date +%T)"
