#!/bin/bash
# CI4 本体B-1-3：試験の列の順番（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §7 の 3・§8.2）。
# 作る前の確かめ (i)(ii) の結果（b13pre_lane.out の B13PRE_RESULT）を待ち、ok=1 なら、ヘッドレスの列（b13t_a.sh）とブラウザの列（性能を除く。b13t_b.sh）を並べて回し
# （確かめの種 401 の列 b13val_lane.sh は b13pre_lane.sh が続けて回す。重い試験の数は heavy.sh が決める）、両方が終わったら静かな時間の列（b13_quiet.sh）を回す。
# ok=0 なら何も回さない。最大 3 時間待って結果が無ければ止める。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; W=$S/work/ci4b13; O=$S/out/ci4b13
trap 'echo "B13CHAIN_DONE $(date +%T)"' EXIT
t0=$(date +%s); r=
while :; do r=$(grep -ao 'B13PRE_RESULT ok=[01]' $O/b13pre_lane.out 2>/dev/null | tail -1); [ -n "$r" ] && break; [ $(( $(date +%s) - t0 )) -ge 10800 ] && break; sleep 30; done
echo "B13CHAIN_PRE [$r] $(date +%T)"
[ "$r" = "B13PRE_RESULT ok=1" ] || { echo "STOP 作る前の確かめが期待どおりでない（または結果が無い）ので、試験の列を回さない"; exit 0; }
bash $W/b13t_a.sh > $O/b13t_a.out 2>&1 & PA=$!
bash $W/b13t_b.sh > $O/b13t_b.out 2>&1 & PB=$!
wait $PA; echo "B13CHAIN_A_END $(date +%T)"; wait $PB; echo "B13CHAIN_B_END $(date +%T)"
bash $W/b13_quiet.sh > $O/b13_quiet.out 2>&1; echo "B13CHAIN_Q_END $(date +%T)"
