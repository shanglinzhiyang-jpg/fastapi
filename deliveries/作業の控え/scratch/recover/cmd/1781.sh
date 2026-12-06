kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; H=out/dot-npb.O57w.html; python3 - "$H" <<'EOF'
import sys,re
t=open(sys.argv[1],encoding='utf8').read()
for name in ['function ptDraft(','function openDraft(','function draftTake(','function draftRest(','function draftDay(']:
    i=t.find(name); print('\n=====',name,'\n',t[i:i+1300])
print([m.start() for m in re.finditer(r'S\.draft\b',t)][:40].__len__())
EOF