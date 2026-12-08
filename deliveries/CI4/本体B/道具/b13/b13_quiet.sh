#!/bin/bash
# CI4 本体B-1-3：B13-T9 のブラウザ（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §5 の B13-T9。本体B-1 の §8.5 の B1-T9 ブラウザと同じ基準）を、ほかの重い試験が 0 本の静かな時間の列で回す。
# 本体A-5 の a5_quiet.sh の写し（静かな時間の作り方は同じ）。heavy.sh の予算の印（$L/run/<種類>.<pid>）を、この台本が起こした見張りの子の pid で2つ置き、
#   heavy.sh を通す新しい試験を始めさせない（heavy.sh は変えない）。いま動いている試験が全部終わる（ほかの印が 0・道具の外のブラウザが 0）のを待ってから、
#   browser_perf（3回）と browser_perf_gc（3回）を heavy.sh を通さずに回す。終わったら印を消して見張りを止める。
#   待つのは最大 3 時間。それまでに静かにならなければ、印を消して、ふつうに heavy.sh を通して回す（重なった数を書く。判定は「未確認」）。
# 測るものと並べ方は本体B-1-2 の b12t_b.sh の B12-T9 の部分と同じ（同じセーブ・4つを6周、周ごとに順を1つずらす）。版は O57zg3（前の版）・O57zg5 legacy・O57zg5 shadow・O57zg3 の2つ目（測りの幅）。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b13/q; mkdir -p $H; L=$S/locks
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; G=/home/user/fastapi/deliveries/CI4/本体A-2/道具/browser_perf_gc.js
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; F3=$S/out/dot-npb.O57zg3.html; F5=$S/out/dot-npb.O57zg5.html
P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "B13_Q_RELEASE $(date +%T)"; }
trap 'cleanup; echo "B13_Q_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_q.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $STS ] || { echo "EXIT inputs FAIL（shadow のセーブが無い）"; exit 1; }
echo "SHA_BEFORE $(sha256sum $F3 $F5 $ST $STS | cut -c1-16 | tr '\n' ' ')"
ME=$$; holder() { local t=0; while kill -0 $ME 2>/dev/null && [ $t -lt 21600 ]; do sleep 5; t=$((t+5)); done; }
holder & P1=$!; holder & P2=$!; touch $L/run/zh.$P1 $L/run/zh.$P2; echo "B13_Q_HOLD $(date +%T) markers zh.$P1 zh.$P2"
others() { local n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); echo $((n + c)); }
t0=$(date +%s); quiet=0
while :; do o=$(others); [ "$o" = 0 ] && { quiet=1; break; }; [ $(( $(date +%s) - t0 )) -ge 10800 ] && break; sleep 20; done
echo "B13_Q_WAIT quiet=$quiet waited=$(( $(date +%s) - t0 ))s others=$(others) $(date +%T)"
[ $quiet = 1 ] || cleanup
f_of() { case $1 in zg3|zg3b) echo $F3;; *) echo $F5;; esac; }
s_of() { case $1 in zg5sh) echo $STS;; *) echo $ST;; esac; }
L4=(zg3 zg5 zg5sh zg3b)
one() { local tool=$1 n=$2 B=$3
  echo "==> $n $(date +%T) others=[$(others)] quiet=$quiet load=$(cut -d' ' -f1 /proc/loadavg)"
  if [ $quiet = 1 ]; then timeout 2400 node $tool $(f_of $B) $(s_of $B) $H/$n.json 3 > $H/$n.log 2>&1; else bash heavy.sh browser timeout 2400 node $tool $(f_of $B) $(s_of $B) $H/$n.json 3 > $H/$n.log 2>&1; fi
  echo "EXIT $n $? end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^SUMMARY' $H/$n.log | cut -c1-200; }
for k in 1 2 3 4 5 6; do for j in 0 1 2 3; do B=${L4[$(( (j + k - 1) % 4 ))]}; one $K/browser_perf.js perf_${B}_$k $B; done; done
for k in 1 2 3 4 5 6; do for j in 0 1 2 3; do B=${L4[$(( (j + k - 1) % 4 ))]}; one $G gc_${B}_$k $B; done; done
echo "SHA_AFTER $(sha256sum $F3 $F5 $ST $STS | cut -c1-16 | tr '\n' ' ')"
