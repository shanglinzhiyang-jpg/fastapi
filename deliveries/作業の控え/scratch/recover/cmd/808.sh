kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/work/s1/q4.sh <<'EOF'
#!/bin/bash
# S1：14:15 のメモリ不足で殺された zh_a2（EXIT 137）を zh_a3 としてやりなおす。q3b（古いセーブ b4）が終わってから、heavy.sh zh を通して始める
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=../work/s1/t
while [ ! -e $T/q3.done ]; do sleep 30; done
timeout 9000 bash heavy.sh zh node s1_zh.js ../headless141a $T/zh_a3 $T/zh_a3.json 30 > $T/zh_a3.log 2>&1; echo "EXIT $?" >> $T/zh_a3.log
echo done > $T/q4.done
EOF
chmod +x $S/work/s1/q4.sh; mkdir -p $S/work/s1/t/zh_a3