#!/bin/bash
# CI4 本体B-2a-2：列の台本が読みこむ共通の値（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2・§3）。B-2a の b2a_env.sh を写して版の名前と出力の場所を変えた。書いた時刻はファイルの保存の時刻を見ること。
# 版：O57zg9・headless168。土台：O57zg8・headless167（B-2a。出力は $S/out/ci4b2a/t）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
NAME=O57zg9; HD=headless168; BN=O57zg8; BHD=headless167; BT=$S/out/ci4b2a/t
H=$S/out/ci4b2a2/t; Q=$S/out/ci4b2a2/q; mkdir -p $H $Q
D=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き; D2=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a2; TB=/home/user/fastapi/deliveries/CI4/本体B/道具/b13
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; ST=$S/out/r76/pq_state.json; CAP=$S/out/ci4b12/cal
F0=$S/out/dot-npb.$BN.html; F1=$S/out/dot-npb.$NAME.html
AI1='{"batterBrain":1,"pitcherBrain":1,"counterLead":1,"pitchEngine":1}'
AI2='{"batterBrain":1,"pitcherBrain":1,"counterLead":2,"pitchEngine":1}'
AI3='{"batterBrain":1,"pitcherBrain":2,"counterLead":1,"pitchEngine":1}'
AI4='{"batterBrain":2,"pitcherBrain":2,"counterLead":2,"pitchEngine":1}'
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; ( cd $S/harness && HEAVY_PRIO=1 bash heavy.sh $cls timeout $to "$@" ) > $H/$n.log 2>&1; local rc=$?
  echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^B2A|^UNIT_|^SAME|^IDENT|^SUMMARY|^PASS|^FAIL|^UNVERIFIED|"hash"|^ERR|_DONE|STOP' | tail -5 | cut -c1-300; }
