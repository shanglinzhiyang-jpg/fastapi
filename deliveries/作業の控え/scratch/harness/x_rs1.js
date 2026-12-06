const path=require('path'),fs=require('fs'); const [hd]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
(async()=>{ const X=JSON.parse(fs.readFileSync('../out/rs/w/x.json','utf8'));
 const B0=new DotHeadless({seed:11,quiet:true}); let r=await B0.run({command:'liveResume',args:{live:X,rng:'same'}}); r=await B0.run({command:'liveCommand',args:{command:{}}});
 const Y=B0.liveExport(); const B=new DotHeadless({seed:11,quiet:true}); const rs=await B.run({command:'liveResume',args:{live:Y,rng:'same'}}); console.log(rs.ok, JSON.stringify(rs.error));
 const B2=new DotHeadless({seed:11,quiet:true}); const r2=await B2.run({command:'liveResume',args:{live:JSON.parse(JSON.stringify(Y)),rng:'same'}}); console.log('cloned',r2.ok, JSON.stringify(r2.error));
 process.exit(0)})().catch(e=>{console.log(e.stack);process.exit(1)});
