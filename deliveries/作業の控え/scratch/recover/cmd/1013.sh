kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; node -e "
const j=require('$O/s3_browser.json'); const cs=j.checks; for (const id of ['B-0[legacy]','B-1d[legacy]']) { const c=cs.find(c=>c.id===id); console.log(id, c.st, JSON.stringify(c.v).slice(0,2500)); }
const b4=cs.find(c=>c.id==='B-4[legacy]' && c.st==='FAIL'); console.log(JSON.stringify(b4.v).slice(0,1500));"