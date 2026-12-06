kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/out/ci4/ui.sh <<'EOF'
#!/bin/bash
# CI4 第1段 U-1・P-1（ブラウザ）：O57zc2、本物の記録（2004 巨人、守られた入力）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4
timeout 7200 bash heavy.sh browser node ci4_ui.js ../out/dot-npb.O57zc2.html ../work/ci4/in/real_2004_G_O57wa.json $O/ui1.json $O/shots1 > $O/ui1.log 2>&1; echo "EXIT ui1 $?"; grep SUMMARY $O/ui1.log
echo UI_DONE $(date +%T)
EOF
(nohup bash $S/out/ci4/ui.sh > $S/out/ci4/ui.out 2>&1 &); echo queued