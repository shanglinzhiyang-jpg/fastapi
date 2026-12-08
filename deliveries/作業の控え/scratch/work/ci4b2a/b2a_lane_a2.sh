#!/bin/bash
# CI4 本体B-2a（O57zg8・headless167）：ヘッドレスの列 2（計画 §4 の T8〔legacy の4つの年・strict の 2013〕・T2〔shadow の評価・same_hl〕）。
# 重い物は heavy.sh を通す（HEAVY_PRIO=1）。出力は $S/out/ci4b2a/t。書いた時刻はファイルの保存の時刻を見ること。
# T2 の shadow の評価の土台の側は、合わせ版の列（zg7：out/m7/t）か納品105 の列（zg6：out/m6/t）の id_<土台の headless>_2004G_101.json（同じ道具・同じ入力・200 場面）を使う。無ければ回す。
# 使い方：B2A_BASE=zg7 bash b2a_lane_a2.sh > $S/out/ci4b2a/lane_a2.out 2>&1（写しを回す。b2a_chain.sh が回す）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き/b2a_env.sh || exit 2
trap 'echo "B2A_LANE_A2_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_a2.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] || { echo "STOP $HD が無い"; exit 1; }
HDP=$S/$HD
# T8：legacy の4つの年（種 601、1シーズン。公式戦の終わりの成績を使うので、ポストシーズンは回さない）と strict の 2013
for y in 2004 2011 2007 2013; do run hl t8_${y}_legacy 7200 node $D/b2a_season.js $HDP $H/t8_${y}_legacy.json --mode legacy --year $y --seed 601 --span season; done
run hl t8_2013_strict 7200 node $D/b2a_season.js $HDP $H/t8_2013_strict.json --mode strict --year 2013 --seed 601 --span season
# T2：shadow の評価（200 場面）
BID=$BT/id_${BHD}_2004G_101.json
[ -f $BID ] || { BID=$H/id_${BHD}_2004G_101.json; run hl id_${BHD}_2004G_101 1800 node $TB/b13_pre.js ident $S/$BHD $CAP/cap_2004G_101.jsonl.gz $BID --n 200; }
run hl id_${HD}_2004G_101 1800 node $TB/b13_pre.js ident $HDP $CAP/cap_2004G_101.jsonl.gz $H/id_${HD}_2004G_101.json --n 200
node $TB/b13_pre.js cmp $BID $H/id_${HD}_2004G_101.json > $H/t2_shadow.log 2>&1; echo "EXIT idcmp $?"; cut -c1-300 $H/t2_shadow.log
# T2：same_hl（長いので最後）
run hl t2_same_hl 5400 node $K/same_hl.js $HDP $S/$BHD
