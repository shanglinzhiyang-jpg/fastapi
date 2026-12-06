kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/out/r101s3/laneB2.sh <<'EOF'
# 修正版 S3 の最終の試験（ブラウザの列 2）：エラー注入（点を密に）・モードの復元（直した版・直す前の版）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101s3
tb() { n=$1; to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
while pgrep -f "laneB.sh" > /dev/null; do sleep 10; done
tb s3_browser 10800 node s3_browser.js ../out/dot-npb.O57x.html ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json $O/s3_browser.json legacy,shadow,physics-v1 8
tb mode_restore 5400 node mode_restore.js ../headless143 ../out/dot-npb.O57y.html $S/work/s3/r101_mr $O/mode_restore.json 41 after
tb mode_restore_before 5400 node mode_restore.js ../headless141 ../out/dot-npb.O57w.html $S/work/s3/r101_mrb $O/mode_restore_before.json 41 before
echo LANEB2_DONE $(date +%T)
EOF
nohup bash $S/out/r101s3/laneB2.sh > $S/out/r101s3/laneB2.log 2>&1 & echo started