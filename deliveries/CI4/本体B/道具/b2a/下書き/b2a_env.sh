#!/bin/bash
# CI4 本体B-2a：列の台本が読みこむ共通の値（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §5・§6）。書いた時刻はファイルの保存の時刻を見ること。
# 土台は環境変数 B2A_BASE で決める（推測しない）：zg7＝合わせ版 O57zg7・headless166（B-1-3 が合格のとき）、zg6＝納品105 の O57zg6・headless165（B-1-3 が不合格のとき）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
NAME=O57zg8; HD=headless167
case "$B2A_BASE" in
  zg7) BN=O57zg7; BHD=headless166; BT=$S/out/m7/t ;;
  zg6) BN=O57zg6; BHD=headless165; BT=$S/out/m6/t ;;
  *) echo "STOP B2A_BASE（zg7 か zg6）が無い"; exit 2 ;;
esac
H=$S/out/ci4b2a/t; Q=$S/out/ci4b2a/q; mkdir -p $H $Q
D=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き; TB=/home/user/fastapi/deliveries/CI4/本体B/道具/b13
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; ST=$S/out/r76/pq_state.json; CAP=$S/out/ci4b12/cal
F0=$S/out/dot-npb.$BN.html; F1=$S/out/dot-npb.$NAME.html
# T3 の AI の設定の4つの組（GOPT：1＝3.0／旧、2＝2.0／有効。pitchEngine 1＝一球ごと）
AI1='{"batterBrain":1,"pitcherBrain":1,"counterLead":1,"pitchEngine":1}'
AI2='{"batterBrain":1,"pitcherBrain":1,"counterLead":2,"pitchEngine":1}'
AI3='{"batterBrain":1,"pitcherBrain":2,"counterLead":1,"pitchEngine":1}'
AI4='{"batterBrain":2,"pitcherBrain":2,"counterLead":2,"pitchEngine":1}'
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; ( cd $S/harness && HEAVY_PRIO=1 bash heavy.sh $cls timeout $to "$@" ) > $H/$n.log 2>&1; local rc=$?
  echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^B2A_|^UNIT_|^SAME|^IDENT|^SUMMARY|^PASS|^FAIL|^UNVERIFIED|"hash"|^ERR|_DONE|STOP' | tail -5 | cut -c1-300; }
