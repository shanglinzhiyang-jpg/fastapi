#!/bin/bash
# S1 の残りの試験（2026-12-06 20:5x）。S1 の判定（S1_JUDGE）で「未確認」だったもののうち、今の道具で走らせられるもの。基準は計画（S1_計画と合格基準.md）のまま。
#  A（hl）：B-6（s1_b6.js：O57v＝headless140・S1B＝headless141b・S1＝headless141）、B-2 の shadow・physics-v1（s1_dr.js：headless140 と headless141b）、
#           S-5 の same_hl（headless141 と headless140：1シーズン×2。S1A の判定で「1年目の成績は O57v と同じ」なので SAME を予想。違えば原因を書く）
#  B（stat）：S-3（s1_stat.js：headless141・種41・3モード×2回。2回が完全に同じか）
#  C（browser）：S-5 のブラウザとヘッドレスの10日（off_hl_equiv.js：O57w と headless141・legacy）
# 3本の列をそれぞれ heavy.sh の順番待ちに入れる（先着順。優先なし）。試験の入力は最初に検査する。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$S/work/s1/t
node inputs_protect.js check > $T/s1rest_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $T/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL|S1_B6_DONE|^ERR' $T/$n.log | tail -1; }
( for v in 140 141b 141; do run hl b6_$v 3600 node --expose-gc s1_b6.js ../headless$v $T/base_leg/cur.json $T/b6_$v $T/b6_$v.json 7 2; done
  for m in sh ph; do for v in 140 141b; do run hl dr_${v}_$m 3600 node s1_dr.js ../headless$v $T/base_$m/cur.json $T/dr_${v}_$m $T/dr_${v}_$m.json 2; done; done
  run hl same_hl_141_140 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless141 ../headless140
  echo "S1REST_A_DONE $(date +%T)" ) &
( for r in 1 2; do for m in legacy shadow physics-v1; do k=${m%%-*}; run stat st3_141_${k}_r$r 5400 node s1_stat.js ../headless141 $T/st3_141_${k}_r$r.json $m 41; done; done
  echo "S1REST_B_DONE $(date +%T)" ) &
( run browser eq10_141 3000 node off_hl_equiv.js $S/out/dot-npb.O57w.html $S/headless141 $S/work/eq44/start.json 10 $T/eq10_141.json 7
  echo "S1REST_C_DONE $(date +%T)" ) &
wait; echo "S1REST_DONE $(date +%T)"
