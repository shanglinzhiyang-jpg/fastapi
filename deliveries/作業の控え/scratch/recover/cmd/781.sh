kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; cat > $O/laneH.sh <<'EOF'
#!/bin/bash
# 修正版 S3 版2（O57z・headless144）のヘッドレスの試験。すべて heavy.sh hl を通す
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
t() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh hl "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
mkdir -p $S/work/s3/g
t holdbase 1200 node s3_holdbase.js ../headless144 $S/work/s3/g/hold.browser.json 41
for m in legacy shadow physics-v1; do t rhl_$m 5400 node s3_review_hl.js ../headless144 ../headless143 $S/work/s3/z_rhl_$m $O/rhl_$m.json $m 41; done
for m in legacy shadow physics-v1; do t fhl_$m 5400 node s3_fault_hl.js ../headless144 ../headless142 $S/work/s3/z_fhl_$m $O/fhl_$m.json $m 41; done
echo LANEH_DONE $(date +%T)
EOF
cat > $O/laneB.sh <<'EOF'
#!/bin/bash
# 修正版 S3 版2（O57z）のブラウザの試験。すべて heavy.sh browser を通す（同時に2つまで・メモリの見積もりの合計）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
while [ ! -s $S/work/s3/g/hold.browser.json ]; do sleep 15; done
tb review_br 7200 node s3_review_br.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $S/work/s3/g/hold.browser.json $O/review_br.json legacy,shadow,physics-v1
tb s3_browser 10800 node s3_browser.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $O/s3_browser.json legacy,shadow,physics-v1 8
echo LANEB_DONE $(date +%T)
EOF
cat > $O/laneB2.sh <<'EOF'
#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
tb s3_b30 7200 node s3_b30.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $O/s3_b30.json 30
tb mode_restore_before 5400 node mode_restore.js ../headless141 ../out/dot-npb.O57w.html $S/work/s3/z_mrb $O/mode_restore_before.json 41 before
tb s3_shots 2400 node s3_shots.js ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $O/shots $O/s3_shots.json
echo LANEB2_DONE $(date +%T)
EOF
chmod +x $O/*.sh; for f in $O/*.sh; do bash -n $f || echo BAD $f; done; ls $S/harness/s3_shots.js $S/harness/s3_b30.js $S/harness/mode_restore.js >/dev/null && echo files_ok; ps -eo etimes,args | grep "s1_meas\|s1_b4" | grep -v grep | cut -c1-110