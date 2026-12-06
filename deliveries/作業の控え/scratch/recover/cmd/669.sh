kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/r101s3; node -e '
const R=JSON.parse(require("fs").readFileSync("fhl_legacy.json","utf8"));
for(const r of R.filter(r=>r.id.startsWith("C-0"))) console.log(r.id, JSON.stringify(r.v).slice(0,900));
for(const r of R.filter(r=>/K=5985|K=1 /.test(r.id))) console.log(r.id, JSON.stringify(r.v).slice(0,400));
'