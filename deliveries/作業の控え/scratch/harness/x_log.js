const path=require('path'); const [hd, save]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
(async()=>{ const H=new DotHeadless({seed:11,quiet:true}); H.loadSave(save); const n0=H._N().S.log.length; let r=await H.run({command:'liveStart',args:{}}); while(r.ok&&!r.done) r=await H.run({command:'liveCommand',args:{command:{}}});
 const L=H._N().S.log; console.log('added', L.length-n0, 'game', JSON.stringify(r.game.score), r.game.home, r.game.away); for(const e of L.slice(n0, n0+8)) console.log(JSON.stringify(e).slice(0,260));
 process.exit(0)})().catch(e=>{console.log(e.stack);process.exit(1)});
