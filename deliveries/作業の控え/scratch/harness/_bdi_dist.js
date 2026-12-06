const path=require('path');const D=require(path.resolve(process.argv[2])+'/headless-api.js').DotHeadless;
(async()=>{const H=new D({seed:48,quiet:true});await H.run({command:'newSeason',args:{team:'G'}});
for(const m of [1,2,3]){await H.run({command:'advanceMonth'});const N=H._N();const risk=H.ev('bdiRisk');const vals=[],ai=[],ci=[];
for(const t of Object.values(N.L.teams)){for(const id of [...(t.bat||[]),...(t.pit||[])]){const p=N.L.players[id];if(!p)continue;const R=risk(N,p);const mx=R?Math.max(...R.r):1;vals.push(mx);if(R){ai.push(Math.max(...R.ix.ai));ci.push(Math.max(...R.ix.ci));}}}
vals.sort((a,b)=>a-b);ai.sort((a,b)=>a-b);ci.sort((a,b)=>a-b);const q=(a,f)=>a[Math.floor(f*(a.length-1))];
const mean=vals.reduce((s,v)=>s+v,0)/vals.length,vr=vals.reduce((s,v)=>s+(v-mean)**2,0)/vals.length;
process.stdout.write(JSON.stringify({month:m,n:vals.length,mean:+mean.toFixed(3),sd:+Math.sqrt(vr).toFixed(3),q:[0,.1,.25,.5,.75,.9,1].map(f=>+q(vals,f).toFixed(2)),maxAi:[.1,.5,.9,1].map(f=>q(ai,f)),maxCi:[.1,.5,.9,1].map(f=>q(ci,f))})+'\n');}
process.exit(0);})().catch(e=>{process.stdout.write('ERR '+e.stack);process.exit(1)});
