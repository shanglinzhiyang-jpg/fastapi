#!/bin/bash
# S1 の試験のやりなおし（2026-12-06 23時、復旧後）。消える前に 11:47〜20:39 に走らせた S1 の試験（work/s1/t の結果は全部消えた）を、同じ道具・同じ引数で走らせる。
# 消える前との違い：(1) すべて heavy.sh を通す（消える前の最初のころは通していなかった）。(2) zh は1つのプロセスにエンジンが増えすぎてヒープの上限で止まったので（20:38 の zh_a3）、
# 最初からモードごとに分ける（q6 の zh_a4 と同じやり方）。(3) 時間だけの測定（t_P*）は、ほかの重い試験がすべて終わってから1本ずつ（消える前と同じく、ほかを止めて）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$S/work/s1/t; mkdir -p $T $T/z9
node inputs_protect.js check > $T/s1all_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $T/$n.log 2>&1; local rc=$?; echo "EXIT $rc" >> $T/$n.log; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL|^done' $T/$n.log | tail -1; }
waitf() { until [ -e "$1" ]; do sleep 30; done; }
# A：シーズンの終わりのセーブ（O57v＝headless140・種27）→ これを使う試験
laneA() {
  run hl base_leg 3600 node s1_base.js ../headless140 $T/base_leg legacy 27
  run hl base_sh 3600 node s1_base.js ../headless140 $T/base_sh shadow 27
  run hl base_ph 3600 node s1_base.js ../headless140 $T/base_ph physics-v1 27
  touch $T/base.done; echo "S1A_BASE_DONE $(date +%T)"
  run hl z7_a 3600 node s1_z7.js ../headless141a $T/base_leg/cur.json $T/z7_a $T/z7_a.json 2
  for v in 140 141b 141a 141; do run hl dr_$v 5400 node s1_dr.js ../headless$v $T/base_leg/cur.json $T/dr_$v $T/dr_$v.json 2; done
  for m in sh ph; do run hl dr_141_$m 5400 node s1_dr.js ../headless141 $T/base_$m/cur.json $T/dr_141_$m $T/dr_141_$m.json 2; done
  run hl z7_ph 3600 node s1_z7.js ../headless141 $T/base_ph/cur.json $T/z7_ph $T/z7_ph.json 2
  run hl b4 7200 node s1_b4.js $T/b4w $T/b4.json ../headless140 ../headless140,../headless141b,../headless141 "OFF:$T/base_leg/cur.json,../out/r98/r47.save.json,../out/r98/r46.save.json,../out/r98/r48_old.save.json,../out/r98/bp4_tmp/old_O57d.json,../out/r98/bp4_tmp/phys_d3.json,../out/r98/bp4_tmp/shadow_O57e.json,../work/bp10/r98save/old_physics-v1.json,$T/base_leg/cur.json,$T/dr_140/p/cur.json"
  for v in 140 141b 141; do run hl b6_$v 3600 node --expose-gc s1_b6.js ../headless$v $T/base_leg/cur.json $T/b6_$v $T/b6_$v.json 7 2; done
  for m in sh ph; do for v in 140 141b; do run hl dr_${v}_$m 3600 node s1_dr.js ../headless$v $T/base_$m/cur.json $T/dr_${v}_$m $T/dr_${v}_$m.json 2; done; done
  run hl same_hl_141_140 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless141 ../headless140
  echo "S1_LANE_A_DONE $(date +%T)"; touch $T/laneA.done; }
# B：zoneHot のキャッシュ（Z-1〜Z-7・Z-11・Z-12）。S1A＝headless141a をモードごとに、O57v＝headless140 の Z-12
laneB() {
  for m in legacy shadow physics-v1; do k=${m%%-*}; run zh zh_$k 7200 node s1_zh.js ../headless141a $T/zh_$k $T/zh_$k.json 30 $m; done
  run zh zh_old 7200 node s1_zh.js ../headless140 $T/zh_old $T/zh_old.json 30 legacy,shadow,physics-v1 1
  echo "S1_LANE_B_DONE $(date +%T)"; touch $T/laneB.done; }
