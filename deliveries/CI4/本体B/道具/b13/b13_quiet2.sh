#!/bin/bash
# CI4 本体B-1-3：B13-T9（性能）の正式の測り。ユーザーの指示（2026-12-08 10時40分ごろ）「B-1-3 の性能試験に専用の実行時間を確保し、重い試験が存在しない状態で正式測定。
#   3時間待っても高負荷のまま測定する方法は避ける」による、b13_quiet.sh の作りなおし（測るもの・並べ方・基準は同じ）。書いた時刻はファイルの保存の時刻を見ること。
# b13_quiet.sh からの変更：
#  (1) 3時間たっても静かにならないときに heavy.sh を通して（高負荷のまま）測る道を消した。静かになるまで待つ（最大 12 時間）。12 時間で静かにならなければ、何も測らずに止める（判定は未確認）。
#  (2) ヘッドレスの B13-T9（perf_a4 を版・モードの順を入れかえて5周。b13t_a.sh と同じ道具・同じ並べ方）も、この静かな時間に正式に測る（out/ci4b13/q/hl）。
#      ヘッドレスの列 b13t_a.sh が高負荷のなかで測った値（out/ci4b13/t/a/perf_*）は消さず、参考として判定の表に並べる。
#  静かな時間の作り方は同じ：heavy.sh の予算の印を、この台本が起こした見張りの子の pid で2つ置き（合計が上限をこえる）、heavy.sh を通す新しい試験を始めさせない。
#  回帰試験は heavy.sh 版2.7 の一時停止（$L/pause_reg）でも止まっている。いま動いている試験が全部終わる（ほかの印が 0・道具の外のブラウザが 0）のを待ってから測る。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b13/q; HQ=$H/hl; mkdir -p $H $HQ; L=$S/locks
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; G=/home/user/fastapi/deliveries/CI4/本体A-2/道具/browser_perf_gc.js; W4=$S/work/ci4a4
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; F3=$S/out/dot-npb.O57zg3.html; F5=$S/out/dot-npb.O57zg5.html
P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "B13_Q_RELEASE $(date +%T)"; }
trap 'cleanup; echo "B13_Q_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_q2.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $STS ] || { echo "EXIT inputs FAIL（shadow のセーブが無い）"; exit 1; }
echo "SHA_BEFORE $(sha256sum $F3 $F5 $ST $STS | cut -c1-16 | tr '\n' ' ')"
echo "B13_Q2_PAUSE_REG $( [ -e $L/pause_reg ] && echo on || echo off )"
ME=$$; holder() { local t=0; while kill -0 $ME 2>/dev/null && [ $t -lt 86400 ]; do sleep 5; t=$((t+5)); done; }
holder & P1=$!; holder & P2=$!; touch $L/run/zh.$P1 $L/run/zh.$P2; echo "B13_Q_HOLD $(date +%T) markers zh.$P1 zh.$P2"
others() { local n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); echo $((n + c)); }
t0=$(date +%s); quiet=0
while :; do o=$(others); [ "$o" = 0 ] && { quiet=1; break; }; [ $(( $(date +%s) - t0 )) -ge 43200 ] && break; sleep 20; done
echo "B13_Q_WAIT quiet=$quiet waited=$(( $(date +%s) - t0 ))s others=$(others) $(date +%T)"
[ $quiet = 1 ] || { echo "B13_Q_NOT_QUIET 12時間で静かにならなかったので測らない（高負荷のまま測らない。B13-T9 は未確認）"; exit 3; }
# (2) ヘッドレス（b13t_a.sh と同じ道具・同じ並べ方：周 k ごとに legacy・shadow、版 160・164）
for k in 1 2 3 4 5; do for M in legacy shadow; do for V in 160 164; do n=hl_perf_${V}_${M}_$k
  echo "==> $n $(date +%T) others=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"
  timeout 1800 node $W4/perf_a4.js ../headless$V $M $HQ/perf_${V}_${M}_$k.json > $HQ/perf_${V}_${M}_$k.log 2>&1
  echo "EXIT $n $? end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a 'PERF\|^ERR' $HQ/perf_${V}_${M}_$k.log | tail -1 | cut -c1-200; done; done; done
# ブラウザ（b13_quiet.sh と同じ：同じセーブ・4つを6周、周ごとに順を1つずらす。版は O57zg3・O57zg5 legacy・O57zg5 shadow・O57zg3 の2つ目）
f_of() { case $1 in zg3|zg3b) echo $F3;; *) echo $F5;; esac; }
s_of() { case $1 in zg5sh) echo $STS;; *) echo $ST;; esac; }
L4=(zg3 zg5 zg5sh zg3b)
one() { local tool=$1 n=$2 B=$3
  echo "==> $n $(date +%T) others=[$(others)] quiet=$quiet load=$(cut -d' ' -f1 /proc/loadavg)"
  timeout 2400 node $tool $(f_of $B) $(s_of $B) $H/$n.json 3 > $H/$n.log 2>&1
  echo "EXIT $n $? end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^SUMMARY' $H/$n.log | cut -c1-200; }
for k in 1 2 3 4 5 6; do for j in 0 1 2 3; do B=${L4[$(( (j + k - 1) % 4 ))]}; one $K/browser_perf.js perf_${B}_$k $B; done; done
for k in 1 2 3 4 5 6; do for j in 0 1 2 3; do B=${L4[$(( (j + k - 1) % 4 ))]}; one $G gc_${B}_$k $B; done; done
echo "SHA_AFTER $(sha256sum $F3 $F5 $ST $STS | cut -c1-16 | tr '\n' ' ')"
