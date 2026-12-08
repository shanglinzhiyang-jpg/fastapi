#!/bin/bash
# CI4 本体B-2a-4：列の台本が読みこむ共通の値（計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §2・§3）。b2a3/b2a3_env.sh を写して版の名前と出力の場所を変えた。書いた時刻はファイルの保存の時刻を見ること。
# 版：O57zh3c・headless171c（新しいゲームの初期値 strict）。土台：O57zh3b・headless171b（PRG-1）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
NAME=O57zh3c; HD=headless171c; BN=O57zh3b; BHD=headless171b
H=$S/out/ci4b2a4/t; Q=$S/out/ci4b2a4/q; mkdir -p $H $Q
D4=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a4; DICT=/home/user/fastapi/deliveries/CI4/PRG2/辞書/新
F0=$S/out/dot-npb.$BN.html; F1=$S/out/dot-npb.$NAME.html
AI5='{"duelLearning":0}'
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; ( cd $S/harness && HEAVY_PRIO=1 bash heavy.sh $cls timeout $to "$@" ) > $H/$n.log 2>&1; local rc=$?
  echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^B2A|^PRG1_|^PASS|^FAIL|^UNVERIFIED|^INFO|^ERR|_DONE|STOP' | tail -8 | cut -c1-300; }
