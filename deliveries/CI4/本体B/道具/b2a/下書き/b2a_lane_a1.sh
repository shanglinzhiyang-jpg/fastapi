#!/bin/bash
# CI4 本体B-2a（O57zg8・headless167）：ヘッドレスの列 1（計画 §4 の U・T10・T5・T7・T4・T3〔AI の組・物理・2004・2011〕・T8 の strict 2007・T12 のメモリ）。
# 重い物は heavy.sh を通す（HEAVY_PRIO=1）。出力は $S/out/ci4b2a/t（判定の台本 b2a_judge.py が読む名前）。書いた時刻はファイルの保存の時刻を見ること。
# 使い方：B2A_BASE=zg7 bash b2a_lane_a1.sh > $S/out/ci4b2a/lane_a1.out 2>&1（写しを回す。b2a_chain.sh が回す）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き/b2a_env.sh || exit 2
trap 'echo "B2A_LANE_A1_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_a1.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] || { echo "STOP $HD が無い"; exit 1; }
HDP=$S/$HD
# U：単体の試験
run hl unit 1800 node $D/b2a_unit.js $HDP $H/unit.json
# T10：セーブ・切りかえ（土台の版で開くと止まる）
mkdir -p $H/t10_work; run hl t10_save 3600 node $D/b2a_save.js $HDP $S/$BHD $H/t10_work $H/t10_save.json
# T5：監督の中央の指定（試合采配）
run hl t5_live 3600 node $D/b2a_live.js $HDP $H/t5_live.json
# T7：決まった答え（strict・同じ種・30 試合を2回）
for r in a b; do run hl t7_$r 3600 node $D/b2a_season.js $HDP $H/t7_$r.json --mode strict --year 2004 --seed 601 --span days --days 30; done
# T4：中央がいちばんよい場面（試験の旗、2004 の2か月）
for m in legacy strict; do run hl t4_${m}_bias 5400 node $D/b2a_season.js $HDP $H/t4_${m}_bias.json --mode $m --year 2004 --seed 601 --span month --months 2 --bias 1; done
# T3：AI の設定の4つの組と物理（それぞれ1か月、strict）
run hl t3_ai1 3600 node $D/b2a_season.js $HDP $H/t3_ai1.json --mode strict --year 2004 --seed 601 --span month --months 1 --opts "$AI1"
run hl t3_ai2 3600 node $D/b2a_season.js $HDP $H/t3_ai2.json --mode strict --year 2004 --seed 601 --span month --months 1 --opts "$AI2"
run hl t3_ai3 3600 node $D/b2a_season.js $HDP $H/t3_ai3.json --mode strict --year 2004 --seed 601 --span month --months 1 --opts "$AI3"
run hl t3_ai4 3600 node $D/b2a_season.js $HDP $H/t3_ai4.json --mode strict --year 2004 --seed 601 --span month --months 1 --opts "$AI4"
run hl t3_phys 3600 node $D/b2a_season.js $HDP $H/t3_phys.json --mode strict --year 2004 --seed 601 --span month --months 1 --phys physics-v1
# T3：1シーズン（2004・2011、ポストシーズンまで。T8 の 2004・2011 の strict はこの reg を使う）
for y in 2004 2011; do run hl t3_$y 7200 node $D/b2a_season.js $HDP $H/t3_$y.json --mode strict --year $y --seed 601 --span season --post 1; done
# T8：strict の 2007
run hl t8_2007_strict 7200 node $D/b2a_season.js $HDP $H/t8_2007_strict.json --mode strict --year 2007 --seed 601 --span season
# T12：集計のメモリ（strict で1シーズン）
run hl t12_mem 7200 node --expose-gc $D/b2a_perf.js $HDP mem $Q/mem.json
