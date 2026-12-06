kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; python3 - <<EOF
import re
s=open('$S/out/dot-npb.O57z3.html',encoding='utf-8').read()
for m in re.finditer(r'lvCourse', s):
    ctx=s[max(0,m.start()-40):m.start()+60]
    if 'function' in ctx[:50] or '=' in ctx[38:52]:
        print(repr(s[m.start()-20:m.start()+500])); break
i=s.find('PT_N'); 
for m in re.finditer(r'(const|let|var) PT_N\b', s): print(repr(s[m.start():m.start()+200])); break
EOF