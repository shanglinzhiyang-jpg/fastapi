kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/ci4; python3 - <<'EOF'
p='src/aud_ci4.js'; s=open(p,encoding='utf8').read()
old="手動・作戦で投げた球も、記録された要求のまま数えます（一球の記録では手動・作戦を区別できません）。物理エンジンのモード（legacy・shadow・physics-v1）は一球の記録に無いため、モード別には分けられません。"
new="自分の球団の試合で監督が球種・コースを指定した球（手動・作戦）は、一球の記録では区別できないため、「要求」に混ざることがあります。物理エンジンのモード（legacy・shadow・physics-v1）は一球の記録に無いため、モード別には分けられません（モードを切りかえたシーズンでは、四球など結果を使う値が混ざります）。"
assert s.count(old)==1; s=s.replace(old,new); open(p,'w',encoding='utf8').write(s)
EOF
grep -c "混ざることがあります" src/aud_ci4.js; cat build_O57zc1.out 2>/dev/null