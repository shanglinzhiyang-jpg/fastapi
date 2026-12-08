#!/bin/bash
# CI4 本体B-1-3：b13_chain.sh の続き（ユーザーの指示 2026-12-08「B-1-3 の性能試験に専用の実行時間を確保し、重い試験が存在しない状態で正式測定」で、b13_chain.sh を 10:40 に止めたあとの続き）。
# ヘッドレスの列 b13t_a.sh の終わり（B13T_A_DONE）を待ち、静かな時間の列 b13_quiet2.sh（高負荷のまま測る道は無い）を回し、判定 b13_judge.py（版2）を回す。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; W=$S/work/ci4b13; O=$S/out/ci4b13; TB=/home/user/fastapi/deliveries/CI4/本体B/道具/b13
trap 'echo "B13CHAIN2_DONE $(date +%T)"' EXIT
t0=$(date +%s); while ! grep -aq 'B13T_A_DONE' $O/b13t_a.out 2>/dev/null; do [ $(( $(date +%s) - t0 )) -ge 10800 ] && { echo "STOP b13t_a が3時間で終わらない"; exit 1; }; sleep 20; done
echo "B13CHAIN2_A_END $(grep -a 'B13T_A_DONE' $O/b13t_a.out | tail -1) $(date +%T)"
bash $W/b13_quiet2.sh > $O/b13_quiet2.out 2>&1; echo "B13CHAIN2_Q_END rc=$? $(date +%T)"
python3 -I $TB/b13_judge.py $O/t $O/q $O/b13_quiet2.out > $O/b13_judge.txt 2>&1; echo "EXIT judge $?"; grep -a 'まとめ' $O/b13_judge.txt | cut -c1-600
