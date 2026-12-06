kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='ci4_quick.js'; a="console.log('roChanged', out.roChanged);\n})()"; s=open(p,encoding='utf-8').read(); assert s.count(a)==1
open(p,'w',encoding='utf-8').write(s.replace(a,"console.log('roChanged', out.roChanged); process.exit(0);   // 版2：終わったら閉じる\n})()")); print('fixed')
EOF
node --check ci4_quick.js && node --check ci4_prof.js && echo OK; grep -lE "^\}\)\(\)\.catch" ci4_*.js s3_*.js | while read f; do grep -q 'process.exit(0)' $f || echo "NOEXIT $f"; done; grep -rn 'quick' $S/out/ci4/*.sh | head -3