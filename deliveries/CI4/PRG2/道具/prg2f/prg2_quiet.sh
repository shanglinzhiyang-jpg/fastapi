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
# D45（PRG-2.4・試験の前に書いた。計画 §10 D45 の P12 の測り方。線 1.05・中央値どうしは変えない）：
#   (1) 測る前に、headless172f の呼ばない・呼ぶの各 1 シーズンを node --cpu-prof・--trace-gc で取る（$Q/prof。比の判定には使わない。原因の確かめだけ）。
#   (2) 回数は 3 から 5 に増やす。A＝土台の呼ばない・B＝新の呼ばない・C＝新の呼ぶ。5 組の順はラテン方格 ABC・BCA・CAB・ACB・BAC。外れ値は外さない（5 回の中央値）。
#   (3) 各回の間、10 秒ごとにほかの重い試験・ブラウザ・ほかの node を数える（自分の node は数えない）。組の 3 回のどれかで 1 回でも 0 でなければ、その組の 3 つの出力を
#       $Q/overlap_g<組>_t<回> に移して（捨てない）、静かになるのを待ってから組を最初から回しなおす。5 回やりなおしても重なるなら止め、p12 は「未確認」（quiet=0）にする。
#   まとめ（prg2_compose.py p12）は PRG2_P12_K=5 で 5 回の中央値を出す。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2f/prg2_env.sh   # D46：prg2f の値（O57zh4h） || exit 2
export PRG2_P12_K=5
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
others_ex() { local ex=$1 n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); local d; d=$(pgrep -f '^node ' 2>/dev/null | grep -vx "$ex" | wc -l); echo $((n + c + d)); }
# 1 回：node を直に子にして、10 秒ごとにほかを数える。重なったら 1 を返す（出力は残す）
watch1() { local n=$1; shift; snap "before $n"; echo "==> $n $(date +%T) others=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"
  ( cd $S/harness && exec "$@" ) > $Q/$n.log 2>&1 & local cp=$! t=0 ov=0 o
  while kill -0 $cp 2>/dev/null; do o=$(others_ex $cp); [ "$o" != 0 ] && { ov=1; echo "$(date +%T) others=$o" >> $Q/$n.overlap; }; sleep 10; t=$((t+10)); [ $t -ge 2400 ] && { kill $cp; echo "TIMEOUT $n" >> $Q/$n.overlap; ov=1; }; done
  wait $cp; local e=$?; snap "after $n"; echo "EXIT $n $e end=$(date +%T) overlap=$ov others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^PRG0_PERF\|^ERR' $Q/$n.log | cut -c1-240; [ $e = 0 ] || ov=1; return $ov; }
waitq() { local t0=$(date +%s); while [ "$(others)" != 0 ]; do [ $(( $(date +%s) - t0 )) -ge 43200 ] && return 1; sleep 20; done; return 0; }
# (1) プロファイル（判定に使わない）
mkdir -p $Q/prof
for m in nocall call; do watch1 prof_${HD}_$m node --cpu-prof --cpu-prof-dir=$Q/prof/$m --trace-gc $T0/prg0_perf.js $S/$HD time $m $Q/prof/prof_${HD}_$m.json || echo "NOTE prof_$m は重なった（判定に使わないので回しなおさない）"; done
gzip -f $Q/prof_${HD}_*.log 2>/dev/null
# (2) 5 組（ラテン方格）
hdOf() { case $1 in A) echo $BHD;; *) echo $HD;; esac; }; mOf() { case $1 in C) echo call;; *) echo nocall;; esac; }
g=0; allq=1
for ord in ABC BCA CAB ACB BAC; do g=$((g+1)); try=1
  while :; do ov=0
    for x in $(echo $ord | sed 's/./& /g'); do h=$(hdOf $x); m=$(mOf $x); n=perf_${h}_${m}_$g
      watch1 $n node $T0/prg0_perf.js $S/$h time $m $Q/$n.json || ov=1; done
    [ $ov = 0 ] && { echo "GROUP $g $ord OK try=$try"; break; }
    d=$Q/overlap_g${g}_t$try; mkdir -p $d; for x in A B C; do h=$(hdOf $x); m=$(mOf $x); mv $Q/perf_${h}_${m}_$g.* $d/ 2>/dev/null; done
    echo "GROUP $g $ord OVERLAP try=$try → $d に移した"; try=$((try+1))
    [ $try -gt 5 ] && { echo "GROUP $g 5 回重なったので止める"; allq=0; break 2; }
    waitq || { echo "GROUP $g 静かにならない"; allq=0; break 2; }
  done
done
[ $allq = 1 ] || quiet=0
snap "before row"; echo "==> row $(date +%T) others=[$(others)]"
( cd $S/harness && timeout 1800 node $T0/prg0_perf.js $S/$HD row $Q/row.json --games 30 ) > $Q/row.log 2>&1; echo "EXIT row $? end=$(date +%T) others_end=[$(others)]"; grep -a '^PRG0_ROW\|^ERR' $Q/row.log | cut -c1-300
snap "before mem"; echo "==> mem $(date +%T) others=[$(others)]"
( cd $S/harness && timeout 1800 node --expose-gc $T/prg2_perf.js $S/$HD mem $Q/mem.json --games 12 --warmAll 1 ) > $Q/mem.log 2>&1; echo "EXIT mem $? end=$(date +%T) others_end=[$(others)]"; grep -a '^PRG0_MEM\|^ERR' $Q/mem.log | cut -c1-300
snap end
python3 -I $T/prg2_compose.py p12 $Q $H/p12_perf.json $quiet
