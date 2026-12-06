// P0 investigation: reproduce the reported defects on a given build by instrumenting the real game flow.
// Usage: node audit_baseline.js <html> <team> <teamYear> [outJson] [mode]
//   mode: fixed (default) = user fixes order/rotation/closer once at the start (reported play style)
const { boot, newMgrGame } = require('./lib');
const fs = require('fs');
(async () => {
  const [file, team = 'T', ty = '1987', outJson = '', mode = 'fixed'] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file);
  const league = {}; if (+ty !== 2004) league[team] = +ty;
  await newMgrGame(p, { team, league });
  await p.waitForTimeout(300);
  // instrumentation (outside the game logic: wraps simGame/playGame only to observe)
  await ev(`(()=>{
    const N = CUR_N, K = N.mgr, tid = K.team;
    if (${JSON.stringify(mode)} === 'fixed') {
      K.ord.dh = kmAutoOrder(N, tid, true); K.ord.nodh = kmAutoOrder(N, tid, false);
      kmSetRotation(N, kmRotation(N)); K.cl = kmCloser(N); K.su = kmSetups(N).slice(0, 2);
    }
    const A = window.__aud = { games: [], fatHist: {}, mode: ${JSON.stringify(mode)}, plan0: { dh: K.ord.dh, nodh: K.ord.nodh, rot: K.rot, cl: K.cl, su: K.su } };
    const oSim = simGame;
    simGame = function (ctx, H, Aw, opt) {
      const res = oSim.apply(this, arguments);
      try {
        const S = ctx.S || N.S, mine = H && H.id === tid ? H : Aw && Aw.id === tid ? Aw : null;
        const row = { md: ctx.md, kind: ctx.kind || ctx.sink && ctx.sink.kind || '', h: H && H.id, a: Aw && Aw.id, hs: res.hs, as: res.as };
        if (mine) {
          const dh = !!mine.dh, plan = (K.ord && K.ord[dh ? 'dh' : 'nodh']) || null;
          row.dh = dh; row.plan = plan ? plan.map(o => [o.id, o.pos]) : null;
          row.conf = mine.lineup.filter(id => mine.pos[id]).map(id => [id, mine.pos[id]]);
          row.sp = mine.sp; row.cl = mine.cl; row.su = [mine.su1, mine.su2]; row.rot = (K.rot || []).slice();
          const note = S.mgrNote && S.mgrNote[tid]; row.note = note ? note.lineup.map(x => [x[0], x[1]]) : null;
          row.fat = {}; for (const id of N.L.teams[tid].bat) row.fat[id] = S.fat ? (S.fat[id] || 0) : 0;
          row.pl = Object.keys(res.pl || {}).filter(id => N.L.teams[tid].pit.includes(id) || N.L.players[id] && N.L.players[id].team === tid);
          row.bl = Object.keys(res.bl || {}).filter(id => N.L.players[id] && N.L.players[id].team === tid);
          row.injBat = N.L.teams[tid].bat.filter(id => (N.L.players[id] || {}).inj > 0).length;
          A.games.push(row);
        }
      } catch (e) { (A.err = A.err || []).push(String(e && e.stack || e).slice(0, 300)); }
      return res;
    };
    return true;
  })()`);
  // run the regular season through the normal day advance
  let last = -1, guard = 0;
  for (;;) {
    const st = await ev(`(()=>{ const N=CUR_N||window.__game.state.npb, S=N.S; return { done:S?S.done:0, N:S?S.N:0, post:!!(S&&S.post), y:S&&S.y }; })()`);
    if (st.N && st.done >= st.N) break;
    await p.evaluate(() => { const G = window.__game; for (let i = 0; i < 5; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } });
    if (st.done === last && ++guard > 6) { console.log('stalled at', st); break; }
    last = st.done;
  }
  const rep = await ev(`(()=>{
    const N = CUR_N, S = N.S, tid = N.mgr.team, A = window.__aud, P = id => N.L.players[id], nm = id => P(id) ? shortName(P(id)) : id;
    const same = (a, b) => a && b && a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] === b[i][1]);
    const R = A.games.filter(g => g.kind === '' || g.kind === 'R' || g.kind == null);
    let planDiff = 0, planSetDiff = 0, noteDiff = 0, spOffRot = 0, catcherNoteDiff = 0; const diffEx = [];
    for (const g of R) {
      if (g.plan) { const pl = g.plan.filter(x => x[1] !== 'P'); if (!same(pl, g.conf)) { planDiff++; const ps = new Set(pl.map(x => x[0])), cs = new Set(g.conf.map(x => x[0])); if ([...ps].some(id => !cs.has(id))) planSetDiff++; if (diffEx.length < 6) diffEx.push({ md: g.md, plan: pl.map(x => nm(x[0]) + x[1]), conf: g.conf.map(x => nm(x[0]) + x[1]) }); } }
      if (g.note && !same(g.note, g.conf)) noteDiff++;
      const cC = g.conf.find(x => x[1] === 'C'), nC = g.note && g.note.find(x => x[1] === 'C'); if (cC && nC && cC[0] !== nC[0]) catcherNoteDiff++;
      if (g.rot && g.rot.length && !g.rot.includes(g.sp)) spOffRot++;
    }
    // fatigue vs actual appearances (who started in the confirmed lineup)
    const starts = {}; for (const g of R) for (const [id] of g.conf) starts[id] = (starts[id] || 0) + 1;
    const fatEnd = {}; for (const id of N.L.teams[tid].bat) fatEnd[nm(id)] = { fat: S.fat ? S.fat[id] || 0 : 0, starts: starts[id] || 0, G: S.bs[id] ? S.bs[id][B.G] : 0 };
    // relief usage league-wide
    const rel = []; for (const t of Object.keys(N.L.teams)) for (const id of [...N.L.teams[t].pit, ...(N.L.teams[t].fp || [])]) { const s = S.ps[id]; if (!s) continue; const g = s[Pp.G], gs = s[Pp.GS]; if (g - gs > 0) rel.push({ t, n: nm(id), G: g, GS: gs, OUT: s[Pp.OUT], NP: s[Pp.NP], ERA: s[Pp.OUT] ? +(s[Pp.ER] * 27 / s[Pp.OUT]).toFixed(2) : null }); }
    rel.sort((a, b) => (b.G - b.GS) - (a.G - a.GS));
    const st = S.st[tid];
    return { team: tid, y: S.y, record: st, games: R.length, planDiff, planSetDiff, noteDiff, catcherNoteDiff, spOffRot, diffEx, fatEnd, relTop: rel.slice(0, 12),
      relOver70: rel.filter(r => r.G - r.GS >= 70).length, relOver90: rel.filter(r => r.G - r.GS >= 90).length, err: A.err || [] };
  })()`);
  console.log(JSON.stringify(rep, null, 1).slice(0, 6000));
  if (outJson) fs.writeFileSync(outJson, JSON.stringify(rep, null, 1));
  if (errs.length) console.log('PAGE ERRORS:\n' + errs.slice(0, 10).join('\n'));
  await b.close();
})();
