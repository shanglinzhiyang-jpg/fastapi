#!/bin/bash
# CI4 本体B-2a-3：T12 の測りなおし（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §4 D1）。b2a3_quiet.sh（版1）の写し。変えたのは次の3つだけ（基準・並べ方・道具は同じ）：
#   (1) 出力の場所を $S/out/ci4b2a3/q2 にした（版1の q は残す）。まとめは同じく t/t12_perf.json（版1は t12_perf_v1_ディスク作業が重なった.json に名前を変えて残した）。
#   (2) 静かになる条件をきびしくした：heavy.sh の印・道具の外のブラウザ・heavy.sh の外の node に加えて、ディスクを大きく読む・書くプロセス（python3・du・find・gzip・tar・rsync）も 0 本を待つ。
#       （版1では、測っているあいだに作業者のディスクの調べ〔dedupe.py --dry など〕が重なった。D1）
#   (3) 集計のメモリ mem.json は測りなおさず、版1の q/mem.json を q2 に写して使う（時間の測りではなく、静かな時間の外の列 1 で測った物）。
#   (4) 呼ぶ所：prg0_q_chain.sh が呼ぶ prg0_quiet.sh の包み（PRG2/道具/prg0/prg0_quiet.sh の前に、回帰試験の一時停止の印があるあいだに回す）。
# 以下は版1の説明。
# CI4 本体B-2a-3：T12（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §2 T12・§3）。B-2a-2 の b2a2_quiet.sh（審査 B2A2-T15 の指摘5 の直しのあとの版）を写して、版・出力の場所・まとめの道具を B-2a-3 にした。中身の手順は同じ。
# （B-2a-2 の版の1行目） CI4 本体B-2a-2：T12（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 T12。B-2a の b2a_quiet.sh を写して、版・出力の場所・まとめの道具を B-2a-2 にした。中身の手順は同じ）。B-2a の T12 の時間（計画 §4 の T12「strict と legacy の1日の処理の時間の比（3回の中央値）が 1.05 以下」）を、ほかの重い試験が 0 本の静かな時間に回す。
# 本体B-1-3 の b13_quiet.sh と同じ静かな時間の作り方：heavy.sh の予算の印（$L/run/<種類>.<pid>）を、この台本が起こした見張りの子の pid で2つ置き、
#   heavy.sh を通す新しい試験を始めさせない（heavy.sh は変えない）。いま動いている試験が全部終わる（ほかの印が 0・道具の外のブラウザが 0）のを待ってから、
#   b2a_perf.js time を heavy.sh を通さずに回す。終わったら印を消して見張りを止める。
#   ユーザーの指示（2026-12-08）「重い試験が存在しない状態で正式測定。3時間待っても高負荷のまま測定する方法は避ける」により、静かになるまで待つ（最大 12 時間）。
#   12 時間で静かにならなければ、何も測らずに止める（t12_perf.json に quiet=0 と書き、時間の比は null。判定は不合格と書かず、測っていないことを報告に書く）。高負荷のまま測る道は無い。
# 並べ方：1回ごとに別のプロセス、周ごとに legacy と strict の順を入れかえて3周（1周目 legacy→strict、2周目 strict→legacy、3周目 legacy→strict）。
# 集計のメモリ（mem.json）はヘッドレスの列 1（b2a3_lane_a1.sh）が書く。ここで t12_perf.json にまとめる。書いた時刻はファイルの保存の時刻を見ること。
# 直し（2026-12-08。独立した審査 B2A2-T15 の指摘5「静かかどうかの確かめが heavy.sh の外の node を見ていない」による。測る前に入れた。保存の時刻を見ること）：
#   ・ほかの重い試験の数に、heavy.sh の外の node のプロセス（コマンドが「node 」で始まるもの）の数も足す（静かになる条件をきびしくしただけ。合格の基準は変えない）。
#   ・待ちの終わり・各回の前と後に、負荷（/proc/loadavg）と CPU の多いプロセスの上位を $Q/procs.log に書く（あとで静かだったことを確かめられるように）。
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_env.sh || exit 2
Q=$S/out/ci4b2a3/q2; mkdir -p $Q
[ -f $Q/mem.json ] || cp $S/out/ci4b2a3/q/mem.json $Q/mem.json   # 集計のメモリ（列 1 の b2a3_lane_a1.sh が版1の q に書いた物。時間ではないので測りなおさない）
L=$S/locks; P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "B2A_Q_RELEASE $(date +%T)"; }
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
if [ $quiet != 1 ]; then echo "B2A_Q_NOT_QUIET 12時間で静かにならなかったので測らない"; python3 -I $D3/b2a3_compose.py t12 $Q $H/t12_perf.json; python3 -I -c "import json,sys; p=sys.argv[1]; o=json.load(open(p)); o['quiet']=0; o['ratioMedian3']=None; json.dump(o,open(p,'w'),ensure_ascii=False,indent=1)" $H/t12_perf.json; exit 3; fi
one() { local m=$1 k=$2 n=perf_${1}_$2
  snap "before $n"; echo "==> $n $(date +%T) others=[$(others)] quiet=$quiet load=$(cut -d' ' -f1 /proc/loadavg)"
  ( cd $S/harness && timeout 1800 node $D/b2a_perf.js $S/$HD time $m $Q/$n.json ) > $Q/$n.log 2>&1
  local e=$?; snap "after $n"; echo "EXIT $n $e end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"; grep -a '^B2A_PERF\|^ERR' $Q/$n.log | cut -c1-240; }
one legacy 1; one strict 1; one strict 2; one legacy 2; one legacy 3; one strict 3
python3 -I $D3/b2a3_compose.py t12 $Q $H/t12_perf.json
python3 -I -c "import json,sys; p=sys.argv[1]; o=json.load(open(p)); o['quiet']=int(sys.argv[2]); json.dump(o,open(p,'w'),ensure_ascii=False,indent=1)" $H/t12_perf.json $quiet
