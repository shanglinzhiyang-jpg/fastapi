kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node -e '
const R=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));
for(const c of R.checks){ if(/^G-4|^G-5/.test(c.id) && c.st!=="INFO") console.log(c.st, c.id, JSON.stringify(c.v).slice(0,900)); }' $S/out/r101z3/review_br.json