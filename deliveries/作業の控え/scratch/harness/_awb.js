const path=require('path');const {DotHeadless}=require(path.resolve(process.argv[2])+'/headless-api.js');
(async()=>{const H=new DotHeadless({seed:+process.argv[5]||9,quiet:true});
const cfg=process.argv[4]?{team:process.argv[4],year:+process.argv[3]}:{team:'G',leagueYear:+process.argv[3]};
await H.run({command:'newSeason',args:cfg});await H.run({command:'finishSeason'});await H.run({command:'finishPostseason'});await H.run({command:'runAwards'});
const N=H._N(),S=N.S,A=(N.H||[]).slice(-1)[0];let bl=[];try{bl=H.ev('awBlocks')(null,N,S,A)}catch(e){console.log('err',e.message)}
const s=JSON.stringify(bl);let k=s.indexOf('高田'),c=0;console.log('len',s.length);while(k>=0&&c<10){console.log('>>',s.slice(Math.max(0,k-250),k+60));k=s.indexOf('高田',k+1);c++}
require('fs').writeFileSync('../out/_awb_'+process.argv[3]+(process.argv[4]||'')+'.json',s);process.exit(0)})();
