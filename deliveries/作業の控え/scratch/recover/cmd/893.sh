kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S && node -e '
const fs=require("fs");const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));
console.log(j.format, JSON.stringify(j.meta).slice(0,300)); const st=j.state; console.log(typeof st, Object.keys(st).slice(0,20));
let N=st.N||st; if(typeof N==="string")N=JSON.parse(N); console.log(Object.keys(N).length);
const S=N.S||{}; console.log("y",S.y,"day",S.day,"done",S.done);
const a=S.ai1035; if(a){console.log("ai1035 games",a.games,"pitches",a.pitches,"codes",Object.keys(a.codes).length,"tmpl",Object.keys(a.templates).length,"recent",a.recent.length, a.recent.map(r=>r.rows.length));console.log("stat keys sample",Object.keys(a.stat).slice(0,5), JSON.stringify(a.stat[Object.keys(a.stat)[0]]));}
console.log("plog",N.plog?Object.keys(N.plog):null);
console.log("leadV2",S.leadV2?Object.keys(S.leadV2).slice(0,5):null,"duelV1",S.duelV1?Object.keys(S.duelV1).slice(0,5):null,"cres",S.cres?Object.keys(S.cres).slice(0,5):null);
' work/s1/t/tw/cur.json