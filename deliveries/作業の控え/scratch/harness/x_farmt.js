const path = require('path'); const [hdir, save] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 7, quiet: true }); await H.run({ command: 'loadSave', args: { path: save } }); let N = H._N();
  const live = H.ev('farmTitles')(N, N.S); console.log('phase', H._phase(N), 'y', N.S.y, 'live E', JSON.stringify(live && live.E));
  const r = await H.run({ command: 'finishSeason' }); console.log('finish', r.ok, r.error && r.error.code);
  for (let i = 0; i < 80 && !(H._N().H || []).some(a => a.farm); i++) H._day();
  N = H._N(); const A = (N.H || []).find(a => a.farm); if (!A) { console.log('no awards yet', H._phase(N)); process.exit(0); }
  console.log('year', A.y, 'farm', JSON.stringify(A.farm)); console.log('texts', JSON.stringify(Object.entries(A.t).filter(([k]) => /:f_/.test(k)).slice(0, 6)));
  const wid = A.farm.E.avg ? A.farm.E.avg.id : Object.values(A.farm.E)[0].id, p = N.L.players[wid]; console.log('winner', p.n, 'hx', JSON.stringify((p.hx || []).filter(h => /リーグ/.test(h[1]))), 'fxr', JSON.stringify(p.fxr));
  const lines = H.ev('farmDetailLines')(p.fxr[A.y]); console.log('detail', JSON.stringify(lines));
  const nonWinner = Object.values(N.L.players).filter(q => q.fxr).length; console.log('players with detailed farm record', nonWinner, 'titles', ['E', 'W'].reduce((s, lg) => s + Object.keys(A.farm[lg]).length, 0));
  process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
