kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; H=out/dot-npb.O57w.html; python3 - "$H" <<'EOF'
import sys,re
t=open(sys.argv[1],encoding='utf8').read()
for m in re.finditer('通信簿',t):
    s=t[max(0,m.start()-220):m.end()+60].replace('\n',' ')
    print('...',s,'\n')
EOF