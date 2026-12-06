kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; node -e '
const r=require("'$F'/review_br.json"); const g={}; for(const c of r.checks){const k=c.id.replace(/\[.*?\]/,"").split(" ")[0]; g[k]=g[k]||{}; g[k][c.st]=(g[k][c.st]||0)+1;} console.log(JSON.stringify(g));
for(const c of r.checks.filter(c=>/G-6|G-5/.test(c.id))) console.log(c.st,c.id,"|",JSON.stringify(c.v).slice(0,250));
const b=require("'$F'/s3_browser.json"); const d=b.checks.filter(c=>/^B-1d\[legacy\]/.test(c.id)); for(const c of d) console.log(c.st,c.id,"|",JSON.stringify(c.v).slice(0,140));
const a=b.checks.filter(c=>/^A-3|^A-1\[/.test(c.id)); for(const c of a) console.log(c.st,c.id,"|",JSON.stringify(c.v).slice(0,200));'