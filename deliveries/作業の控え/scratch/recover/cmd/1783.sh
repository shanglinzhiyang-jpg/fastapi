kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; H=out/dot-npb.O57w.html; python3 - "$H" <<'EOF'
import sys
t=open(sys.argv[1],encoding='utf8').read()
i=t.find('function hlOffRO('); print(t[i:i+900])
EOF
sed -n 74,78p headless141/ai-offseason.js | cut -c1-700; grep -n "finish = function\|P.finish\|\.finish(" headless141/ai-direct.js | head -5