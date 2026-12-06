kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; node -e '
const r=require("'$F'/attr/s3_wkdiag.json");
for(const c of r.cases){ console.log("K",c.K,"di",c.di,"pDays",c.pDays);
 for(const k of ["s1VsPre","s1VsCtlStop","s1Repeat","resumeVsNextCtl"]){ const v=c[k]; if(v&&v.state) console.log(" ",k,"items",JSON.stringify(v.items),"stateN",v.state.length,"statePrefixes",JSON.stringify([...new Set(v.state.map(s=>s.split(" ")[0].split(".").slice(0,4).join(".")))]),"vol",JSON.stringify(v.vol)); else console.log(" ",k,JSON.stringify(v)); } }
console.log(Object.keys(r));'