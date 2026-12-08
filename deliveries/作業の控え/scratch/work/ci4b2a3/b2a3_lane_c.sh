#!/bin/bash
# CI4 本体B-2a-3（O57zh1・headless169）：ヘッドレスの列 3（計画 §2 の T1 の包みの一覧・U・T10・T5・T16・T17 の (a)(b)(c) と T17 のまとめ）。
# T10 の「strict を知らない古い版」は headless165（B-2a-2 の T10 の回しなおしと同じ。B-2a-2 の最初の回の台本の誤りをくりかえさない）。
# 重い物は heavy.sh を通す（HEAVY_PRIO=1）。出力は $S/out/ci4b2a3/t。書いた時刻はファイルの保存の時刻を見ること。
# 使い方：bash b2a3_lane_c.sh > $S/out/ci4b2a3/lane_c.out 2>&1（$S/work/ci4b2a3 に写して回す。T17 のまとめは列 B の t17_ui.json を待つ）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_env.sh || exit 2
trap 'echo "B2A3_LANE_C_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_c.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] || { echo "STOP $HD が無い"; exit 1; }
[ -f $S/headless165/engine.js ] || { echo "STOP headless165 が無い"; exit 1; }
HDP=$S/$HD
cp -p $S/out/ci4b2a3/build_$NAME/t1_build.json $H/t1_build.json && echo "COPY t1_build"
python3 -I $D2/t1_wrap.py $S/work/ci4b2a3/mods_$NAME $S/work/ci4b2a2/mods_$BN $H/t1_wrap.json; echo "EXIT t1_wrap $?"
run hl unit 1800 node $D3/b2a3_unit.js $HDP $H/unit.json
mkdir -p $H/t10_work; run hl t10_save 3600 node $D2/b2a2_save_v3.js $HDP $S/headless165 $H/t10_work $H/t10_save.json
run hl t5_live 3600 node $D3/b2a3_live.js $HDP $H/t5_live.json --games 4
run hl t16_cont 3600 node $D3/b2a3_t16.js $HDP $H/t16_cont.json --seed 601 --games 10 --live 2
run hl t17_hl 3600 node $D3/b2a3_rollback.js $HDP $H/t17_hl.json
for i in $(seq 1 360); do [ -f $H/t17_ui.json ] && break; sleep 30; done
python3 -I $D3/b2a3_t17_compose.py $H/t17_hl.json $H/t17_ui.json $H/t17_rollback.json; echo "EXIT t17_compose $?"
