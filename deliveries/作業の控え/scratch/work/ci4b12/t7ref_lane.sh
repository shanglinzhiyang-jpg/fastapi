#!/bin/bash
# B12-T7r の参考の回しなおし（判定に使わない）：b12_t7r_ref.js（us を除いた比べ・ちがう欄の数）を 159・160 で、b12t_a.sh と同じ引数で。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b12/t7ref
trap 'echo "B12T7REF_LANE_DONE $(date +%T)"' EXIT
for V in 159 160; do echo "==> t7ref_$V $(date +%T)"; bash heavy.sh hl timeout 3600 node $S/work/ci4b12/b12_t7r_ref.js ../headless$V $H/t7ref_$V.json --seed 31 --pre 2 > $H/t7ref_$V.log 2>&1; echo "EXIT t7ref_$V $? end=$(date +%T)"; grep -a '^REF\|^FAIL\|^PASS\|^ERR' $H/t7ref_$V.log | cut -c1-400; done
