const path=require('path');const HD=process.argv[2];const {DotHeadless}=require(path.resolve(HD,'headless-api.js'));
const h=new DotHeadless({enginePath:path.resolve(HD,'engine.js'),seed:23});h.newSeason({team:'T',year:2000,leagueYear:2000});
const Q=s=>h.ev(`(function(){const N=window.__game.state.npb;${s}})()`);console.log(Q("return [!!N.S, typeof N.S, Object.keys(N).slice(0,12)]"));
const fr=Q(`const T=N.L.teams.T; const all=[...T.bat,...T.pit,...T.fb,...T.fp]; return {n:all.length, ids:T.fb.filter(id=>N.L.players[id]&&!N.L.players[id].fr&&id!=='ME').sort((a,b)=>ovrOf(N.L.players[a])-ovrOf(N.L.players[b])).slice(0,2)};`);
console.log(JSON.stringify(fr));
console.log(Q(`return ${JSON.stringify(fr.ids)}.map(id=>JSON.stringify(window.__mrel.run(N,id,'free')).slice(0,200));`));
console.log(Q(`const T=N.L.teams.T; return [...T.bat,...T.pit,...T.fb,...T.fp].length;`));
process.exit(0);
