const path=require('path'); const [hd, save, nd]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
(async()=>{ const H=new DotHeadless({seed:7,quiet:true}); H.loadSave(save); const N0=H._N(); const st0=JSON.parse(JSON.stringify(N0.S.fst||{})), done0=N0.S.done, f0=JSON.parse(JSON.stringify(N0.S.farm||{}));
 for(let i=0;i<+(nd||15);i++) H._day();
 const N=H._N(), S=N.S, out={}; out.done=[done0,S.done]; out.err=H.errors.slice(0,3);
 for(const lg of ['E','W']){ const teams=H.ev('FARM_LG')[lg]; const ids=Object.keys(S.farm).filter(id=>N.L.players[id]&&teams.includes(N.L.players[id].team)); const d=(id,k,i)=>((S.farm[id][k]||[])[i]||0)-(((f0[id]||{})[k]||[])[i]||0); const sb=i=>ids.reduce((s,id)=>s+d(id,'b',i),0), sp=i=>ids.reduce((s,id)=>s+d(id,'p',i),0);
  const g=teams.map(t=>{const a=S.fst[t]||[0,0,0], b=st0[t]||[0,0,0]; return a[0]+a[1]+a[2]-(b[0]+b[1]+b[2]);});
  out[lg]={ teamGames:g, batH:sb(3), pitH:sp(6), batHR:sb(4), pitHR:sp(14), batBB:sb(7), pitBB:sp(7), batK:sb(8), pitK:sp(8), batHBP:sb(12), pitHBP:sp(16), runs:sb(11), runsAllowed:sp(15), er:sp(9), rbi:sb(5), W:sp(2), L:sp(3), SV:sp(4), HLD:sp(10), CG:sp(11), SHO:sp(12), GS:sp(1), PA:sb(1), BF:sp(13), lens:[...new Set(ids.map(id=>(S.farm[id].b||S.farm[id].p).length))] };
  const bat=ids.filter(id=>S.farm[id].b&&d(id,'b',1)>=40).map(id=>d(id,'b',3)/d(id,'b',2)); out[lg].avgRange=[Math.min(...bat).toFixed(3),Math.max(...bat).toFixed(3), (sb(3)/sb(2)).toFixed(3)]; out[lg].era=(sp(9)*27/sp(5)).toFixed(2); out[lg].rpg=(sb(11)/ (g.reduce((a,b)=>a+b,0)/2) /2).toFixed(2);
 }
 out.flog=(S.flog||[]).slice(-3); console.log(JSON.stringify(out,null,0)); process.exit(0)})().catch(e=>{console.log(e.stack);process.exit(1)});
