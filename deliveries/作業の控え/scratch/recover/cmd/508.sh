kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; node -e '
const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); const st=j.state||j; const N=st.npb;
console.log("state keys:", Object.keys(st).join(" "));
const sz=o=>JSON.stringify(o===undefined?null:o).length;
console.log("npb keys:", Object.keys(N).map(k=>k+":"+sz(N[k])).join(" "));
console.log("S keys:", Object.keys(N.S||{}).map(k=>k+":"+sz(N.S[k])).join(" "));
' $S/work/s3/t/mode_w/base.json | cut -c1-3000