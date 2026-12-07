#!/bin/bash
# 2026-12-07 06:56 P-2a（O57zc8 で 1.0706・不合格）の原因の調べ。判定には使わない。同じ測り方（legacy・10 日・欄は開かない・交互）で回数を 8 にする。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4/k
echo "==> p2diag $(date +%T)"; P2_ONLY=1 bash heavy.sh browser timeout 5400 node ci4_p2diag.js $S/out/dot-npb.O57zc8.html $S/out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json $H/p2diag.json 10 legacy 8 > $H/p2diag.log 2>&1; echo "EXIT p2diag $?"
echo "CI4_P2DIAG_DONE $(date +%T)"
