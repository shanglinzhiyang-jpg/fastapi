#!/bin/bash
# B-2a-3 の新しい道具の動きの確かめ（短く回す。判定には使わない。出力は out/ci4b2a3/smoke）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_env.sh || exit 2
H=$S/out/ci4b2a3/smoke; HDP=$S/$HD
run hl sm_t19s 1800 node $D3/b2a3_t19.js $HDP $H/sm_t19s.json --mode strict --games 3
run hl sm_t19l 1800 node $D3/b2a3_t19.js $HDP $H/sm_t19l.json --mode legacy --games 3
run hl sm_live 1800 node $D3/b2a3_live.js $HDP $H/sm_live.json --games 1
run hl sm_t16 1800 node $D3/b2a3_t16.js $HDP $H/sm_t16.json --games 1 --live 1
echo "SMOKE_DONE $(date +%T)"
