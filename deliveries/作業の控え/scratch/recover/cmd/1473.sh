kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; cat > $F/laneE2.sh <<EOF
#!/bin/bash
# E-2[shadow] の診断（判定なし）。2026-12-06 18:38。HEAVY_PRIO=1（S3 の原因調べ）。
S=$S; cd \$S/harness; export HEAVY_PRIO=1
echo "==> s3_e2diag \$(date +%T)"; bash heavy.sh browser timeout 5400 node s3_e2diag.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $F/attr/s3_e2diag.json 30 shadow > $F/attr/s3_e2diag.log 2>&1; echo "EXIT s3_e2diag \$?"; grep -a HEAP2 $F/attr/s3_e2diag.log; echo "LANE_E2_DONE \$(date +%T)"
EOF
setsid nohup bash $F/laneE2.sh > $F/laneE2.out 2>&1 < /dev/null & echo "$(date +%H:%M) s3_b30（最終）：14 合格・1 不合格（E-2[shadow]：ヒープ あり 219.3 MB・なし 189.3 MB・前の版 187.8 MB、比 1.158）。前の回の shadow は r101s3 1.13（不合格）・r101z3 1.031（そのとき なし 254 と 前の版 201＝同じ作りどうしで +26% のゆれ）。診断 s3_e2diag（あり・なし交互に3回ずつ、各キャッシュの大きさ）を laneE2 で起こした。E-1[shadow] 0.236（基準 0.25 の近く）。" >> $S/out/r101z3/notes.txt