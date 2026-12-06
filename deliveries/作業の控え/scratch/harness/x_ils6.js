const path=require('path'),fs=require('fs'); const [hd, f, f2]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
const diff=(a,b,p,out)=>{ if(out.length>20)return; if(JSON.stringify(a)===JSON.stringify(b))return; if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],p+'.'+k,out);} else out.push([p,String(JSON.stringify(a)).slice(0,70),String(JSON.stringify(b)).slice(0,70)]); };
(async()=>{ const E=new DotHeadless({seed:11,quiet:true}); E.loadSave(f); const F=new DotHeadless({seed:11,quiet:true}); F.loadSave(f2);
 console.log('rng at load', E._rngState(), F._rngState(), 'ilSave', !!E._N().ilSave, !!F._N().ilSave);
 const re=await E.run({command:'advanceGames',args:{n:2}}), rf=await F.run({command:'advanceGames',args:{n:2}}); console.log(re.ok, rf.ok, JSON.stringify(re.error));
 const a=JSON.parse(E.saveText()), b=JSON.parse(F.saveText()); delete a.state.npb.ilSave; const o=[]; diff(a,b,'',o); console.log(JSON.stringify(o));
 process.exit(0)})().catch(e=>{console.log(e.stack);process.exit(1)});
