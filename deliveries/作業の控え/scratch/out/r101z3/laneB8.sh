#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
echo "==> s3_g4diag $(date +%T)"; timeout 3600 bash heavy.sh browser node s3_g4diag.js ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $S/work/s3/g/hold.browser.json $O/s3_g4diag.json legacy,shadow > $O/s3_g4diag.log 2>&1; echo "EXIT s3_g4diag $?"
echo LANEB8_DONE $(date +%T)
