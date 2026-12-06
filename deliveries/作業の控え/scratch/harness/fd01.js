// FD01: DNA OFF must reproduce v1.5 exactly (same initial state & RNG). The whole regular season runs in ONE evaluate call
// (no timers can interleave), then season stats, standings and rosters are hashed.
const { boot, newMgrGame } = require('./lib');
const fs = require('fs');
(async () => {
  const [v15, p4, outJson] = process.argv.slice(2);
  const run = async (f, dna) => { const { b, p, ev, errs } = await boot(f, { seed: 'fd01', det: 1 }); await p.evaluate(() => window.__TM_DET_RESET && window.__TM_DET_RESET()); await newMgrGame(p, { team: 'T', league: { T: 1987 } });
    await ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord.dh=kmAutoOrder(N,K.team,true); K.ord.nodh=kmAutoOrder(N,K.team,false); kmSetRotation(N,kmRotation(N)); K.cl=kmCloser(N); K.su=kmSetups(N).slice(0,2); if (typeof fdnaCfg==='function') { const D=fdnaCfg(N); D.on=${dna === 'off' ? 0 : 1}; D.str=${JSON.stringify(dna === 'off' ? 'std' : dna)}; } return 1; })()`);
    const t0 = Date.now();
    await p.evaluate(() => { window.__TM_DET_RESET && window.__TM_DET_RESET(); const G = window.__game; for (let i = 0; i < 64; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; if (N && N.S && N.S.done >= N.S.N) break; G.soloNextDay(); G.morningNotes = []; } });
    const r = await ev(`(()=>{ const N=CUR_N,S=N.S, h=str=>{ let x=2166136261; for (let i=0;i<str.length;i++){ x^=str.charCodeAt(i); x=Math.imul(x,16777619)>>>0; } return x.toString(16); };
      return { done:S.done, st:h(JSON.stringify(S.st)), bs:h(JSON.stringify(S.bs)), ps:h(JSON.stringify(S.ps)), rosters:h(JSON.stringify(TEAMS.map(t=>[N.L.teams[t.id].bat,N.L.teams[t.id].pit,N.L.teams[t.id].fb,N.L.teams[t.id].fp]))), money:N.mgr.money, tmGames:S.tm.order.length, record:S.st.T, dnaLog:(S.tm.dnaLog||[]).length }; })()`);
    r.ms = Date.now() - t0; r.errors = errs.slice(0, 3); await b.close(); return r; };
  const [A, Bo, Bs] = await Promise.all([run(v15, 'off'), run(p4, 'off'), run(p4, 'std')]);
  const same = ['done', 'st', 'bs', 'ps', 'rosters', 'money', 'tmGames'].every(k => A[k] === Bo[k]);
  const out = { status: same ? 'PASS' : 'FAIL', v15: A, dnaOff: Bo, dnaOnStd: Bs, onDiffers: Bs.st !== A.st };
  fs.writeFileSync(outJson, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
})();