# C：成績（stat）。S-3（headless141・2回）・Z-11 の1シーズン
laneC() {
  run stat st_140_leg 5400 node s1_stat.js ../headless140 $T/st_140_leg.json legacy 41,42,43
  run stat st_141a_leg 5400 node s1_stat.js ../headless141a $T/st_141a_leg.json legacy 41,42,43
  run stat st_141a_ph 5400 node s1_stat.js ../headless141a $T/st_141a_ph.json physics-v1 41
  run stat st_141a_sh 5400 node s1_stat.js ../headless141a $T/st_141a_sh.json shadow 41
  run stat st_140_ph 5400 node s1_stat.js ../headless140 $T/st_140_ph.json physics-v1 41
  run stat st_140_sh 5400 node s1_stat.js ../headless140 $T/st_140_sh.json shadow 41
  for r in 1 2; do for m in legacy shadow physics-v1; do k=${m%%-*}; run stat st3_141_${k}_r$r 5400 node s1_stat.js ../headless141 $T/st3_141_${k}_r$r.json $m 41; done; done
  run stat z11_season 5400 node s1_z11.js ../headless141 $T/z11_season.json
  echo "S1_LANE_C_DONE $(date +%T)"; touch $T/laneC.done; }
# D：数える測定（3シーズン、P0〜P3）
laneD() {
  run meas m_P0 7200 node --expose-gc --max-old-space-size=7000 s1_meas.js ../headless140 $T/mw_P0 $T/m_P0.json P0 3
  for p in P1 P2 P3; do run meas m_$p 7200 node --expose-gc --max-old-space-size=7000 s1_meas.js ../headless141a $T/mw_$p $T/m_$p.json $p 3; done
  echo "S1_LANE_D_DONE $(date +%T)"; touch $T/laneD.done; }
# E：ブラウザ（S-5 の10日・Z-9）
laneE() {
  run browser eq10_141 3000 node off_hl_equiv.js $S/out/dot-npb.O57w.html $S/headless141 $S/work/eq44/start.json 10 $T/eq10_141.json 7
  bash $S/work/s1/z9.sh > $T/z9/z9.out 2>&1; echo "EXIT z9 $?"
  echo "S1_LANE_E_DONE $(date +%T)"; touch $T/laneE.done; }
laneA > $T/laneA.out 2>&1 & laneB > $T/laneB.out 2>&1 & laneC > $T/laneC.out 2>&1 & laneD > $T/laneD.out 2>&1 & laneE > $T/laneE.out 2>&1 &
wait
# F：時間だけ（S-6。1本ずつ・交互に2回）。ほかの重い試験が全部終わってから（heavy.sh の走っている・待っている印が無くなるまで待つ）
until [ -z "$(ls $S/locks/run $S/locks/wait 2>/dev/null | grep -v ':$' | grep -v '^$')" ]; do sleep 60; done
echo "S1 time-only start $(date +%T)（ほかの重い試験なし）" > $T/t_solo.txt
r() { local n=$1 to=$2; shift 2; timeout $to "$@" > $T/$n.log 2>&1; echo "EXIT $?" >> $T/$n.log; }
for k in 1 2; do
  r t_P0_$k 3600 node --expose-gc s1_meas.js ../headless140 $T/tw $T/t_P0_$k.json P0t 1
  r t_P1_$k 3600 node --expose-gc s1_meas.js ../headless141a $T/tw $T/t_P1_$k.json P1t 1
  r t_P2_$k 3600 node --expose-gc s1_meas.js ../headless141a $T/tw $T/t_P2_$k.json P2t 1
done
echo "S1 time-only end $(date +%T)" >> $T/t_solo.txt
echo "S1ALL_DONE $(date +%T)"
