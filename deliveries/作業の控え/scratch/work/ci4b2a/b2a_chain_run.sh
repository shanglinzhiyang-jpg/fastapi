#!/bin/bash
# CI4 本体B-2a：組み立てと試験の列の順番（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §0・§5）。書いた時刻はファイルの保存の時刻を見ること。
#  1. 土台の確かめ：zg7 なら合わせ版の判定（out/m7/t/m7_judge.txt の M7_SUMMARY）が FAIL 0・UNVERIFIED 0。zg6 なら納品105 の判定（out/m6/t/m6_judge.txt）。そうでなければ何もしない。
#  2. 組み立て（build_b2a.sh b2a。heavy.sh は通さない。rbc.sh の中で nice -n 10）。HTML・ヘッドレス・t1_build.json ができていなければ止める。
#  3. ヘッドレスの列 1・2 とブラウザの列を並べて回す（重い試験の数は heavy.sh が決める）。
#  4. 3つが終わったら、静かな時間の列（T12 の時間）を回す。
#  5. 判定（b2a_judge.py）。T14（回帰試験）・T15（独立した審査）は、このあとで出力を置いてから、判定をもう一度回す（それまでは UNVERIFIED）。
# 使い方：B2A_BASE=zg7 bash b2a_chain.sh > $S/out/ci4b2a/b2a_chain.out 2>&1（この台本と列の台本は $S/work/ci4b2a に写して回す。回している台本は直さない）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き/b2a_env.sh || exit 2
W=$S/work/ci4b2a; O=$S/out/ci4b2a; mkdir -p $W $O
trap 'echo "B2A_CHAIN_DONE $(date +%T)"' EXIT
case $B2A_BASE in zg7) J=$S/out/m7/t/m7_judge.txt; P=M7_SUMMARY ;; zg6) J=$S/out/m6/t/m6_judge.txt; P=M6_SUMMARY ;; esac
grep -aq "^$P {\"PASS\": [0-9]*, \"FAIL\": 0, \"UNVERIFIED\": 0}" $J 2>/dev/null || { echo "STOP 土台（$BN）の判定が全部合格でない、または無い：$J"; exit 1; }
echo "B2A_CHAIN_BASE $BN $BHD ok $(date +%T)"
for f in build_b2a.sh b2a_lane_a1.sh b2a_lane_a2.sh b2a_lane_b.sh b2a_quiet.sh; do cp $D/$f $W/ || exit 1; done; echo "B2A_CHAIN_COPY $(cd $W && sha256sum build_b2a.sh b2a_lane_*.sh b2a_quiet.sh | cut -c1-12 | tr '\n' ' ')"
# 2. 組み立て
echo "==> build $(date +%T)"; ( cd $S && timeout 3600 bash $W/build_b2a.sh b2a $NAME $HD $BN $BHD ) > $O/build.log 2>&1; echo "EXIT build $? end=$(date +%T)"
grep -aE "SYNTAX|EXIT rbc|T1_BUILD|refused|STOP|BUILD_B2A_DONE" $O/build.log | tail -6 | cut -c1-300
[ -f $F1 ] && [ -f $S/$HD/engine.js ] && [ -f $O/build_$NAME/t1_build.json ] || { echo "STOP 組み立てができていない"; exit 1; }
cp $O/build_$NAME/t1_build.json $H/
# 3. 列
B2A_BASE=$B2A_BASE bash $W/b2a_lane_a1.sh > $O/lane_a1.out 2>&1 & PA1=$!
B2A_BASE=$B2A_BASE bash $W/b2a_lane_a2.sh > $O/lane_a2.out 2>&1 & PA2=$!
B2A_BASE=$B2A_BASE bash $W/b2a_lane_b.sh > $O/lane_b.out 2>&1 & PB=$!
wait $PA1; echo "B2A_CHAIN_A1_END $(date +%T)"; wait $PA2; echo "B2A_CHAIN_A2_END $(date +%T)"; wait $PB; echo "B2A_CHAIN_B_END $(date +%T)"
# 4. 静かな時間
B2A_BASE=$B2A_BASE bash $W/b2a_quiet.sh > $O/b2a_quiet.out 2>&1; echo "B2A_CHAIN_Q_END $(date +%T)"
# 5. 判定
python3 -I $D/b2a_judge.py $H > $H/b2a_judge.txt 2>&1; echo "EXIT judge $?"; cut -c1-300 $H/b2a_judge.txt
