kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/r101s3; cat > laneH2.sh <<'EOF'
# 修正版 S3：ヘッドレスの C-1 のやりなおし（HOOKS の名前を実際の関数から決める・直接の注入 C-1d を足した）。O57y・headless143
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101s3
t() { n=$1; to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
for m in legacy shadow physics-v1; do t fhl2_$m 5400 node s3_fault_hl.js ../headless143 ../headless142 $S/work/s3/r101_fhl2_$m $O/fhl2_$m.json $m 41; done
echo LANEH2_DONE $(date +%T)
EOF
nohup bash laneH2.sh > laneH2.log 2>&1 &
echo started; free -m | sed -n 2p