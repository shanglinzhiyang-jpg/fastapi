kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; T=$S/work/s1/t; node -e '
const R=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));
for(const s of R.saves){ const r=s.runs||{}; const ks=Object.keys(r); const row=ks.map(k=>[k, r[k].ok, r[k].fp&&r[k].fp.state, r[k].fp&&r[k].fp.stateNoDr, r[k].fp&&r[k].fp.plog, r[k].fp&&r[k].fp.rng, r[k].fp&&r[k].fp.done, (r[k].log||[]).filter(x=>!x[0]).length]);
 const nd=new Set(row.map(x=>x[3])), st=new Set(row.map(x=>x[2])), pl=new Set(row.map(x=>x[4])), rg=new Set(row.map(x=>x[5]));
 console.log(s.name, "path", s.path, "allOk", row.every(x=>x[1]), "stSame", st.size===1, "noDrSame", nd.size===1, "plogSame", pl.size===1, "rngSame", rg.size===1, "done", row.map(x=>x[6]).join("/"), s.err||""); }' $T/b4.json