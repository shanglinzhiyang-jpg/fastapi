kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; kill 16716 16718 16713 2>/dev/null; sleep 1; ps -p 16718 >/dev/null && echo still || echo stopped
cat > $O/laneB9.sh <<'EOF'
#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
# B-0 の診断（入れなおし：timeout に順番待ちを含めても足りる長さ）。O57z（G-9 を直す前）と O57z3（直した版）
echo "==> s3_b0diag $(date +%T)"; timeout 9000 bash heavy.sh browser node s3_b0diag.js ../out/dot-npb.O57z.html ../out/dot-npb.O57z3.html -- ../out/r98/p61/three/s0.browser.json $O/s3_b0diag.json > $O/s3_b0diag.log 2>&1; echo "EXIT s3_b0diag $?"
echo LANEB9_DONE $(date +%T)
EOF
(nohup bash $O/laneB9.sh > $O/laneB9.out 2>&1 &); echo "- 16:30 s3_b0diag（timeout 2400、1252 秒待ち）を止め、laneB9 で timeout 9000・O57z と O57z3 で入れなおした。" >> $O/notes.txt