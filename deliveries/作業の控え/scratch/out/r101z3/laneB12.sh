cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness
echo "==> s3_idle $(date +%T)"
timeout 7200 bash heavy.sh browser node s3_idle.js ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101z3/s3_idle.json > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101z3/s3_idle.log 2>&1
echo "EXIT s3_idle $?"
echo "LANEB12_DONE $(date +%T)"
