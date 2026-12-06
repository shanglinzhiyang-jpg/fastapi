kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; G=$S/out/s31; mkdir -p $G; T=$(date +%H:%M); cat > $G/laneS31.sh <<EOF
#!/bin/bash
# S3.1（O57z4・headless147）の試験。2026-12-06 ${T}。優先なし（CI4・S1 の待ちを先に）。計画 7.6.3 の S31-1〜5。
S=$S; G=$G; cd \$S/harness
run() { local cls=\$1 n=\$2 to=\$3; shift 3; echo "==> \$n \$(date +%T)"; bash heavy.sh \$cls timeout \$to "\$@" > \$G/\$n.log 2>&1; echo "EXIT \$n \$?"; grep -aE "SUMMARY|SAME-ALL|/[0-9]+ PASS" \$G/\$n.log | tail -2; }
run browser s3_31 1800 node s3_31.js ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json \$G/s3_31.json
run browser bp4_ui 2000 node bp4_ui.js ../out/dot-npb.O57z4.html \$G/bp4_ui.json \$G/bp4_ui_tx_error.png
run hl bp4_tx 2000 node bp4_tx.js ../headless147 \$G/bp4_tx.json
run hl bp4_commit 3000 env BP_MODEL=bp-1.1 node bp4_commit.js ../headless147 ../headless123 ../headless122 ../headless121 \$G/bp4_commit.json
run hl same_hl 5400 node /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless147 ../headless146
echo "LANE_S31_DONE \$(date +%T)"
EOF
cd $G && setsid nohup bash laneS31.sh > laneS31.out 2>&1 < /dev/null & sleep 1; cat $G/laneS31.out; ls $S/locks/run $S/locks/wait