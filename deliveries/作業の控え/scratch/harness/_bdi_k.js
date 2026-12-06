const path=require('path');const D=require(path.resolve(process.argv[2])+'/headless-api.js').DotHeadless;
const KS=[[2.4,1.2],[4,2],[5,3],[6,3],[6,4],[8,4]];
(async()=>{const H=new D({seed:48,quiet:true});await H.run({command:'newSeason',args:{team:'G'}});
const acc=KS.map(()=>[]);
for(const m of [1,2,3,4,5]){await H.run({command:'advanceMonth'});const N=H._N();const risk=H.ev('bdiRisk');
for(const t of Object.values(N.L.teams)){for(const id of [...(t.bat||[]),...(t.pit||[])]){const p=N.L.players[id];if(!p)continue;const R=risk(N,p);
KS.forEach(([a,c],k)=>{let mx=1;if(R)for(let i=0;i<10;i++){const x=R.ix.ai[i]/100,y=R.ix.ci[i]/100;mx=Math.max(mx,1+a*x*x+c*y*y);}acc[k].push(mx);});}}}
KS.forEach(([a,c],k)=>{const v=acc[k],n=v.length,mean=v.reduce((s,x)=>s+x,0)/n;const m=v.map(x=>Math.min(3.5,Math.max(0.5,x/mean)));const Em=m.reduce((s,x)=>s+x,0)/n,Em2=m.reduce((s,x)=>s+x*x,0)/n;const s=v.slice().sort((x,y)=>x-y);
process.stdout.write(JSON.stringify({a,c,norm:+mean.toFixed(3),sd:+Math.sqrt(v.reduce((s,x)=>s+(x-mean)**2,0)/n).toFixed(3),q10:+(s[Math.floor(.1*n)]/mean).toFixed(2),q90:+(s[Math.floor(.9*n)]/mean).toFixed(2),max:+(s[n-1]/mean).toFixed(2),injuredMeanM:+(Em2/Em).toFixed(3)})+'\n');});
process.exit(0);})().catch(e=>{process.stdout.write('ERR '+e.stack);process.exit(1)});
