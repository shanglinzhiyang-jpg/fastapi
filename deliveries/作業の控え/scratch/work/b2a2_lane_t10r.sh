#!/bin/bash
# CI4 本体B-2a-2：T10 の回しなおし（列 c の台本 b2a2_lane_c.sh の誤りを直す）。書いた時刻はファイルの保存の時刻を見ること。
# 誤り：列 c は (3) の「strict を知らない古い版」に $BHD（headless167＝B-2a。strict を知っている版）を渡した。そのため strict のセーブが古い版でもそのまま進み、
#   oldBuildStops・oldBuildNoAdvance が偽になった（2026-12-08 13:09 の出力）。B-2a の T10 は古い版に headless165（O57zg6・納品105。strict を知らない版）を渡していた（b2a_env.sh の BHD）。
# 直し：道具（b2a2_save_v3.js）と基準は同じまま、古い版だけ headless165 にして回しなおす。最初の出力は t10_save_hd167.json／.log として消さずに残す（報告に書く）。
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a2/b2a2_env.sh || exit 2
HDP=$S/$HD; OLD=$S/headless165
[ -f $OLD/engine.js ] || { echo "STOP headless165 が無い"; exit 1; }
[ -f $H/t10_save_hd167.json ] || { cp -p $H/t10_save.json $H/t10_save_hd167.json; cp -p $H/t10_save.log $H/t10_save_hd167.log; }
mkdir -p $H/t10_work2; run hl t10_save 3600 node $D2/b2a2_save_v3.js $HDP $OLD $H/t10_work2 $H/t10_save.json
echo "B2A2_LANE_T10R_DONE $(date +%T)"
