kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node -e '
const r=require("'$S'/out/r101f/s3_browser.json");
for(const [m,run] of Object.entries(r.runs||{})) console.log(m, "non", JSON.stringify((run.non||[]).map(x=>x.K)), "nonW", JSON.stringify((run.nonW||[]).map(x=>x.K)), Object.keys((run.non||[{}])[0]||{}), Object.keys(((run.non||[{}])[0]||{}).s1||{}));'