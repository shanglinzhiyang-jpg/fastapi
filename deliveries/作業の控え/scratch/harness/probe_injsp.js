const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const file = process.argv[2];
  const B = await boot(file, { seed: 5 }); await newMgrGame(B.p, { team: 'T', league: { T: 1987 } }); await days(B.p, 1);
  await B.ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord={ dh:null, nodh:kmAutoOrder(N,K.team,false) }; kmSetRotation(N,kmRotation(N)); K.cl=kmCloser(N); K.su=kmSetups(N).slice(0,2); return 1; })()`);
  await days(B.p, 6);
  for (let k = 0; k < 3; k++) {
    const pre = await B.ev(`(()=>{ const N=CUR_N,S=N.S; const r=tmUserNextSP(N,S,tmNowDay(N),true); const p=r&&(r.p||r); if(!p) return null; p.inj=1; window.__INJLOG=[]; return { id:p.id, done:S.done, n:S.tm.order.length }; })()`);
    // hook: record inj of that pitcher at the moment the starter is chosen
    await B.ev(`(()=>{ if(!window.__wrapped){ window.__wrapped=1; const f=tmUserNextSP; tmUserNextSP=function(N,S,d,c){ const r=f.apply(this,arguments); const p=r&&(r.p||r); if(c) window.__INJLOG.push([S.done, p&&p.id, p&&p.inj, r&&r.why]); return r; }; } return 1; })()`);
    await days(B.p, 1);
    const post = await B.ev(`(()=>{ const N=CUR_N,Z=N.S.tm,my=N.mgr.team; const out=[]; for (const id of Z.order.slice(${pre.n})) { const G=Z.games[id], X=G&&G.x&&G.x[my]; const q=X&&X.pit.find(r=>r[1]); if (q) out.push([id,q[0]]); } return { games:out, log:window.__INJLOG, injNow:N.L.players['${pre.id}'].inj, done:N.S.done }; })()`);
    console.log(JSON.stringify({ pre, post }));
  }
  process.exit(0);
})();
