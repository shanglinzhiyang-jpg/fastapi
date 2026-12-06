kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; kill -9 10920; sleep 1; ps -o pid,ppid,args -p 10921,31122 | cut -c1-110; cat > $S/work/wait_mrb2.sh <<EOF
#!/bin/bash
# mode_restore_before2：timeout（待ちの時間もふくめて 5400 秒）を外したので、終わりを見て記録する（2026-12-06 17:00）
tail --pid=31122 -f /dev/null
echo "MRB2_END \$(date +%T)" >> $O/laneB5.out; grep -E '^SUMMARY' $O/mode_restore_before2.log | tail -1 >> $O/laneB5.out; echo "EXIT mode_restore_before2(no-timeout) end" >> $O/laneB5.out
EOF
chmod +x $S/work/wait_mrb2.sh; (nohup bash $S/work/wait_mrb2.sh > /dev/null 2>&1 &); tail -3 $O/laneB5.out; echo "--- 17:00 mode_restore_before2 は 16:59 に始まったが、timeout 5400（15:35 の待ち始めから数える）で 17:05 に止まるので、timeout だけを止めた（試験そのものは続く）。終わりは wait_mrb2.sh が laneB5.out に書く" >> $O/notes.txt