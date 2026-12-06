#!/bin/bash
# 復旧後（2026-12-06 23:40）：laneB4 の s3_b4diag は s3_browser.json（laneFB1）を読むのに、待たずに始めて ENOENT で止まった（EXIT 1、23:38。log は attr/s3_b4diag.noinput_2338.log）。
# 試験の道具の順番の誤り（ゲームの不具合ではない）。s3_browser が終わるまで待ってから、同じ引数でやりなおす。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
until grep -q "^EXIT s3_browser" $S/out/r101f/laneFB1.out; do sleep 60; done
echo "==> s3_b4diag $(date +%T)"; bash heavy.sh browser timeout 3000 node s3_b4diag.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $S/out/r101f/attr/s3_b4diag.json legacy,shadow,physics-v1 - - $S/out/r101f/s3_browser.json > $S/out/r101f/attr/s3_b4diag.log 2>&1; echo "EXIT s3_b4diag $?"; echo "LANE_B4R_DONE $(date +%T)"
