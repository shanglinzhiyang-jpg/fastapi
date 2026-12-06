kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; cd $S/harness && node --check s3_idle.js && cat > $O/laneB12.sh <<EOF
cd $S/harness
echo "==> s3_idle \$(date +%T)"
timeout 7200 bash heavy.sh browser node s3_idle.js ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $O/s3_idle.json > $O/s3_idle.log 2>&1
echo "EXIT s3_idle \$?"
echo "LANEB12_DONE \$(date +%T)"
EOF
(bash $O/laneB12.sh > $O/laneB12.out 2>&1 &); sleep 1; cat $O/laneB12.out