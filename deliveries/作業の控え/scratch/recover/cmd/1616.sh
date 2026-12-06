kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; A=$S/out/r101f/attr; node -e '
const w=require("'$A'/s3_wkdiag.json"); console.log("WK", JSON.stringify(w.cases).slice(0,900));
const b=require("'$A'/s3_b4diag.json"); console.log("B4", JSON.stringify(b.res).slice(0,700));
const a=require("'$A'/s3_a1xdiag2.json"); console.log("A1X", JSON.stringify(a.cases[0]).slice(0,900));
const g=require("'$A'/s3_g4diag.json"); console.log("G4", JSON.stringify(g.runs.map(r=>({k:r.label||r.k||r.name, ...Object.fromEntries(Object.entries(r).filter(([k])=>/sorted|order|same|diff/i.test(k)))}))).slice(0,900));'