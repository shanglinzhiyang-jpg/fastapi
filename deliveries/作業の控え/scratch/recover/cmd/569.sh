kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; mkdir -p $S/out/r101s3; cat > $S/out/r101s3/laneH.sh <<'EOF'
# 修正版 S3 の最終の試験（ヘッドレスの列）：O57y（c78ad8c193d48f2f）・headless143
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101s3
t() { n=$1; to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
t s2_mode 3600 node s2_mode.js ../headless143 $S/work/s3/r101_mode $O/s2_mode.json 41
t s2_h1 1800 node s2_h1.js $S/work/s3/r101_h1 $O/s2_h1.json ../headless141,../headless143
for m in legacy shadow physics-v1; do t fhl_$m 5400 node s3_fault_hl.js ../headless143 ../headless142 $S/work/s3/r101_fhl_$m $O/fhl_$m.json $m 41; done
echo LANEH_DONE $(date +%T)
EOF
cat > $S/out/r101s3/laneB.sh <<'EOF'
# 修正版 S3 の最終の試験（ブラウザの列。heavy.sh で同時の数を守る）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101s3
tb() { n=$1; to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
tb s3_browser 7200 node s3_browser.js ../out/dot-npb.O57x.html ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json $O/s3_browser.json legacy,shadow,physics-v1 7
tb s3_b30 7200 node s3_b30.js ../out/dot-npb.O57x.html ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json $O/s3_b30.json 30
tb s2_open 3600 node s2_open.js ../out/dot-npb.O57x.html ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json ../work/trk/browser.json $O/s2_open.json
echo LANEB_DONE $(date +%T)
EOF
cd $S/harness && node inputs_protect.js check 2>&1 | tail -2
nohup bash $S/out/r101s3/laneH.sh > $S/out/r101s3/laneH.log 2>&1 &
nohup bash $S/out/r101s3/laneB.sh > $S/out/r101s3/laneB.log 2>&1 &
echo started