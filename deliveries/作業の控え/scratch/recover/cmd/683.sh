kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
S='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s3_browser.js'
B=open(S,encoding='utf8').read()
old="    C(`B-1[${M}] まとめ`, `エラーの点 ${pts1.length + ptsW.length}（1日 ${pts1.length}・1週間 ${ptsW.length}）。取り消し ${nF} のうち合格 ${nFp}。エンジンの中で受けとめた点 ${nN}`, nF > 0 && nF === nFp && pts1.length + ptsW.length >= 12, run.pts);"
new="    C(`B-1[${M}] まとめ`, `エラーの点：乱数 ${pts1.length + ptsW.length}（1日 ${pts1.length}・1週間 ${ptsW.length}）＋直接の注入 ${INJ.length * 2}。取り消し ${nF + dF}（乱数 ${nF}・直接 ${dF}）のうち合格 ${nFp + dFp}。エンジンの中で受けとめた点 ${nN}。印の場所なのに取り消さなかった ${dSw}`, nF + dF > 0 && nF + dF === nFp + dFp && dSw === 0 && pts1.length + ptsW.length + INJ.length * 2 >= 12, { ...run.pts, direct: run.direct });"
assert old in B
B=B.replace(old,new,1)
open(S,'w',encoding='utf8').write(B)
EOF
node --check s3_browser.js && echo SYNTAX_OK