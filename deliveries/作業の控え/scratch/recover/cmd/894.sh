kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S && node -e '
const fs=require("fs");const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));
const N=j.state.npb; console.log(Object.keys(N).slice(0,80).join(" "));
const S=N.S||{}; console.log("y",S.y,"day",S.day,"done",S.done);
const a=S.ai1035; if(a){console.log("ai1035 games",a.games,"pitches",a.pitches,"codes",Object.keys(a.codes).length,"tmpl",Object.keys(a.templates).length,"recent",a.recent.length, a.recent.map(r=>r.rows.length));const k=Object.keys(a.stat);console.log("stat keys",k.length,k.slice(0,5), JSON.stringify(a.stat[k.find(x=>x[0]==="X")]));}
console.log("plog",N.plog?Object.keys(N.plog):null);
console.log("leadV2",S.leadV2?JSON.stringify(S.leadV2).slice(0,400):null);console.log("duelV1",S.duelV1?JSON.stringify(S.duelV1).slice(0,400):null);console.log("cres",S.cres?JSON.stringify(S.cres).slice(0,400):null);
' work/s1/t/tw/cur.json