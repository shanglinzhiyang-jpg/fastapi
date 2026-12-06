const path=require('path');const {DotHeadless}=require(path.resolve(process.argv[2])+'/headless-api.js');
(async()=>{const H=new DotHeadless({seed:+process.argv[3],quiet:true});await H.run({command:'newSeason',args:{team:'T'}});await H.run({command:'advanceGames',args:{n:120}});const N=H._N(),S=N.S;const L=(S.pn.inj||[]).filter(e=>e.y===S.y);
let risk=0;console.log(JSON.stringify({seed:process.argv[3],games:S.done,n:L.length,days:L.reduce((s,e)=>s+e.d,0),mean:+(L.reduce((s,e)=>s+e.d,0)/L.length).toFixed(1)}));process.exit(0);})();
