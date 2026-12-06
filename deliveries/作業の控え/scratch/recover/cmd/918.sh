kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S && node -e '
const fs=require("fs");const j=JSON.parse(fs.readFileSync("work/s1/t/tw/cur.json","utf8"));const N=j.state.npb,a=N.S.ai1035;
const eq=(p,q)=>p&&q&&p[0]===q[0]&&p[1]===q[1];let c={rows:0,reqR:0,reqCaNeReq:0,agR:0,agCaNeAg:0,agNoRej:0,forcedR:0,nseq:0,nbad:0,firstN:{},srcP_req:0,altBad:0,dupGroup:0};
for(const g of a.recent){let lastPa=null,lastN=0;for(const x of g.rows){c.rows++;
 if(x.pa!==lastPa){c.firstN[x.n]=(c.firstN[x.n]||0)+1;lastPa=x.pa;}else{c.nseq++;if(x.n!==lastN+1)c.nbad++;}lastN=x.n;
 const rq=x.reason.filter(r=>r.phase==="request"),ag=x.reason.filter(r=>r.phase==="agreement");
 if(rq.length){c.reqR++;if(rq.some(r=>!eq(r.ca,x.req)))c.reqCaNeReq++;if(x.source!=="C")c.srcP_req++;}
 if(ag.length){c.agR++;if(ag.some(r=>!eq(r.ca,x.ag)))c.agCaNeAg++;if(!x.reject)c.agNoRej++;}
 if(x.forced&&x.reason.length)c.forcedR++;
 for(const r of x.reason)if(!(r.alternative>=0&&r.alternative!==r.candidate&&r.delta>0)||eq(r.ca,r.aa))c.altBad++;
 for(const ph of ["request","agreement"]){const gs=x.reason.filter(r=>r.phase===ph).map(r=>r.group);if(new Set(gs).size!==gs.length)c.dupGroup++;}
}}console.log(JSON.stringify(c));
const ex=a.recent.flatMap(g=>g.rows).filter(x=>x.reason.some(r=>r.phase==="request"&&!eq(r.ca,x.req))).slice(0,3).map(x=>({req:x.req,prop:x.prop,ag:x.ag,src:x.source,rej:x.reject,ca:x.reason.map(r=>r.phase+":"+r.ca),ex:x.exception}));console.log(JSON.stringify(ex));
'