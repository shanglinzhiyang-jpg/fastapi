#!/bin/bash
# CI4 PRG2 PRG-0：列の台本が読みこむ共通の値（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6・§8・§10）。本体B-2a-3 の b2a3_env.sh の作りを写した。書いた時刻はファイルの保存の時刻を見ること。
# 版：O57zh2a・headless170a（prg2-0.1）。土台：O57zh1・headless169（B-2a-3。土台の出力は $S/out/ci4b2a3/t）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
NAME=O57zh2a; HD=headless170a; BN=O57zh1; BHD=headless169; BT=$S/out/ci4b2a3/t
H=$S/out/prg2/prg0/t; Q=$S/out/prg2/prg0/q; mkdir -p $H $Q
P=/home/user/fastapi/deliveries/CI4/PRG2; T=$P/道具/prg0; D=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; ST=$S/out/r76/pq_state.json
F0=$S/out/dot-npb.$BN.html; F1=$S/out/dot-npb.$NAME.html
AI1='{"batterBrain":1,"pitcherBrain":1,"counterLead":1,"pitchEngine":1}'
AI2='{"batterBrain":1,"pitcherBrain":1,"counterLead":2,"pitchEngine":1}'
AI3='{"batterBrain":1,"pitcherBrain":2,"counterLead":1,"pitchEngine":1}'
AI4='{"batterBrain":2,"pitcherBrain":2,"counterLead":2,"pitchEngine":1}'
AI5='{"duelLearning":0}'   # 既定の AI＋対戦の学びを切る（PRG2 の G.learn の道を通す）。AI1（全部 1）は 1035 が動かず理由が 0 になるので、記録の組から外した（計画 §10 D9）
# 優先度：ふつう（heavy.sh の先に来た順）。回帰試験 r128〜r130（中央要求禁止の確かめ）より先に入れない（ユーザーの指示「中央要求禁止の検証を優先」）。一度 HEAVY_PRIO=1 で始めて1分で止めた（出力は out/prg2/prg0_try_prio1_stopped。判定に使わない）
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; ( cd $S/harness && bash heavy.sh $cls timeout $to "$@" ) > $H/$n.log 2>&1; local rc=$?
  echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^PRG0_|^PASS|^FAIL|^UNVERIFIED|^SUMMARY|^SAME|^ERR|_DONE|STOP|"hash"' | tail -6 | cut -c1-300; }
