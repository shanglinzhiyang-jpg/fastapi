kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/s1/t; node -e '
const o=require("./dr_140.json"); for (const k of ["opening","after"]) { console.log(k, o[k].alias.objects, o[k].alias.shared); const g=o[k].alias.groups; for (const [a,b] of Object.entries(g).sort((x,y)=>y[1]-x[1])) console.log("  ",b,a.slice(0,200)); }
console.log(JSON.stringify(o.after.save), JSON.stringify(o.afterP)); console.log(o.logU, o.logP);'