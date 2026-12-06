kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness && node --check s1_z11.js && grep -c "zs1Stats\|ZS1_MAP\|zs1Calc" $S/headless141/*.js | grep -v ":0" | head; cat > $S/work/s1/z11.sh <<'EOF'
#!/bin/bash
# S1 の Z-11 を1シーズンで（2026-12-06 20:4x）。headless141（S1 の版）・3モード。stat の枠（優先なし）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$S/work/s1/t
echo "==> z11 $(date +%T)"; bash heavy.sh stat timeout 5400 node s1_z11.js ../headless141 $T/z11_season.json > $T/z11_season.log 2>&1; echo "EXIT z11 $?"; grep -aE '^SUMMARY|^ERR' $T/z11_season.log | tail -1
echo "S1_Z11_DONE $(date +%T)"
EOF
cd $S/work/s1 && setsid nohup bash z11.sh > z11.out 2>&1 < /dev/null & sleep 2; cat $S/work/s1/z11.out; echo "$(date +%H:%M) S1 の Z-11 を1シーズンで確かめる道具 s1_z11.js（headless141・3モード・stat の枠）を入れた（work/s1/z11.sh → t/z11_season.json）" >> $S/out/r101z3/notes.txt