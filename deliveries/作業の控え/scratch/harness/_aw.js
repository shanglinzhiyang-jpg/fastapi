const path=require('path');const {DotHeadless}=require(path.resolve(process.argv[2])+'/headless-api.js');
(async()=>{const H=new DotHeadless({seed:9,quiet:true});
await H.run({command:'newSeason',args:(process.argv[4]?{team:process.argv[4],year:+process.argv[3]}:{team:'G',leagueYear:+process.argv[3]})});
await H.run({command:'finishSeason'});
await H.run({command:'finishPostseason'});const ra=await H.run({command:'runAwards'});console.log('ra',JSON.stringify(ra).slice(0,200));
const N=H._N();const A=(N.H||[]).slice(-1)[0]||{};require("fs").writeFileSync("../out/_aw.json",JSON.stringify(N.H,null,1));
console.log(Object.entries(H.ev('TEAM')).map(([k,t])=>k+':'+t.short+'/'+t.s1).join(' '));process.exit(0)})();
