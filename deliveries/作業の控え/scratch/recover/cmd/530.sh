kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cat > $S/work/s3/t/fhl_all.sh <<'EOF'
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
for m in legacy shadow physics-v1; do echo "==> $m $(date +%T)"; timeout 5400 node s3_fault_hl.js ../headless143 ../headless142 ../work/s3/t/fhl_$m ../work/s3/t/fhl_$m.json $m 41 > ../work/s3/t/fhl_$m.log 2>&1; echo "EXIT $m $?"; grep -E "^(FAIL|SUMMARY)" ../work/s3/t/fhl_$m.log | cut -c1-300; done; echo ALLDONE $(date +%T)
EOF
nohup bash $S/work/s3/t/fhl_all.sh > $S/work/s3/t/fhl_all.log 2>&1 &
echo started