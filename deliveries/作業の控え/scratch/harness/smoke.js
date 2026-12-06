const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const { b, p, errs, ev } = await boot(process.argv[2]);
  await newMgrGame(p, { team: process.argv[3] || 'T', league: JSON.parse(process.argv[4] || '{"T":1987}') });
  await days(p, +(process.argv[5] || 20));
  console.log(JSON.stringify(await ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm; const a=tmAuditSeason(N); return { y:S.y, N:S.N, done:S.done, games:Z.order.length, audit:{ok:a.ok, games:a.games, pOK:a.pitchersOK, bOK:a.battersOK, err:a.err.slice(0,8), warn:a.warn.slice(0,5), cat:a.catcher, ev:a.events}, adv: kmAdvice(N).map(x=>x.t), inj: Object.values(Z.inj).reduce((m,r)=>{m[r.st]=(m[r.st]||0)+1;return m;},{}), diag:(Z.diag||[]).map(d=>d.n+':'+d.lv), alerts: Z.alerts.length, run: N.tm && N.tm.run }; })()`), null, 1));
  console.log(errs.slice(0, 8).join('\n'));
  await b.close();
})();
