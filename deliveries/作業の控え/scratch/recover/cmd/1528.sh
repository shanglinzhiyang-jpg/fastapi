kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; node -e '
const r=require("'$F'/attr/s3_a1xdiag.json");
for(const c of r.cases){ console.log("==",c.vk);
 for(const k of ["noPend","pend"]){ const o=c.open[k]; console.log(" ",k,"draws",o.draws,"lastDay",o.lastDay,o.lastDayInSave,"day",o.day,"notes",JSON.stringify(o.notes).slice(0,300),"nNotes",o.nNotes,"queue",JSON.stringify(o.sc.queue).slice(0,500),"modal",(o.sc.modal||"").slice(0,80),"scNotes",JSON.stringify(o.sc.notes).slice(0,300)); }
 console.log("  noPendSelf",JSON.stringify(c.noPendSelf).slice(0,600));
 console.log("  pendVsNoPend items",JSON.stringify(c.pendVsNoPend.items)); console.log("   paths",c.pendVsNoPend.paths.join("\n    ")); console.log("   all",c.pendVsNoPend.all.slice(0,40).join("\n    ")); }'