kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; cd $S/harness; sed -i 's|^const PTF = process.argv\[6\];|const PTF = process.argv[9]; // 引数：<O57x> <O57z3> <状態> <out> <modes> <使わない> <使わない> <s3_browser.json>|' s3_b4diag.js; sed -i '2s|.*|// node s3_b4diag.js <html O57x> <html O57z3> <physics-v1 の状態.json> <out.json> <modes> - - <s3_browser.json（点の一覧を読む）>|' s3_b4diag.js; node --check s3_b4diag.js && grep -n "^const PTF" s3_b4diag.js; T=$(date +%H:%M); cat > $F/laneB4.sh <<EOF
#!/bin/bash
# B-4「一時記憶」の診断（判定なし）。2026-12-06 ${T}。HEAVY_PRIO=1（S3 の原因調べ）。
S=$S; cd \$S/harness; export HEAVY_PRIO=1
echo "==> s3_b4diag \$(date +%T)"; bash heavy.sh browser timeout 3000 node s3_b4diag.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $F/attr/s3_b4diag.json legacy,shadow,physics-v1 - - $F/s3_browser.json > $F/attr/s3_b4diag.log 2>&1; echo "EXIT s3_b4diag \$?"; echo "LANE_B4_DONE \$(date +%T)"
EOF
cd $F && setsid nohup bash laneB4.sh > laneB4.out 2>&1 < /dev/null & sleep 1; cat $F/laneB4.out; tail -3 $F/laneA1X.out; tail -3 $F/attr/s3_a1xdiag.log | cut -c1-300