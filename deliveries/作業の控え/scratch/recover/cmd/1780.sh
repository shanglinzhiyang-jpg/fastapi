kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; sed -n 40,73p headless141/ai-offseason.js | cut -c1-400; H=out/dot-npb.O57w.html; python3 - "$H" <<'EOF'
import sys,re
t=open(sys.argv[1],encoding='utf8').read()
i=t.find('function p6Rookie(')
print(t[i:i+1500])
for name in ['function offDrActive(','function offDrStore(','function offDrY(']:
    i=t.find(name); print('\n',t[i:i+500])
EOF