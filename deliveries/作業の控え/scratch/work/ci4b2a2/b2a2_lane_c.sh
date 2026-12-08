#!/bin/bash
# CI4 本体B-2a-2（O57zg9・headless168）：ヘッドレスの列 3（計画 §2 の U・T10〔道具の版3〕・T5・T16・T17 の (a)(b)(c)、軽の指摘5 の t10_diag 版2〔判定に使わない〕）。
# 重い物は heavy.sh を通す（HEAVY_PRIO=1）。出力は $S/out/ci4b2a2/t。書いた時刻はファイルの保存の時刻を見ること。
# 使い方：bash b2a2_lane_c.sh > $S/out/ci4b2a2/lane_c.out 2>&1（$S/work/ci4b2a2 に写して回す）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a2/b2a2_env.sh || exit 2
trap 'echo "B2A2_LANE_C_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_c.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] || { echo "STOP $HD が無い"; exit 1; }
HDP=$S/$HD
run hl unit 1800 node $D2/b2a2_unit.js $HDP $H/unit.json
mkdir -p $H/t10_work; run hl t10_save 3600 node $D2/b2a2_save_v3.js $HDP $S/$BHD $H/t10_work $H/t10_save.json
run hl t5_live 3600 node $D2/b2a2_live.js $HDP $H/t5_live.json
run hl t16_cont 3600 node $D2/b2a2_t16.js $HDP $H/t16_cont.json --seed 601 --games 10
run hl t17_hl 3600 node $D2/b2a2_rollback.js $HDP $H/t17_hl.json
# 軽の指摘5：B-2a の T10 版1 の調べ（t10_diag）の版2 を、土台の版 headless165・headless167 の legacy と headless167 の strict で回しなおす（判定に使わない）
mkdir -p $H/t10_diag
for x in "headless165 legacy" "headless167 legacy" "headless167 strict"; do set -- $x; run hl t10_diag_$1_$2 1800 node $D2/t10_diag_v2.js $S/$1 $2 $H/t10_diag/$1_$2; done
