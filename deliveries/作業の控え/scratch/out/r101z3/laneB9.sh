#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
# B-0 の診断（入れなおし：timeout に順番待ちを含めても足りる長さ）。O57z（G-9 を直す前）と O57z3（直した版）
echo "==> s3_b0diag $(date +%T)"; timeout 9000 bash heavy.sh browser node s3_b0diag.js ../out/dot-npb.O57z.html ../out/dot-npb.O57z3.html -- ../out/r98/p61/three/s0.browser.json $O/s3_b0diag.json > $O/s3_b0diag.log 2>&1; echo "EXIT s3_b0diag $?"
echo LANEB9_DONE $(date +%T)
