kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; cat > $O/laneB5.sh <<EOF
#!/bin/bash
S=$S; cd \$S/harness; O=\$S/out/r101z3
tb() { local n=\$1 to=\$2; shift 2; echo "==> \$n \$(date +%T)"; timeout \$to bash heavy.sh browser "\$@" > \$O/\$n.log 2>&1; echo "EXIT \$n \$?"; grep -E "^SUMMARY" \$O/\$n.log | tail -1; }
# 3回目の OOM（15:35、mode_restore のページが 6.8 GB）のあと、heavy.sh 版2.3（bigbrowser 7000）で再実行
tb mode_restore_before2 5400 node mode_restore.js ../headless141 ../out/dot-npb.O57w.html \$S/work/s3/z_mrb2 \$O/mode_restore_before2.json 41 before
echo LANEB5_DONE \$(date +%T)
EOF
chmod +x $O/laneB5.sh; (setsid bash $O/laneB5.sh > $O/laneB5.out 2>&1 &); echo "$(date +%T) heavy.sh 版2.3（bigbrowser 7000・mode_restore.js を自動で bigbrowser）。laneB5＝mode_restore_before2 を順番待ちに入れた。" >> $O/notes.txt; echo ok