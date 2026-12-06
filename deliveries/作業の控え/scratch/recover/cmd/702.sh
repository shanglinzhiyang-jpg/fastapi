kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/r101s3; LP=$(pgrep -f "bash laneH2.sh"); CUR=$(pgrep -f "^node s3_fault_hl.js ../headless143 ../headless142 .*r101_fhl2_legacy"); echo "lane=$LP cur=$CUR"; kill $LP; sleep 1; pgrep -af "s3_fault_hl" | cut -c1-120
cat > laneH2b.sh <<EOF
# 修正版 S3：ヘッドレスの C-1 のやりなおしの残り（shadow・physics-v1）。heavy.sh（版2）の hl で始める。legacy は laneH2 の続き（pid $CUR）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd \$S/harness; O=\$S/out/r101s3
t() { n=\$1; to=\$2; shift 2; echo "==> \$n \$(date +%T)"; timeout \$to bash heavy.sh hl "\$@" > \$O/\$n.log 2>&1; echo "EXIT \$n \$?"; grep -E "^SUMMARY" \$O/\$n.log | tail -1; }
while kill -0 $CUR 2>/dev/null; do sleep 10; done; echo "EXIT fhl2_legacy (laneH2 の続き)"; grep -E "^SUMMARY" \$O/fhl2_legacy.log | tail -1
for m in shadow physics-v1; do t fhl2_\$m 5400 node s3_fault_hl.js ../headless143 ../headless142 \$S/work/s3/r101_fhl2_\$m \$O/fhl2_\$m.json \$m 41; done
echo LANEH2_DONE \$(date +%T)
EOF
nohup bash laneH2b.sh >> laneH2.log 2>&1 & sleep 1; tail -3 laneH2.log