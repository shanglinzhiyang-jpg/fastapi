kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node --check $S/harness/s3_shots.js && echo OK; cat > $S/out/r101s3/laneB3.sh <<'EOF'
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101s3
tb() { n=$1; to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
while pgrep -f "laneB2.sh" > /dev/null; do sleep 10; done
tb s3_shots 2400 node s3_shots.js ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json $O/shots $O/s3_shots.json
echo LANEB3_DONE $(date +%T)
EOF
nohup bash $S/out/r101s3/laneB3.sh > $S/out/r101s3/laneB3.log 2>&1 & echo queued; cat $S/out/r101s3/laneH.log