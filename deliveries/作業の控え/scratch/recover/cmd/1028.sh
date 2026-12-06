kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; node -e "
const j=require('$O/review_br.json'); const cs=j.checks.filter(c=>c.st==='FAIL'); for (const c of cs.filter(c=>/G-4\[legacy\] 直した版 processDay|G-5b\[shadow\]|G-3\[physics-v1\] 直した版 HOOK:last#2|G-7\[physics-v1\] 直した版 1日/.test(c.id+' '+c.d))) console.log(c.id, JSON.stringify(c.v).slice(0,1400), '\n');
console.log(Object.keys(j));"