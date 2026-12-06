const { boot, newMgrGame } = require('./lib');
(async () => {
  const [fa, fb, nd] = process.argv.slice(2);
  const one = async f => { const { b, p, ev } = await boot(f, { seed: 'fd01', det: 1 }); await p.evaluate(() => window.__TM_DET_RESET && window.__TM_DET_RESET()); await newMgrGame(p, { team: 'T', league: { T: 1987 } });
    await ev(`(()=>{ if (typeof fdnaCfg==='function') fdnaCfg(CUR_N).on=0; window.__g=[]; window.__rc=0; const o=playGame; playGame=function(N,S,h,a,kind,md,round){ const r=o.apply(this,arguments); window.__g.push([S.done,round,h,a,r.hs,r.as,window.__tmEval?0:0]); return r; }; return 1; })()`);
    await p.evaluate(n => { window.__TM_DET_RESET && window.__TM_DET_RESET(); const G = window.__game; for (let i = 0; i < n; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } }, +nd);
    const g = await p.evaluate(() => window.__g); await b.close(); return g; };
  const [A, B] = await Promise.all([one(fa), one(fb)]);
  const k = A.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(B[i]));
  console.log('games', A.length, B.length, 'first diff', k, k >= 0 ? JSON.stringify(A[k]) + ' | ' + JSON.stringify(B[k]) : '', k > 0 ? 'prev ' + JSON.stringify(A[k - 1]) : '');
})();
