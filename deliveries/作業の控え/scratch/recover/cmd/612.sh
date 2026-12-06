kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/r101s3; node -e '
const R=JSON.parse(require("fs").readFileSync("s3_browser.json","utf8"));
for(const c of R.checks) console.log(c.st, c.id, JSON.stringify(c.v).slice(0,500));
' | cut -c1-700