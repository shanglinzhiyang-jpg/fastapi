#!/bin/bash
# CI4 本体B-2a-7：試験の列（計画 deliveries/CI4/本体B/CI4_BODY_B2a7_PLAN.md §3 の T2〜T4 と判定）。b2a6/b2a6_lanes.sh を写して版の名前・出力の場所・ブラウザの道具（b2a7_ui.js）・判定の台本を変えた。heavy.sh を通す。書いた時刻はファイルの保存の時刻を見ること。
#  bash b2a7_lanes.sh hl|ui|t7|judge|all   （1つずつ順に回す。Chromium は同時に1つ。T5 は回帰試験 r135、T6 は独立した審査）
# 版：O57zh3f・headless171f。土台：O57zh3e・headless171e。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
NAME=O57zh3f; HD=headless171f; BN=O57zh3e; BHD=headless171e
H=$S/out/ci4b2a7/t; BD=$S/out/ci4b2a7/build_O57zh3f; mkdir -p $H
D6=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a6; D7=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a7; D5=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a5
F0=$S/out/dot-npb.$BN.html; F1=$S/out/dot-npb.$NAME.html
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; ( cd $S/harness && HEAVY_PRIO=1 bash heavy.sh $cls timeout $to "$@" ) > $H/$n.log 2>&1; local rc=$?
  echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^B2A|^PASS|^FAIL|^UNVERIFIED|^INFO|^ERR|_DONE|STOP' | tail -12 | cut -c1-300; }
( cd $S/harness && node inputs_protect.js check ) > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
W=${1:-all}
if [ $W = hl ] || [ $W = all ]; then run hl hl 5400 node $D6/b2a6_hl.js $S/$HD $S/$BHD $H/hlwork $H/hl.json --games 30 --games4 10; fi
if [ $W = ui ] || [ $W = all ]; then run browser ui 5400 node $D7/b2a7_ui.js $F1 $H/ui $H/ui.json --ref $F0; fi
if [ $W = t7 ] || [ $W = all ]; then run browser t7_b2a5 5400 node $D5/b2a5_ui.js $F1 $H/b2a5 $H/t7_b2a5.json --days 45; fi
if [ $W = judge ] || [ $W = all ]; then python3 -I $D7/b2a7_judge.py $H $BD | tee $H/b2a7_judge.txt; fi
echo "B2A7_LANES_DONE $W $(date +%T)"
