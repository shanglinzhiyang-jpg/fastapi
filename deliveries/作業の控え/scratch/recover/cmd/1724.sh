kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/s1/t; for f in *.json; do node -e '
const fs=require("fs");const f=process.argv[1];let r;try{r=JSON.parse(fs.readFileSync(f,"utf8"))}catch(e){console.log(f,"BAD");process.exit(0)}
const cs=Array.isArray(r)?r:(r.checks||r.R||Object.values(r).filter(x=>x&&x.st));const c={};const ids=new Set();for(const x of cs){if(!x||!x.st)continue;c[x.st]=(c[x.st]||0)+1;ids.add(String(x.id).replace(/\[.*/,"").replace(/ .*/,""))}
console.log(f.padEnd(22),JSON.stringify(c),[...ids].join(","))' "$f"; done 2>/dev/null | head -40