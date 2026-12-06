const path=require('path');const D=require(path.resolve(process.argv[2])+'/headless-api.js').DotHeadless;
(async()=>{const seed=+(process.argv[3]||1);const H=new D({seed,quiet:true});await H.run({command:'newSeason',args:{team:'T'}});
await H.run({command:'scenarioSetup',args:{difficulty:'hard'}});
const st=()=>{const N=H._N(),K=N.mgr,Z=K.scen;return {date:H._date(),evalY:K.evalY,done:N.S.done,N:N.S.N,ch:Z&&Z.ch.map(c=>c.st+':'+c.goals.map(q=>q.ok).join(','))}};
await H.run({command:'finishSeason'});process.stdout.write(JSON.stringify(['afterFS',st()])+'\n');
await H.run({command:'finishPostseason'});process.stdout.write(JSON.stringify(['afterPS',st()])+'\n');
for(let i=0;i<20;i++){H._act();H.G.soloNextDay();H.G.morningNotes=[];}process.stdout.write(JSON.stringify(['+20d',st()])+'\n');process.exit(0);})().catch(e=>{process.stdout.write('ERR '+e.stack);process.exit(1)});
