kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; cat > $O/laneB7.sh <<'EOF'
#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -cE "^(PASS|FAIL|INFO)" $O/$n.log; grep -E "^FAIL" $O/$n.log | head -5; }
# S3 の直し G-9（O57z2＝mods_s3c）：直す前 O57z と比べる。全モード
tb s3_g9 5400 node s3_g9.js ../out/dot-npb.O57z.html ../out/dot-npb.O57z2.html ../out/r98/p61/three/s0.browser.json $O/s3_g9.json
echo LANEB7_DONE $(date +%T)
EOF
(nohup bash $O/laneB7.sh > $O/laneB7.out 2>&1 &); sleep 1; cat $O/laneB7.out