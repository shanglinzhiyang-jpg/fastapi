const path=require('path');const [HD]=process.argv.slice(2);const out=s=>process.stdout.write(s+"\n");
const {DotHeadless}=require(path.join(HD,'headless-api.js'));
(async()=>{const A=new DotHeadless({seed:7,quiet:true,logs:false});A.newSeason({team:'T',year:2000,leagueYear:2000});
const t0=Date.now();const r=await A.run({command:'advanceTo',args:{date:'2000-04-30'}});out('adv '+JSON.stringify(r.ok)+' '+(r.error&&JSON.stringify(r.error))+' date '+A._date()+' games '+A._myGames(A._N())+' ms '+(Date.now()-t0));
const R=A.getRoster('T');out(R.batters.map(p=>p.id+':'+p.name+':'+p.pos).join(' '));out('P '+R.pitchers.map(p=>p.id+':'+p.name+':'+(p.role||'')).join(' '));
const st=A.getPlayerStats({team:'T'});out(st.players.filter(p=>p.type==='bat').map(p=>`${p.name} PA${p.PA} AVG${p.AVG} HR${p.HR}`).join(' | '));
const dec=A.ev('hlDecision')(A._N());out('next '+JSON.stringify({date:dec&&dec.date,lineup:dec&&dec.lineup.map(x=>x.name+':'+x.pos)}));
require('fs').writeFileSync(process.argv[3],A.saveText?A.saveText():JSON.stringify(A.exportSave()));out('saved');process.exit(0);})().catch(e=>{out("ERR "+(e&&e.stack||e));process.exit(1)});
