const path=require('path'); const [hd, save]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
(async()=>{ const H=new DotHeadless({seed:7,quiet:true}); H.loadSave(save);
 let r=await H.run({command:'liveStart',args:{notify:['every']}}); const a=H._snapAll();
 for(let i=0;i<45 && r.ok && !r.done;i++) r=await H.run({command:'liveCommand',args:{command:{}}});
 const b=H._snapAll(); console.log('snap keys', Object.keys(a));
 for(const k of Object.keys(a)){ if(k==='state'||k==='st')continue; const A=a[k],B=b[k]; if(A&&typeof A==='object'&&!Array.isArray(A)) console.log(k, Object.keys(B||{}).filter(x=>JSON.stringify(A[x])!==JSON.stringify((B||{})[x]))); else console.log(k, JSON.stringify(A)===JSON.stringify(B)?'same':'diff'); }
 process.exit(0); })().catch(e=>{console.log('ERR',e.stack);process.exit(1)});
