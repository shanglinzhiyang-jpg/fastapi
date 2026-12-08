#!/bin/bash
# CI4 本体B-2a：計画 §1.2「従来の打席判定（pitchEngine 0）の試合ではガードがかかる球が 0」を数える（試験の表に入れ忘れた確かめ）。
# strict と legacy、2004・種 601・30 試合、GOPT pitchEngine 0。書いた時刻はファイルの保存の時刻を見ること。
export B2A_BASE=zg6
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き/b2a_env.sh || exit 2
HDP=$S/$HD
for m in strict legacy; do run hl pe0_$m 3600 node $D/b2a_season.js $HDP $H/pe0_$m.json --mode $m --year 2004 --seed 601 --span days --days 30 --opts '{"pitchEngine":0}'; done
echo "B2A_PE0_DONE $(date +%T)"
