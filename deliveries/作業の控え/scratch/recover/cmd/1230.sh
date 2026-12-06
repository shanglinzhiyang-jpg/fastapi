kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; kill 17023 27027; sleep 1
python3 - <<'EOF'
import re
for p,a,b in [('ci4_prof.js',"console.log(JSON.stringify(out.plog), JSON.stringify(out.book));\n})()","console.log(JSON.stringify(out.plog), JSON.stringify(out.book)); process.exit(0);   // 版2：終わったら閉じる（ヘッドレスの時計が残って終わらず、枠を取りつづけた）\n})()")]:
    s=open(p,encoding='utf-8').read(); assert s.count(a)==1; open(p,'w',encoding='utf-8').write(s.replace(a,b)); print('fixed',p)
EOF
tail -4 ci4_quick.js | cut -c1-220