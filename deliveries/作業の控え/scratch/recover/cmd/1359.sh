kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; mkdir -p $F/attr; cat > $F/laneAT.sh <<'EOF'
#!/bin/bash
# r101f の追加（2026-12-06 17:35）：r101z（O57z）で r98 から新しく不合格になった BP4-08（bp4_commit）・BP4-UI4〜6（bp4_ui）が、
# S2 と S3 のどちらの変更から来たかを分ける。S3 の前＝O57x・headless142、S2 の前＝O57w・headless141。最終の版 O57z3 の結果は laneRF。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
export HEAVY_PRIO=1
F=$S/out/r101f/attr
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $F/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $F/$n.log | tail -1; grep -aE '^FAIL' $F/$n.log | cut -c1-12; }
run hl bp4_commit_142 3000 env BP_MODEL=bp-1.1 node bp4_commit.js ../headless142 ../headless123 ../headless122 ../headless121 $F/bp4_commit_142.json
run hl bp4_commit_141 3000 env BP_MODEL=bp-1.1 node bp4_commit.js ../headless141 ../headless123 ../headless122 ../headless121 $F/bp4_commit_141.json
run browser bp4_ui_O57x 2000 node bp4_ui.js ../out/dot-npb.O57x.html $F/bp4_ui_O57x.json $F/bp4_ui_O57x.png
run browser bp4_ui_O57w 2000 node bp4_ui.js ../out/dot-npb.O57w.html $F/bp4_ui_O57w.json $F/bp4_ui_O57w.png
echo "LANE_AT_DONE $(date +%T)"
EOF
chmod +x $F/laneAT.sh; cd $S/harness; setsid nohup bash $F/laneAT.sh > $F/laneAT.out 2>&1 < /dev/null & sleep 1; cat $F/laneAT.out