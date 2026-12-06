kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node -e '
const R=require(process.argv[1]);for(const r of R.slice(0,6)){console.log(r.st,r.id,JSON.stringify(r.v).slice(0,900));}' $S/work/s3/t/fhl_shadow.json