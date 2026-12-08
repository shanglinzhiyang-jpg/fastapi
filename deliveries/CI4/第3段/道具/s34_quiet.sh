#!/bin/bash
# CI4 第3段.4：S34-T6 の静かな時間の測りなおし（観察。計画 CI4_S3_4_PLAN.md §6。もとの S34-T6 の判定は消さない）。
# s33_quiet.sh の写し。heavy.sh の予算の印（$L/run/<種類>.<pid>）を、この台本が起こした見張りの子の pid で2つ（zh 2つ＝17200 MiB。上限 13500 をこえる）置き、
#   heavy.sh を通す新しい試験を始めさせない（heavy.sh は変えない）。いま動いている試験が全部終わる（ほかの印が 0・道具の外のブラウザが 0）のを待ってから、
#   perf_a4（ヘッドレス）と browser_perf（ブラウザ）を heavy.sh を通さずに回す。終わったら印を消して見張りを止める。
#   印の pid は、この台本が生きている間だけ動く見張りの子（5 秒ごとにこの台本の pid を見る。最大 4 時間）。この台本が止まっても、見張りは 5 秒以内に終わり、
#   印は heavy.sh が「死んだ pid」として消す（ほかの試験を止めたままにしない）。
#   待つのは最大 3 時間。それまでに静かにならなければ、印を消して、ふつうに heavy.sh を通して回す（重なった数を書く。報告に書く）。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s34/q; mkdir -p $H; L=$S/locks
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; W4=$S/work/ci4a4; ST=$S/out/r76/pq_state.json; G2=$S/out/dot-npb.O57zg2.html; G4=$S/out/dot-npb.O57zg4.html
P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "S34_QUIET_RELEASE $(date +%T)"; }
trap 'cleanup; echo "S34_QUIET_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_q.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
ME=$$; holder() { local t=0; while kill -0 $ME 2>/dev/null && [ $t -lt 14400 ]; do sleep 5; t=$((t+5)); done; }
holder & P1=$!; holder & P2=$!; touch $L/run/zh.$P1 $L/run/zh.$P2; echo "S34_QUIET_HOLD $(date +%T) markers zh.$P1 zh.$P2"
others() { local n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); echo $((n + c)); }
t0=$(date +%s); quiet=0
while :; do o=$(others); [ "$o" = 0 ] && { quiet=1; break; }; [ $(( $(date +%s) - t0 )) -ge 10800 ] && break; sleep 20; done
echo "S34_QUIET_WAIT quiet=$quiet waited=$(( $(date +%s) - t0 ))s others=$(others) $(date +%T)"
[ $quiet = 1 ] || cleanup
# (1) ヘッドレス：perf_a4 を 157・162 の legacy・shadow で5周（周ごとに版の順を入れかえる。S34-T6 と同じ）
for k in 1 2 3 4 5; do if [ $((k % 2)) = 1 ]; then VS="157 162"; else VS="162 157"; fi
  for M in legacy shadow; do for V in $VS; do n=perf_${V}_${M}_$k
    echo "==> $n $(date +%T) others=[$(others)] quiet=$quiet load=$(cut -d' ' -f1 /proc/loadavg)"
    if [ $quiet = 1 ]; then timeout 1800 node $W4/perf_a4.js ../headless$V $M $H/$n.json > $H/$n.log 2>&1; else bash heavy.sh hl timeout 1800 node $W4/perf_a4.js ../headless$V $M $H/$n.json > $H/$n.log 2>&1; fi
    echo "EXIT $n $? end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^PERF' $H/$n.log | cut -c1-200; done; done; done
# (2) ブラウザ：browser_perf（3回）を O57zg2・O57zg4・O57zg2 の2つ目で6周（周ごとに順を1つずらす。S34-T6 と同じ）
f_of() { case $1 in zg4) echo $G4;; *) echo $G2;; esac; }
L3=(zg2 zg4 zg2b)
for k in 1 2 3 4 5 6; do for j in 0 1 2; do B=${L3[$(( (j + k - 1) % 3 ))]}; n=perf_${B}_$k
  echo "==> $n $(date +%T) others=[$(others)] quiet=$quiet load=$(cut -d' ' -f1 /proc/loadavg)"
  if [ $quiet = 1 ]; then timeout 2400 node $K/browser_perf.js $(f_of $B) $ST $H/$n.json 3 > $H/$n.log 2>&1; else bash heavy.sh browser timeout 2400 node $K/browser_perf.js $(f_of $B) $ST $H/$n.json 3 > $H/$n.log 2>&1; fi
  echo "EXIT $n $? end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^SUMMARY' $H/$n.log | cut -c1-200; done; done
