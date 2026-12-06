const path=require('path'); const [hd, save]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
(async()=>{ const H=new DotHeadless({seed:7,quiet:true}); H.loadSave(save); const N=H._N(), S=N.S, my=H._myTeam(N);
 const L=H.ev('hlTeamList'), A=H.ev('hlTeamAct');
 let r=L(N,'bullpen',{}); console.log('starters', JSON.stringify(r.starters).slice(0,900));
 const T=N.L.teams[my], rel=T.pit.map(id=>N.L.players[id]).filter(p=>p.role!=='SP'&&!(p.inj>0)&&p.id!==N.mgr.cl).sort((a,b)=>b.sta-a.sta)[0];
 console.log('em', JSON.stringify(A(N,{type:'rotation.emergency',player:rel.id})));
 r=L(N,'bullpen',{}); console.log('next', JSON.stringify(r.starters.nextStarter));
 const lg0=(S.tm.pen[rel.id]||{e:[]}).e.length;
 for(let i=0;i<3;i++){ H._stepGame(); const e=(S.tm.pen[rel.id]||{e:[]}).e; if(e.length>lg0){ console.log('rel ledger', JSON.stringify(e.slice(lg0))); break; } }
 console.log('emSP after', JSON.stringify(N.mgr.emSP), JSON.stringify(N.mgr.emLast), JSON.stringify(N.mgr.srLog));
 process.exit(0); })().catch(e=>{console.log('ERR',e.stack);process.exit(1)});
