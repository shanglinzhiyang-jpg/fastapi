#!/bin/bash
# CI4 第1段 K-2・P-2（ブラウザ、ci4_k2.js）：O57zc3（CI4 あり）と O57z3（なし）。2026-12-06 17:30。優先なし。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4/f
echo "==> k2 $(date +%T)"; bash heavy.sh browser timeout 9000 node ci4_k2.js ../out/dot-npb.O57zc3.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $O/k2.json 10 legacy,shadow,physics-v1 3 > $O/k2.log 2>&1; echo "EXIT k2 $?"; grep SUMMARY $O/k2.log
echo "CI4_FINAL2_DONE $(date +%T)"
