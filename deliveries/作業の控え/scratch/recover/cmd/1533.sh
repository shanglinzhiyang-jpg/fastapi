kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; for f in bp4_ui eq10 d1_after_physics-v1 d1_after_shadow s3_g9; do node -e '
const f=process.argv[1]; let r; try{r=require(f)}catch(e){console.log(f,"ERR",e.message);process.exit(0)}
const cs=Array.isArray(r)?r:(r.checks||[]); const c={}; cs.forEach(x=>c[x.st]=(c[x.st]||0)+1);
console.log(require("path").basename(f), JSON.stringify(c), cs.filter(x=>x.st==="FAIL").map(x=>x.id+" "+JSON.stringify(x.v).slice(0,200)).join(" ; ").slice(0,900), r.err?("ERR "+String(r.err).slice(0,200)):"")' $F/$f.json; done; tail -3 $F/s3_g9.log | cut -c1-300