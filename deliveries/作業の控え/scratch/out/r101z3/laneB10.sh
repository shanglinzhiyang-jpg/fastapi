#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
echo "==> s3_heap $(date +%T)"; timeout 9000 bash heavy.sh browser node s3_heap.js ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $O/s3_heap.json legacy 30 > $O/s3_heap.log 2>&1; echo "EXIT s3_heap $?"
echo LANEB10_DONE $(date +%T)
