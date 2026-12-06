kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S && node -e '
const fs=require("fs");const j=JSON.parse(fs.readFileSync("work/s1/t/tw/cur.json","utf8"));const N=j.state.npb,a=N.S.ai1035;
const g=a.recent[2];console.log(Object.keys(g), JSON.stringify(g.flags), g.tuning, g.key);
const rows=g.rows;console.log(Object.keys(rows[0]));
const r=rows.find(x=>x.reason&&x.reason.length>1);console.log(JSON.stringify(r).slice(0,2500));
let c={},src={};for(const x of rows){c[x.reason.length]=(c[x.reason.length]||0)+1;src[x.source+(x.forced?"f":"")]=(src[x.source+(x.forced?"f":"")]||0)+1;}console.log(c,src);
'