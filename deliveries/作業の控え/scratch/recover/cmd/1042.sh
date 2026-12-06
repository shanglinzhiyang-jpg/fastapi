kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node -e '
const R=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); const C=R.checks||R.C||R; const a=Array.isArray(C)?C:Object.values(C);
console.log(Object.keys(a[0]));
for(const c of a){ const s=JSON.stringify(c); if(s.includes("G-9")) console.log(s.slice(0,700)); }' $S/out/r101z3/review_br.json