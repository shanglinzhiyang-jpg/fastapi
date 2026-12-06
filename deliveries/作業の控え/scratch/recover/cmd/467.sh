kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/s1/t; node -e '
const R=require("./zh_old.json"); const rows=Array.isArray(R)?R:R.R||R.rows||[];
for(const r of rows){const v=r.v||{}; const x=v.x||{}; const ref=v.ref||{}; console.log(r.st, r.id, (r.d||"").slice(0,26), "state", x.state||ref.state, "rng", x.rng||ref.rng, v.same!==undefined?("same "+v.same):"", v.diff?JSON.stringify(v.diff).slice(0,80):"");}
' | head -40; grep -n "INFO Z-1[12]\|INFO Z-2\b\|ref" zh_old.log | head -5 | cut -c1-250