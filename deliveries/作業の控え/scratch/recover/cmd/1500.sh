kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; node -e '
const r=require("'$F'/attr/s3_g4diag2.json");
const s=JSON.stringify(r,null,1); console.log(s.length); console.log(s.slice(0,6000));'