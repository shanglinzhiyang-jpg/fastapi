kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; node -e '
const r=require("'$F'/s3_b30.json"); for(const c of r.checks) console.log(c.st,c.id,"|",JSON.stringify(c.v).slice(0,330));
const e=require("'$F'/s3_e3.json"); for(const c of e.checks) console.log(c.st,c.id,"|",JSON.stringify(c.v));
const s=require("'$F'/s3_shots.json"); for(const c of s.checks) console.log(c.st,c.id,"|",c.d.slice(0,80),JSON.stringify(c.v).slice(0,150));
const d=require("'$F'/d4.json"); for(const c of d.checks) console.log(c.st,c.id,"|",c.d.slice(0,100));'