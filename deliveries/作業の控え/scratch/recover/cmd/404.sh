kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; timeout 600 node -e "
const {DotHeadless}=require('../headless142/headless-api.js');const errs=[];const ce=console.error;console.error=(...a)=>{errs.push(a.map(x=>x&&x.stack?'STACK:'+String(x.message):String(x)).join(' ').slice(0,300));};
(async()=>{const V=new DotHeadless({seed:41,quiet:true});await V.run({command:'loadSave',args:{path:'../work/s2/t/mode_w/bad_1.json'}});const ls=await V.run({command:'liveStart',args:{notify:['every']}});
const lc=await V.run({command:'liveCommand',args:{command:ls.decision&&ls.decision.side==='batting'?{swing:'power'}:{plan:'low'}}});console.error=ce;
console.log(JSON.stringify({ls:ls.ok,lc:lc.ok?'ok':lc.error,errs:errs.slice(0,8)},null,1).slice(0,3000));process.exit(0)})().catch(e=>{console.error=ce;console.error(e);process.exit(1)})" 2>&1 | tail -30