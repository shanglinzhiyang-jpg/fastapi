const { boot, newMgrGame, days } = require('./lib');
(async () => { const B = await boot(process.argv[2], { seed: 4 }); await newMgrGame(B.p, { team: 'T', league: { T: 1987 } });
  await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb; Object.assign(ilCfg(N), { mode:'18', total:'keep' }); return 1; })()`); await days(B.p, 1);
  await B.ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord={ dh:null, nodh:kmAutoOrder(N,K.team,false) }; kmSetRotation(N,kmRotation(N)); return 1; })()`);
  const Rg = await B.ev(`ilRange(CUR_N.S)`); for (let i = 0; i < 60; i++) { const d = await B.ev(`CUR_N.S.done`); if (d >= Rg.iS - 3) break; await days(B.p, 1); }
  console.log(JSON.stringify(await B.ev(`(()=>{ const N=CUR_N,T=N.L.teams[N.mgr.team],my=N.mgr.team; const ss=T.bat.map(id=>N.L.players[id]).filter(p=>p&&tmCanPlay(p,'SS')>=1).map(p=>[tmName(N,p.id),p.pos,tmCanPlay(p,'SS'),p.inj||0]); const star=N.L.players[kmAutoOrder(N,my,true).find(q=>q.pos==='SS').id]; star.susp=3;
    const kb=kmBats; kmBats=function(N2,t2,all){ const L=kb.apply(this,arguments); return t2===my&&!all?L.filter(p=>!(num(p.susp)>0)):L; }; const o=kmAutoOrder(N,my,true); kmBats=kb; const f=ilFixPos(N,o); const L=tmProposals(N).filter(x=>x.act.type==='ilOrder'); return { star:tmName(N,star.id), ssCapable:ss, ord:o.map(q=>tmName(N,q.id)+q.pos+':'+tmCanPlay(N.L.players[q.id],q.pos)), fixed:f&&f.map(q=>tmName(N,q.id)+q.pos), props:L.map(x=>x.t) }; })()`)));
  process.exit(0); })();
