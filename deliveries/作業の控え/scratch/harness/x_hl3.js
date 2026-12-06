const path=require('path'); const [hd]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
const LINEUP=['p75','p74','p76','p77','p78','p79','p80','p81','p72'];
(async()=>{ const H=new DotHeadless({seed:11,quiet:true}); await H.run({command:'newSeason',args:{team:'T',year:1995,luckyZone:true,games:130}});
 const rev=LINEUP.slice().reverse(); const sl=await H.run({command:'setLineup',args:{team:'T',lineup:rev}}); const fixed=(sl.dh&&sl.dh.map(o=>o.id))||rev;
 await H.run({command:'advanceGames',args:{n:1}}); const g2=await H.run({command:'advanceGames',args:{n:2}}); const N=H._N();
 for(const g of g2.games){ const lu=(g.lineup||[]).map(x=>x.id); const miss=fixed.filter(id=>!lu.includes(id)); console.log(g.round, JSON.stringify(miss.map(id=>{const p=N.L.players[id];return [id,p&&p.n,p&&p.inj,p&&p.team,N.L.teams.T.bat.includes(id)];})), 'subs', JSON.stringify(lu.filter(id=>!fixed.includes(id)))); }
 const Z=H.ev('tmLeague')(N); console.log('restPlan', JSON.stringify(Z.restPlan||{}).slice(0,300)); process.exit(0)})().catch(e=>{console.log(e.stack);process.exit(1)});
