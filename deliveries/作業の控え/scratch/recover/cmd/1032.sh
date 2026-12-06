kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp s3_review_br.js $S/work/s3/s3_review_br.v2.bak; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s3_review_br.js'; s=open(p,encoding='utf8').read()
a="bp2: window.__tmEval('BP2_VER').model, daytx"; assert s.count(a)==1; s=s.replace(a,"bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model, daytx")
b="else { N.bpMode = M; N.bpModeVer = ver.bp2; } });"; assert s.count(b)==1
s=s.replace(b,"else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } });   // 版3（2026-12-06 16:00）：physics-v1 の版は BP4_VER（ゲームの setMode と同じ）。版2は BP2_VER を入れていて、physics-v1 の回が始める前の検査で止まっていた")
open(p,'w',encoding='utf8').write(s)
EOF
node --check s3_review_br.js && grep -n "ver.bp4" s3_review_br.js | cut -c1-120; O=$S/out/r101z3; cat > $O/laneB6.sh <<EOF
#!/bin/bash
S=$S; cd \$S/harness; O=\$S/out/r101z3
tb() { local n=\$1 to=\$2; shift 2; echo "==> \$n \$(date +%T)"; timeout \$to bash heavy.sh browser "\$@" > \$O/\$n.log 2>&1; echo "EXIT \$n \$?"; grep -E "^SUMMARY" \$O/\$n.log | tail -1; }
# s3_review_br 版3（physics-v1 の物理の版を BP4_VER に直した）で physics-v1 だけを再実行
tb review_br_p1 9000 node s3_review_br.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json \$S/work/s3/g/hold.browser.json \$O/review_br_p1.json physics-v1
echo LANEB6_DONE \$(date +%T)
EOF
chmod +x $O/laneB6.sh; (setsid bash $O/laneB6.sh > $O/laneB6.out 2>&1 &); echo "$(date +%T) s3_review_br 版3：physics-v1 の bpModeVer を BP4_VER に（版2は BP2_VER で、physics-v1 の G-3・G-7・G-8 が始める前の検査で止まっていた＝道具の誤り）。laneB6 で physics-v1 だけ再実行。" >> $O/notes.txt