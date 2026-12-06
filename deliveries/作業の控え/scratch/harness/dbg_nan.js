const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [file] = process.argv.slice(2);
  const { b, p, ev } = await boot(file);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, 30);
  console.log(JSON.stringify(await ev(`(()=>{ const N=CUR_N,K=N.mgr,Z=N.S.tm; const C=kmFrCands(N); return { money:K.money, frc:C.map(c=>({n:c.n,cost:c.cost,typ:typeof c.cost,ovr:c.tmScout&&c.tmScout.ovr, est:c.tmScout&&c.tmScout.est, keys:Object.keys(c).filter(k=>c[k]!==c[k])})), rmeet:(Z.rmeet||[]).map(r=>({n:r.n,weak:r.weak,money:r.money,opts:r.opts.filter(o=>o.k==='fr').map(o=>o.t+' / '+o.why)})), fr:frCount(N,K.team), frAll:[...kmT(N).bat,...kmT(N).pit,...kmT(N).fb,...kmT(N).fp].map(id=>N.L.players[id]).filter(q=>q&&q.fr).map(q=>q.n) }; })()`), null, 1));
  await b.close();
})();
