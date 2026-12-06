kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; L=$(grep -n "^const variant" s3_review_br.js | cut -d: -f1); OL=$(sed -n "$((L+7))p" s3_review_br.js | sed 's/R.reload = RL; //'); M=$(grep -n "^const RL" s3_g4diag.js | cut -d: -f1); { head -n $M s3_g4diag.js; echo "$OL"; tail -n +$((M+1)) s3_g4diag.js; } > g4d.js && mv g4d.js s3_g4diag.js; node --check s3_g4diag.js && echo SYNTAX_OK; grep -n '^const OPEN' s3_g4diag.js | cut -c1-60; # args: htmlA unused, htmlB, physF unused, holdF, outF, modes
F=$S/out/r101f; cat > $F/laneG4.sh <<EOF
#!/bin/bash
# G-4[shadow] の診断（判定なし）。2026-12-06 18:05。HEAVY_PRIO=1（S3 の原因調べ）。
S=$S; cd \$S/harness; export HEAVY_PRIO=1
echo "==> s3_g4diag \$(date +%T)"; bash heavy.sh browser timeout 2400 node s3_g4diag.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json \$S/work/s3/g/hold.browser.json $F/attr/s3_g4diag.json shadow,legacy > $F/attr/s3_g4diag.log 2>&1; echo "EXIT s3_g4diag \$?"; echo "LANE_G4_DONE \$(date +%T)"
EOF
setsid nohup bash $F/laneG4.sh > $F/laneG4.out 2>&1 < /dev/null & echo started