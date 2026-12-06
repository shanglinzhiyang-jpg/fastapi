kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node -e '
const r=require("'$S'/out/r101f/s3_browser.json"); const g={};
for(const c of r.checks){ const m=(c.id.match(/\[([^\]]+)\]/)||[])[1]||"-"; const k=c.id.replace(/\[.*?\]/,"").replace(/ K=\d+/,"").replace(/^(B-1d) (1日|1週間) .*/,"$1 $2").trim(); const kk=k+" | "+(/^A-1x/.test(c.id)?c.id.replace(/^A-1x\[[^・]+・/,"[").replace(/\]$/,""):""); g[kk]=g[kk]||{}; g[kk][c.st]=(g[kk][c.st]||0)+1; }
for(const [k,v] of Object.entries(g)) console.log(k, JSON.stringify(v));'