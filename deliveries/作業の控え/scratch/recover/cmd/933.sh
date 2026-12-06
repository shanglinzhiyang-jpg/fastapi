kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; node -e '
const j=require(process.argv[1]);const r=(j.results||j.rows||j).filter?.(x=>/B-6/.test(x.id||x.name||""))||[];console.log(JSON.stringify(r,null,0).slice(0,3000));
console.log(Object.keys(j));' $O/s3_b30.json; grep -n "一時記憶" $S/harness/s3_b30.js $S/harness/s3_lib.js 2>/dev/null | head | cut -c1-300