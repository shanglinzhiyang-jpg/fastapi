kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; python3 - <<EOF
import re
s=open('$S/out/dot-npb.O57z3.html',encoding='utf-8').read()
for pat in [r'function\s+lvCourse', r'lvCourse\s*=\s*', r'function\s+plogNm']:
    m=re.search(pat, s)
    print(pat, repr(s[m.start():m.start()+420]) if m else None)
EOF