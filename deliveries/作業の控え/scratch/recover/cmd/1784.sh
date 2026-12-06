kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; H=out/dot-npb.O57w.html; python3 - "$H" <<'EOF'
import sys
t=open(sys.argv[1],encoding='utf8').read()
i=t.find("const C = Object.values(R.cands).map(c => { const e = offDrEst(N, my, c.id)"); print(t[i:i+1200])
i=t.find("function offDrTab("); j=t.find("const list = Object.values(R.cands)",i); print('\n',t[j:j+900])
EOF
grep -n "release\b\|release =\|P.release\|release()" headless141/ai-direct.js | head -5; grep -n "resident" headless141/ai-direct.js | head -8 | cut -c1-200