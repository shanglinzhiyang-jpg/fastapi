const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const { b, p, errs, ev } = await boot(process.argv[2]);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await ev(`(()=>{ window.__rc = {calls:0, no:0, why:{}}; const o = tmAvail; tmAvail = function(){ const r = o.apply(this, arguments); window.__rc.calls++; if(!r.ok){window.__rc.no++; const k=r.why.replace(/[0-9]+/g,'#'); window.__rc.why[k]=(window.__rc.why[k]||0)+1;} return r; }; return 1; })()`);
  await days(p, 30);
  console.log(await ev(`(()=>{ const N=CUR_N,S=N.S; const ids=Object.keys(S.tm.pen); const top = ids.map(id=>({id, n: tmName(N,id), app:S.tm.pen[id].app, gs:S.tm.pen[id].gs, G:(S.ps[id]||[])[0]})).sort((a,b)=>b.app-a.app).slice(0,5); return {rc: window.__rc, nPen: ids.length, top, done:S.done, sample: S.tm.pen[top[0].id].e.slice(-8), now: tmNowDay(N)}; })()`));
  console.log(errs.slice(0, 5).join('\n'));
  await b.close();
})();
