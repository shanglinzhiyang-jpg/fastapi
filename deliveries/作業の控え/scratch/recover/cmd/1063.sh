kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/out/ci4/k1.sh <<'EOF'
#!/bin/bash
# CI4 第1段 K-1：headless151c（O57zc2＝S3 の直した版 O57z2＋CI4）と headless145（O57z2＝CI4 なし）。3モード × 1シーズン（日本シリーズまで）、種 31
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4
L=""
for M in legacy shadow physics-v1; do
  for HD in headless151c headless145; do
    echo "==> k1 $M $HD $(date +%T)"; timeout 3600 bash heavy.sh hl node ci4_k1.js one ../$HD $M $O/k1_${M}_$HD.json > $O/k1_${M}_$HD.log 2>&1; echo "EXIT k1 $M $HD $?"
  done
  L="$L $O/k1_${M}_headless151c.json $O/k1_${M}_headless145.json"
done
node ci4_k1.js cmp $O/k1.json $L > $O/k1_cmp.log 2>&1; echo "EXIT k1cmp $?"; grep SUMMARY $O/k1_cmp.log
echo K1_DONE $(date +%T)
EOF
(nohup bash $S/out/ci4/k1.sh > $S/out/ci4/k1.out 2>&1 &); sleep 1; cat $S/out/ci4/k1.out