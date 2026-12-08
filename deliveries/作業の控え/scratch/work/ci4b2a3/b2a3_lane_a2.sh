#!/bin/bash
# CI4 本体B-2a-3（O57zh1・headless169）：ヘッドレスの列 2（計画 §2 の T8〔strict の 2013。legacy の4つの年は B-2a-2 の列が写した物を写す〕・T2〔shadow の評価・same_hl を headless168 と headless165〕・T19）。
# T8 の legacy を写してよいのは計画 §2 T8 のとおり（T2 で legacy が同じことを確かめる）。T2 の shadow の評価の土台の側は B-2a-2 の列の id_headless168_2004G_101.json（無ければ回す）。
# 重い物は heavy.sh を通す。出力は $S/out/ci4b2a3/t。書いた時刻はファイルの保存の時刻を見ること。
# 使い方：bash b2a3_lane_a2.sh > $S/out/ci4b2a3/lane_a2.out 2>&1（$S/work/ci4b2a3 に写して回す）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_env.sh || exit 2
trap 'echo "B2A3_LANE_A2_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_a2.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] || { echo "STOP $HD が無い"; exit 1; }
HDP=$S/$HD
for y in 2004 2011 2007 2013; do for e in json log; do [ -f $BT/t8_${y}_legacy.$e ] && cp -p $BT/t8_${y}_legacy.$e $H/ || echo "STOP $BT/t8_${y}_legacy.$e が無い"; done; done
echo "COPY t8 legacy from $BT $(cd $H && sha256sum t8_*_legacy.json | cut -c1-12 | tr '\n' ' ')"
run hl t8_2013_strict 7200 node $D/b2a_season.js $HDP $H/t8_2013_strict.json --mode strict --year 2013 --seed 601 --span season
BID=$BT/id_${BHD}_2004G_101.json
[ -f $BID ] || { BID=$H/id_${BHD}_2004G_101.json; run hl id_${BHD}_2004G_101 1800 node $TB/b13_pre.js ident $S/$BHD $CAP/cap_2004G_101.jsonl.gz $BID --n 200; }
run hl id_${HD}_2004G_101 1800 node $TB/b13_pre.js ident $HDP $CAP/cap_2004G_101.jsonl.gz $H/id_${HD}_2004G_101.json --n 200
node $TB/b13_pre.js cmp $BID $H/id_${HD}_2004G_101.json > $H/t2_shadow.log 2>&1; echo "EXIT idcmp $?"; cut -c1-300 $H/t2_shadow.log
run hl t2_same_hl 5400 node $K/same_hl.js $HDP $S/$BHD
run hl t2_same_hl165 5400 node $K/same_hl.js $HDP $S/headless165
# T19：比較モデルの候補（strict と legacy、2004・種 601・公式戦の1シーズン）
for m in strict legacy; do run hl t19_$m 7200 node $D3/b2a3_t19.js $HDP $H/t19_$m.json --mode $m --year 2004 --seed 601; done
