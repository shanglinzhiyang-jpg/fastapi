const path=require('path');const [a,b,save]=process.argv.slice(2);
const mk=d=>{const {DotHeadless}=require(path.resolve(d)+'/headless-api.js');return new DotHeadless({seed:11,quiet:true});};
const cmdOf=(d)=>d.side==='batting'?{swing:'power'}:{plan:'low',...(d.mustChoosePitcher?{pit:d.bullpen.find(p=>!p.used&&!p.current).id}:{})};
async function go(H){H.loadSave(save);let r=await H.run({command:'liveStart',args:{notify:['every']}});while(r.ok&&!r.done)r=await H.run({command:'liveCommand',args:{command:cmdOf(r.decision)}});return JSON.parse(H.saveText()).state;}
const out=[];function df(x,y,p){if(out.length>400)return;if(JSON.stringify(x)===JSON.stringify(y))return;if(x&&y&&typeof x==='object'&&typeof y==='object'){for(const k of new Set([...Object.keys(x),...Object.keys(y)]))df(x[k],y[k],p+'.'+k);}else out.push([p,JSON.stringify(x)?.slice(0,120),JSON.stringify(y)?.slice(0,120)]);}
(async()=>{const A=await go(mk(a)),B=await go(mk(b));df(A,B,'state');for(const o of out)console.log(o.join(' | '));process.exit(0);})();
