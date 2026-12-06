const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const { b, p, errs, ev } = await boot(process.argv[2]);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  if (process.argv[3]) await ev(`(()=>{ tmCfg(CUR_N).rest = ${JSON.stringify(process.argv[3])}; const N=CUR_N,K=N.mgr; K.ord.dh = kmAutoOrder(N, K.team, true); K.ord.nodh = kmAutoOrder(N, K.team, false); return 1; })()`);
  await days(p, 25);
  console.log(JSON.stringify(await ev(`(()=>{ const N=CUR_N,S=N.S,day=tmNowDay(N),T=N.L.teams[N.mgr.team]; const rows=T.bat.map(id=>N.L.players[id]).filter(Boolean).map(p=>{const s=tmFatState(S,p,day); return [shortName(p), p.pos, p.age, s.f, s.thr, s.label, s.d7, (S.bs[p.id]||[])[0]||0];}); const Z=S.tm; const rest=Object.keys(Z.rest||{}).map(id=>tmName(N,id)); const why={}; for(const gid of Z.order){const G=Z.games[gid]; if(G.dif) for(const d of G.dif){ const k=d.k+':'+(d.t||'').replace(/[0-9]+/g,'#').slice(0,40); why[k]=(why[k]||0)+1; }} return {rows, rest, why}; })()`), null, 0));
  console.log(errs.slice(0, 5).join('\n'));
  await b.close();
})();
