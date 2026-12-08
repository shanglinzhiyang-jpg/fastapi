#!/bin/bash
# CI4 本体B-2a-3（O57zh1・headless169）：ヘッドレスの列 1（計画 §2 の T18・T7・T4・T3〔AI の組・物理・2004・2011〕・T8 の strict 2007・T12 のメモリ）。B-2a-2 の b2a2_lane_a1.sh と同じ中身で、版と出力の場所だけ変えた。
# 道具は B-2a の b2a_season.js・b2a_perf.js をそのまま使う（getCi4Guard の出力に版3 の数が入るだけ）。重い物は heavy.sh を通す（HEAVY_PRIO=1）。出力は $S/out/ci4b2a3/t。書いた時刻はファイルの保存の時刻を見ること。
# 使い方：bash b2a3_lane_a1.sh > $S/out/ci4b2a3/lane_a1.out 2>&1（$S/work/ci4b2a3 に写して回す）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_env.sh || exit 2
trap 'echo "B2A3_LANE_A1_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_a1.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] || { echo "STOP $HD が無い"; exit 1; }
HDP=$S/$HD
for m in strict legacy; do run hl t18_pe0_$m 3600 node $D/b2a_season.js $HDP $H/t18_pe0_$m.json --mode $m --year 2004 --seed 601 --span days --days 30 --opts '{"pitchEngine":0}'; done
for r in a b; do run hl t7_$r 3600 node $D/b2a_season.js $HDP $H/t7_$r.json --mode strict --year 2004 --seed 601 --span days --days 30; done
for m in legacy strict; do run hl t4_${m}_bias 5400 node $D/b2a_season.js $HDP $H/t4_${m}_bias.json --mode $m --year 2004 --seed 601 --span month --months 2 --bias 1; done
run hl t3_ai1 3600 node $D/b2a_season.js $HDP $H/t3_ai1.json --mode strict --year 2004 --seed 601 --span month --months 1 --opts "$AI1"
run hl t3_ai2 3600 node $D/b2a_season.js $HDP $H/t3_ai2.json --mode strict --year 2004 --seed 601 --span month --months 1 --opts "$AI2"
run hl t3_ai3 3600 node $D/b2a_season.js $HDP $H/t3_ai3.json --mode strict --year 2004 --seed 601 --span month --months 1 --opts "$AI3"
run hl t3_ai4 3600 node $D/b2a_season.js $HDP $H/t3_ai4.json --mode strict --year 2004 --seed 601 --span month --months 1 --opts "$AI4"
run hl t3_phys 3600 node $D/b2a_season.js $HDP $H/t3_phys.json --mode strict --year 2004 --seed 601 --span month --months 1 --phys physics-v1
for y in 2004 2011; do run hl t3_$y 7200 node $D/b2a_season.js $HDP $H/t3_$y.json --mode strict --year $y --seed 601 --span season --post 1; done
run hl t8_2007_strict 7200 node $D/b2a_season.js $HDP $H/t8_2007_strict.json --mode strict --year 2007 --seed 601 --span season
run hl t12_mem 7200 node --expose-gc $D/b2a_perf.js $HDP mem $Q/mem.json
