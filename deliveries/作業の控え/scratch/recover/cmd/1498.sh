kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node -e '
const r=require("'$S'/out/r101f/s3_browser.json");
for(const c of r.checks) if(c.st==="FAIL" && /^B-1d|^B-4\[|^A-1x\[physics-v9/.test(c.id)) console.log(c.id,"\n  ",c.d.slice(0,200),"\n  ",JSON.stringify(c.v).slice(0,900));'