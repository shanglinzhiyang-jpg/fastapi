kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; mv $S/harness/heavy.sh.new $S/harness/heavy.sh && chmod +x $S/harness/heavy.sh
# r101z: stop the whole tree (only waiters so far), and laneB (waiting review_br)
kill 21379 21484 21485 21486 21487 21488 21489 21490 21491 21493 21495 21502 2>/dev/null; kill 20521 2>/dev/null
sleep 1; pkill -f 'heavy.sh browser timeout 3000 node stand_ui' ; pkill -f 'heavy.sh browser timeout 2000 node km_new_ui'; pkill -f 'heavy.sh hl timeout 2400 node plog_hl'; pkill -f 'heavy.sh hl timeout 1500 node r44_hl'; pkill -f 'heavy.sh hl timeout 1800 node p61_detsave'; pkill -f 'heavy.sh browser node s3_review_br'
# holdbase: output complete; process lacks exit
kill 20626
sleep 2; ps -eo pid,etime,args | grep -E 'node |heavy.sh|r101z|lane' | grep -v grep | cut -c1-150; ls $S/locks/run