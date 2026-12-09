#!/bin/bash
# CI4 PRG2 PRG-2（prg1_quiet.sh の写し。計画 §10 D22）：P12 の性能を静かな時間に測る台本（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P12・§10 D8・D9）。書いた時刻はファイルの保存の時刻を見ること。
# PRG-1 の写し：prg0_quiet.sh と同じ作り方（版・土台は prg1_env.sh。測る道具は PRG-0 の prg0_perf.js、まとめは prg1_compose.py）。呼ぶ所はこの段の正式の回の順番の台本（計画 §10 D16）。
# 本体B-2a-3 の b2a3_quiet.sh（審査 B2A2-T15 の指摘5 の直しのあとの版）と同じ静かな時間の作り方：
#   heavy.sh の予算の印（$L/run/zh.<pid>）を、この台本が起こした見張りの子の pid で2つ置き、heavy.sh を通す新しい試験を始めさせない（heavy.sh は変えない）。
#   いま動いている試験が全部終わる（ほかの印 0・道具の外のブラウザ 0・heavy.sh の外の node 0）のを待ってから、prg0_perf.js を heavy.sh を通さずに回す。終わったら印を消す。
#   ユーザーの指示（2026-12-08）「重い試験が存在しない状態で正式測定。3時間待っても高負荷のまま測定する方法は避ける」により、静かになるまで待つ（最大 12 時間）。
#   12 時間で静かにならなければ何も測らない（p12_perf.json に quiet=0。判定は「未確認」。高負荷のまま測る道は無い）。
# 呼ぶ所：prg0_q_chain.sh（r130 が終わったあと・r116〜r125 の再開の前。回帰試験の一時停止の印 locks/pause_reg があるあいだ）。
# 並べ方（計画 §10 D8 の P12）：1回ごとに別のプロセス。周ごとに順を入れかえて3周。
#   1周目 土台の呼ばない → 新の呼ばない → 新の呼ぶ、2周目 新の呼ぶ → 新の呼ばない → 土台の呼ばない、3周目 1周目と同じ。
#   そのあと 1球の文を作る時間（row・30 試合）と、辞書とメモのメモリ（mem・12 試合。D30 から prg2_perf.js の --warmAll 1＝照らしの控えを全部の文面で作ってから測る。道具の版3）。まとめは prg0_compose.py p12。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2e/prg2_env.sh || exit 2
L=$S/locks; P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "PRG2_Q_RELEASE $(date +%T)"; }
trap 'cleanup; echo "PRG2_Q_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $Q/inputs_q.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
for x in $HD $BHD; do [ -f $S/$x/engine.js ] || { echo "STOP $x が無い"; exit 1; }; done
ME=$$; holder() { local t=0; while kill -0 $ME 2>/dev/null && [ $t -lt 86400 ]; do sleep 5; t=$((t+5)); done; }
exec 9>$L/mutex; flock 9; holder & P1=$!; holder & P2=$!; touch $L/run/zh.$P1 $L/run/zh.$P2; flock -u 9; exec 9>&-
echo "PRG2_Q_HOLD $(date +%T) markers zh.$P1 zh.$P2"
others() { local n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); local d; d=$(pgrep -f '^node ' 2>/dev/null | wc -l); echo $((n + c + d)); }
snap() { { echo "--- $1 $(date +%T) load=$(cat /proc/loadavg)"; ps -eo pid,pcpu,etimes,args --sort=-pcpu | grep -v ' ps -eo ' | head -8 | cut -c1-200; } >> $Q/procs.log; }
t0=$(date +%s); quiet=0
while :; do o=$(others); [ "$o" = 0 ] && { quiet=1; break; }; [ $(( $(date +%s) - t0 )) -ge 43200 ] && break; sleep 20; done
snap wait_end; echo "PRG2_Q_WAIT quiet=$quiet waited=$(( $(date +%s) - t0 ))s others=$(others) $(date +%T)"
if [ $quiet != 1 ]; then echo "PRG2_Q_NOT_QUIET 12時間で静かにならなかったので測らない"; python3 -I $T/prg2_compose.py p12 $Q $H/p12_perf.json 0; exit 3; fi
one() { local hd=$1 m=$2 k=$3 n=perf_${1}_${2}_$3
  snap "before $n"; echo "==> $n $(date +%T) others=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"
  ( cd $S/harness && timeout 1800 node $T0/prg0_perf.js $S/$hd time $m $Q/$n.json ) > $Q/$n.log 2>&1
  local e=$?; snap "after $n"; echo "EXIT $n $e end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^PRG0_PERF\|^ERR' $Q/$n.log | cut -c1-240; }
one $BHD nocall 1; one $HD nocall 1; one $HD call 1
one $HD call 2; one $HD nocall 2; one $BHD nocall 2
one $BHD nocall 3; one $HD nocall 3; one $HD call 3
snap "before row"; echo "==> row $(date +%T) others=[$(others)]"
( cd $S/harness && timeout 1800 node $T0/prg0_perf.js $S/$HD row $Q/row.json --games 30 ) > $Q/row.log 2>&1; echo "EXIT row $? end=$(date +%T) others_end=[$(others)]"; grep -a '^PRG0_ROW\|^ERR' $Q/row.log | cut -c1-300
snap "before mem"; echo "==> mem $(date +%T) others=[$(others)]"
( cd $S/harness && timeout 1800 node --expose-gc $T/prg2_perf.js $S/$HD mem $Q/mem.json --games 12 --warmAll 1 ) > $Q/mem.log 2>&1; echo "EXIT mem $? end=$(date +%T) others_end=[$(others)]"; grep -a '^PRG0_MEM\|^ERR' $Q/mem.log | cut -c1-300
snap end
python3 -I $T/prg2_compose.py p12 $Q $H/p12_perf.json $quiet
