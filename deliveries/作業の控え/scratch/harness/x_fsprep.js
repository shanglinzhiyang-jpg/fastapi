const path=require('path'); const [hd, save, out]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
(async()=>{ const H=new DotHeadless({seed:7,quiet:true}); H.loadSave(save); const y=H._N().S.y; const r1=await H.run({command:'finishSeason'}); if(!(H._N().H||[]).some(A=>A.y===y)) await H.run({command:'runAwards'}); H.exportSave(out); const A=H._N().H.find(A=>A.y===y); console.log(r1.ok, JSON.stringify(A.id), JSON.stringify({E:A.t['E:fmvp'],W:A.t['W:fmvp']})); process.exit(0)})().catch(e=>{console.log(e.stack);process.exit(1)});
