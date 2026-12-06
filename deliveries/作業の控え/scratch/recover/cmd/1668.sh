kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; G=$S/out/s31; cat > $G/laneSX.sh <<EOF
#!/bin/bash
# S3 の補いの試験（計画 7.7、commit a074d5a のあとに書いた道具）。O57z4・headless147。$(date '+%Y-%m-%d %H:%M')。優先なし（先着順）。
S=$S; G=$G; cd \$S/harness
run() { local cls=\$1 n=\$2 to=\$3; shift 3; echo "==> \$n \$(date +%T)"; bash heavy.sh \$cls timeout \$to "\$@" > \$G/\$n.log 2>&1; echo "EXIT \$n \$?"; grep -aE "SUMMARY" \$G/\$n.log | tail -1; }
run browser s3_x 5400 node s3_x.js ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json \$G/s3_x.json ../out/r101f/s3_browser.json
run browser s3_x6 7200 node s3_x6.js ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json \$G/s3_x6.json 30 legacy,shadow,physics-v1 3
run hl s3_e3sh 3600 node s3_e3.js ../headless147 ../headless142 \$G/s3_e3_shadow.json 5 30 shadow
echo "LANE_SX_DONE \$(date +%T)"
EOF
cd $S/harness && setsid nohup bash $G/laneSX.sh > $G/laneSX.out 2>&1 < /dev/null & sleep 2; cat $S/out/s31/laneSX.out; echo "- $(date '+%H:%M') 補いの試験のレーン laneSX（s3_x：X-1・X-2・X-3・X-7、s3_x6：X-6、s3_e3 shadow：X-8）を O57z4・headless147 で順番待ちに入れた（優先なし）。" >> $S/out/r101z3/notes.txt