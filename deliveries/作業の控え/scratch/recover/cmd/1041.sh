kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; f=$(ls -t $S/out/r101z3/*review_br*.json 2>/dev/null | head -3); echo "$f"; node -e '
const R=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); const C=R.checks||R.C||R; const a=Array.isArray(C)?C:Object.values(C);
for(const c of a){ if(String(c.id||c.k).startsWith("G-9")) console.log(c.id||c.k, c.pass, JSON.stringify(c.info||c.d||c).slice(0,500)); }' $(echo "$f" | head -1)