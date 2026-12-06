kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/out/r101z3/start_after_timing.sh <<'EOF'
#!/bin/bash
# S1 の時間の測り（t_P2_2）が終わるまで待ってから、S3 版2 の試験と回帰試験 r101z を始める（時間の測りと重ねない）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; T=$S/work/s1/t; O=$S/out/r101z3
while ! grep -q '^EXIT' $T/t_P2_2.log 2>/dev/null; do sleep 10; done
echo "timing done $(date +%T)" > $O/started.txt
bash $O/laneH.sh > $O/laneH.out 2>&1 &
bash $O/laneB.sh > $O/laneB.out 2>&1 &
bash $O/laneB2.sh > $O/laneB2.out 2>&1 &
sleep 60
bash $S/out/r101z/go.sh > $S/out/r101z/go.out 2>&1 &
wait
echo "all done $(date +%T)" >> $O/started.txt
EOF
chmod +x $S/out/r101z3/start_after_timing.sh; ls $S/work/s1/t/t_P*_2*