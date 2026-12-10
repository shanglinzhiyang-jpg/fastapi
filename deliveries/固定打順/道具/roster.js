const path=require('path');const [HD,year,team,user]=process.argv.slice(2);
const {DotHeadless}=require(path.resolve(HD,'headless-api.js'));
const h=new DotHeadless({enginePath:path.resolve(HD,'engine.js'),seed:1});
h.newSeason({team:user,year:+year,leagueYear:+year});
console.log(JSON.stringify(h.ev(`(function(){const N=window.__game.state.npb,T=N.L.teams[${JSON.stringify(team)}];const P=id=>N.L.players[id]||(N.P&&N.P[id]);
const tm=TEAMS.find(x=>x.id===${JSON.stringify(team)});return {ry:tm&&tm.ry,my:tmMyTeam(N),bat:T.bat.map(id=>{const p=N.L.players[id];return p?[id,p.name,p.pos,p.kkey||'',p.inj||0]:[id]})}})()`)));
process.exit(0);
