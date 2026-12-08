#!/bin/bash
# CI4 第3段.3：S33-T5（S32-T6 ブラウザのやり直し。S32-T11 の指摘2）の「静かな時間」を作って browser_perf を測る。計画 CI4_S3_3_PLAN.md §2・§4。
# 作り方：heavy.sh の予算の印（$L/run/<種類>.<pid>）を、この台本が起こした見張りの子の pid で2つ（zh 2つ＝17200 MiB。上限 13500 をこえる）置く。
#   こうすると、heavy.sh を通す新しい試験は（古い版の heavy.sh で待っている物も）どれも始められない。heavy.sh は変えない。
#   いま動いている試験が全部終わる（ほかの印が 0・道具の外のブラウザが 0）のを待ってから、browser_perf を heavy.sh を通さずに回す。終わったら印を消して sleep を止める。
#   印の pid は、この台本が生きている間だけ動く見張りの子（5 秒ごとにこの台本の pid を見る。最大 4 時間）。この台本が kill -9 などで止まっても、
#   見張りは 5 秒以内に終わり、印は heavy.sh が「死んだ pid」として消す（ほかの試験を止めたままにしない）。
#   待つのは最大 3 時間。それまでに静かにならなければ、印を消して、ふつうに heavy.sh を通して回す（重なった数を書く。報告に書く）。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s33/b; mkdir -p $H; L=$S/locks
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; ST=$S/out/r76/pq_state.json; G1=$S/out/dot-npb.O57zg1.html; G2=$S/out/dot-npb.O57zg2.html
P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "S33_QUIET_RELEASE $(date +%T)"; }
trap 'cleanup; echo "S33_QUIET_DONE $(date +%T)"' EXIT
ME=$$; holder() { local t=0; while kill -0 $ME 2>/dev/null && [ $t -lt 14400 ]; do sleep 5; t=$((t+5)); done; }
holder & P1=$!; holder & P2=$!; touch $L/run/zh.$P1 $L/run/zh.$P2; echo "S33_QUIET_HOLD $(date +%T) markers zh.$P1 zh.$P2"
# 動いているほかの試験：印（自分の2つを除く、pid が生きている物）と、道具の外のブラウザ本体
others() { local n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); echo $((n + c)); }
t0=$(date +%s); quiet=0
while :; do o=$(others); [ "$o" = 0 ] && { quiet=1; break; }; [ $(( $(date +%s) - t0 )) -ge 10800 ] && break; sleep 20; done
echo "S33_QUIET_WAIT quiet=$quiet waited=$(( $(date +%s) - t0 ))s others=$(others) $(date +%T)"
[ $quiet = 1 ] || cleanup   # 静かにならなかったときは、印を消してから heavy.sh を通して回す（印を持ったままだと heavy.sh が始められない）
f_of() { case $1 in zg2) echo $G2;; *) echo $G1;; esac; }
L3=(zg1 zg2 zg1b)
for k in 1 2 3 4 5 6; do for j in 0 1 2; do B=${L3[$(( (j + k - 1) % 3 ))]}; n=perf_${B}_$k
  echo "==> $n $(date +%T) quiet=$quiet others=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"
  if [ $quiet = 1 ]; then timeout 2400 node $K/browser_perf.js $(f_of $B) $ST $H/$n.json 3 > $H/$n.log 2>&1; else bash heavy.sh browser timeout 2400 node $K/browser_perf.js $(f_of $B) $ST $H/$n.json 3 > $H/$n.log 2>&1; fi
  echo "EXIT $n $? end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^SUMMARY' $H/$n.log | cut -c1-200; done; done
# S33-T4 の観察（セーブの時間・CDP のヒープ）も、同じ静かな時間に1回ずつ測る（計画 §2 S33-T4。判定には使わない）
D3=/home/user/fastapi/deliveries/CI4/第3段/道具; IN=$S/work/s32/in
for y in 1y 2y; do for B in zg1 zg2; do n=uiq_${B}_$y; [ -f $IN/s32_$y.json ] || continue
  echo "==> $n $(date +%T) quiet=$quiet others=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"
  if [ $quiet = 1 ]; then timeout 2400 node $D3/s33_ui.js $(f_of $B) $IN/s32_$y.json $H/$n.json > $H/$n.log 2>&1; else bash heavy.sh browser timeout 2400 node $D3/s33_ui.js $(f_of $B) $IN/s32_$y.json $H/$n.json > $H/$n.log 2>&1; fi
  echo "EXIT $n $? end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^S33_UI' $H/$n.log | cut -c1-260; done; done
