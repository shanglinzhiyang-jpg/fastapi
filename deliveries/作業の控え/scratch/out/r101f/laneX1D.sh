#!/bin/bash
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness
for B in O57z3 O57z4; do
  bash heavy.sh browser timeout 900 node s3_x1diag.js ../out/dot-npb.$B.html ../out/r98/p61/three/s0.browser.json /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_x1diag_$B.json physics-v9 > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_x1diag_$B.log 2>&1; echo "EXIT x1diag_$B $?" >> /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_x1diag_$B.log
done
echo "LANE_X1D_DONE $(date +%T)"
