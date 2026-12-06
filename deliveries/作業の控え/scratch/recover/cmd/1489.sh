kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; cat > $F/laneWK.sh <<EOF
#!/bin/bash
# B-1「1週間」の診断（判定なし）。2026-12-06 18:58。HEAVY_PRIO=1（S3 の原因調べ）。
S=$S; cd \$S/harness; export HEAVY_PRIO=1
echo "==> s3_wkdiag \$(date +%T)"; bash heavy.sh browser timeout 2400 node s3_wkdiag.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $F/attr/s3_wkdiag.json legacy 8 1,2050 > $F/attr/s3_wkdiag.log 2>&1; echo "EXIT s3_wkdiag \$?"; echo "LANE_WK_DONE \$(date +%T)"
EOF
setsid nohup bash $F/laneWK.sh > $F/laneWK.out 2>&1 < /dev/null & node -e 'const r=require("'$F'/d1_after_legacy.json"); console.log(JSON.stringify(r).slice(0,1200))'