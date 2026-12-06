kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; kill 20520; sleep 0.5; kill 5421 5259 5258 2>/dev/null; mkdir -p $O/v1; mv $O/rhl_legacy.log $O/rhl_legacy.json $O/review_br.log $O/review_br.json $O/v1/ 2>/dev/null; mv $O/rhl_shadow.log $O/v1/rhl_shadow.aborted.log 2>/dev/null
cat > $O/laneH2.sh <<'EOF'
#!/bin/bash
# 修正版 S3 版2：試験の道具を直した版（G-1 の始まりの状態・G-6 のくりかえし）でヘッドレスの審査をやりなおし、そのあと C の試験（s3_fault_hl）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
t() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh hl "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
for m in legacy shadow physics-v1; do t rhl_$m 5400 node s3_review_hl.js ../headless144 ../headless143 $S/work/s3/z_rhl_$m $O/rhl_$m.json $m 41; done
for m in legacy shadow physics-v1; do t fhl_$m 5400 node s3_fault_hl.js ../headless144 ../headless142 $S/work/s3/z_fhl_$m $O/fhl_$m.json $m 41; done
echo LANEH_DONE $(date +%T)
EOF
cat > $O/laneB3.sh <<'EOF'
#!/bin/bash
# 修正版 S3 版2：試験の道具を直した版（G-3・G-7 の注入の位置と対照・G-6 のくりかえし・開幕を待つ日の st）でブラウザの審査をやりなおす
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
tb review_br 9000 node s3_review_br.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $S/work/s3/g/hold.browser.json $O/review_br.json legacy,shadow,physics-v1
echo LANEB3_DONE $(date +%T)
EOF
chmod +x $O/laneH2.sh $O/laneB3.sh; ls $S/locks/run