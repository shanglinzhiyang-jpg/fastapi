// Full pennant run with independent instrumentation (wraps playGame/simGame from outside the TM module).
// node season_run.js <html> <outJson> [team] [teamYear] [mode fixed|ai] [rest suggest|auto|off] [seed] [leagueJSON]
const { boot, newMgrGame } = require('./lib');
const fs = require('fs');
(async () => {
  const [file, outJson, team = 'T', ty = '1987', mode = 'fixed', rest = 'auto', seed = '', lg = '', dna = '', det = ''] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file, { seed: seed || null, det: det === 'det' });
  const league = lg ? JSON.parse(lg) : (+ty !== 2004 ? { [team]: +ty } : {});
  if (seed) await p.evaluate(s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; let x = h || 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return (x >>> 0) / 4294967296; }; }, seed);
  await newMgrGame(p, { team, league });
  await p.waitForTimeout(300);
  const hasTM = await ev(`typeof tmSeason === 'function'`);
  await ev(`(()=>{
    const N = CUR_N, K = N.mgr, tid = K.team;
    if (${JSON.stringify(mode)} === 'fixed') { K.ord.dh = kmAutoOrder(N, tid, true); K.ord.nodh = kmAutoOrder(N, tid, false); kmSetRotation(N, kmRotation(N)); K.cl = kmCloser(N); K.su = kmSetups(N).slice(0, 2); }
    if (typeof tmCfg === 'function') tmCfg(N).rest = ${JSON.stringify(rest)};
    if (typeof fdnaCfg === 'function' && ${JSON.stringify(dna)}) { const D = fdnaCfg(N); if (${JSON.stringify(dna)} === 'off') D.on = 0; else { D.on = 1; D.str = ${JSON.stringify(dna)}; } }
    const A = window.__A = { games: [], relDays: {}, pred: [], err: [] };
    const dayOf = (S, kind, r, md) => { if (kind === 'R' && r < 900) { const x = rdMD(S, r); return S.y * 360 + (x.m - 1) * 30 + (x.d - 1); } return S.y * 360 + md * 3 + ((r - 900) % 2); };
    const oPG = playGame;
    playGame = function (N2, S, h, a, kind, md, round, out, preRes) {
      const mine = h === tid || a === tid; let pred = null;
      try { if (mine && kind === 'R') { const sp = kmNextSP(N2); pred = sp ? sp.id : null; } } catch (e) { }
      const day = dayOf(S, kind, round, md), plan = mine ? JSON.parse(JSON.stringify((K.ord && K.ord[TEAM[h].lg === 'P' ? 'dh' : 'nodh']) || null)) : null;
      A.cur = { day, kind, round, h, a, mine, conf: {} };
      const res = oPG.apply(this, arguments);
      try {
        const row = { day, kind, round, h, a, hs: res.hs, as: res.as, mine };
        // relievers: day ledger (independent of TM)
        for (const id of Object.keys(res.pl || {})) { const v = res.pl[id], q = N2.L.players[id]; if (!q) continue; (A.relDays[id] = A.relDays[id] || []).push([day, v[0], v[9], q.team, kind]); }
        if (kind === 'R') { A.paAll = A.paAll || {}; for (const id of Object.keys(res.bl || {})) { const q = N2.L.players[id]; if (q && q.pos !== 'P' && res.bl[id][0] > 0) A.paAll[id] = (A.paAll[id] || 0) + 1; } }
        if (mine) {
          row.plan = plan ? plan.map(o => [o.id, o.pos]) : null; row.conf = A.cur.conf[tid] || null; row.pred = pred;
          row.actSP = Object.keys(res.pl || {}).find(id => res.pl[id][0] && N2.L.players[id] && N2.L.players[id].team === tid) || null;
          row.pa = Object.keys(res.bl || {}).filter(id => N2.L.players[id] && N2.L.players[id].team === tid && N2.L.players[id].pos !== 'P');
          row.app = res.app ? res.app[tid] : null;
        }
        if (Math.abs(res.hs - res.as) >= 5) row.blow = 1;
        A.games.push(row);
      } catch (e) { A.err.push(String(e).slice(0, 200)); }
      A.cur = null; return res;
    };
    const oSim = simGame;
    simGame = function (ctx, H, Aw, opt) { try { if (A.cur) for (const T of [H, Aw]) if (T && T.id === tid) A.cur.conf[tid] = T.lineup.filter(id => T.pos[id]).map(id => [id, T.pos[id]]); } catch (e) { } return oSim.apply(this, arguments); };
    return true;
  })()`);
  let last = -1, guard = 0; const t0 = Date.now();
  for (;;) {
    const st = await ev(`(()=>{ const N=CUR_N||window.__game.state.npb, S=N&&N.S; return { done:S?S.done:0, N:S?S.N:0 }; })()`);
    if (st.N && st.done >= st.N) break;
    await p.evaluate(() => { const G = window.__game; for (let i = 0; i < 5; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } });
    if (st.done === last && ++guard > 6) break; last = st.done;
  }
  let out; try { out = await ev(`(()=>{
    const N = CUR_N, S = N.S, tid = N.mgr.team, A = window.__A, P = id => N.L.players[id], nm = id => P(id) ? shortName(P(id)) : id;
    const R = A.games.filter(g => g.kind === 'R'), my = R.filter(g => g.mine);
    const same = (x, y) => x && y && x.length === y.length && x.every((q, i) => q[0] === y[i][0] && q[1] === y[i][1]);
    // A03/A04: plan vs confirmed
    let planEq = 0, planAvail = 0, planAvailEq = 0, noReason = 0; const ex = [];
    const Z = S.tm || {}, recs = Z.games || {}, order = Z.order || [];
    const tmMine = order.map(id => recs[id]).filter(G => G && G.k === 'R' && (G.h === tid || G.a === tid));
    for (const g of my) { if (!g.plan || !g.conf) continue; const pl = g.plan.filter(x => x[1] !== 'P'); if (same(pl, g.conf)) planEq++; }
    for (const G of tmMine) { if (!G.dif) continue; for (const d of G.dif) if (/理由の記録なし/.test(d.t || '')) noReason++; }
    // A06: predicted SP vs actual SP
    let spEq = 0, spN = 0; for (const g of my) { if (!g.pred || !g.actSP) continue; spN++; if (g.pred === g.actSP) spEq++; else if (ex.length < 5) ex.push(['sp', nm(g.pred), nm(g.actSP), g.day]); }
    // A01: every batter with a PA has a TM load entry that day; S.bs G == appearances
    let paN = 0, paLoad = 0; const L = (Z.load || {}), paBy = {};
    // 公式戦（12球団すべて）で打席のあった試合数と、負荷台帳の「打席のあった出場数」を選手ごとに照合（オールスター等の公式戦以外は含めない）
    for (const id in (A.paAll || {})) { paN++; if (L[id] && num(L[id].npa) === A.paAll[id]) paLoad++; else if ((A.paMis = A.paMis || []).length < 5) A.paMis.push([nm(id), A.paAll[id], L[id] && L[id].npa]); }
    let gEq = 0, gNp = 0; for (const id in L) { const q = P(id); if (!q || q.team !== tid || q.pos === 'P') continue; gNp++; if (S.bs[id] && num(S.bs[id][B.G]) === num(L[id].n)) gEq++; }
    // A07/B04/B10: reliever usage from independent ledger
    let tri = 0, dh2 = 0, maxApp = 0, over70 = 0, over80 = 0, over90 = 0; const emg = new Set((Z.alerts || []).filter(a => a.k === 'emg').map(a => a.id + '@' + a.d));
    let triEmg = 0;
    for (const id in A.relDays) { const E = A.relDays[id].filter(x => x[4] === 'R'), days = E.filter(x => !x[1]).map(x => x[0]); const ds = new Set(days); const app = days.length; maxApp = Math.max(maxApp, app); if (app >= 70) over70++; if (app >= 80) over80++; if (app >= 90) over90++;
      const cnt = {}; for (const d of days) cnt[d] = (cnt[d] || 0) + 1; for (const d in cnt) if (cnt[d] > 1) { if (emg.has(id + '@' + d)) triEmg++; else { dh2++; (A.dh2x = A.dh2x || []).push({ id, n: nm(id), d: +d, rows: A.relDays[id].filter(x => x[0] === +d), games: A.games.filter(g => g.day === +d && (g.h === A.relDays[id][0][3] || g.a === A.relDays[id][0][3])).map(g => [g.kind, g.round, g.h, g.a]), alerts: (Z.alerts || []).filter(a => a.id === id).slice(-5) }); } }
      for (const d of ds) if (ds.has(d - 1) && ds.has(d - 2) && ds.has(d - 3)) { if (emg.has(id + '@' + d)) triEmg++; else tri++; } }
    // league run environment & starters
    let runs = 0, gN = 0; for (const g of R) { runs += g.hs + g.as; gN++; }
    let spOut = 0, spN2 = 0; for (const id in S.ps) { const s = S.ps[id]; if (s[1] > 0) { spOut += s[6] * (s[1] / Math.max(1, s[0])); spN2 += s[1]; } }
    // A02: auto-rest → rested player starts again within 3 of his team's next games
    let restN = 0, restBack = 0; for (let i = 0; i < tmMine.length; i++) { const G = tmMine[i]; for (const d of (G.dif || [])) { if (!/のため休養/.test(d.t || '')) continue; restN++; const nx = tmMine.slice(i + 1, i + 4); if (nx.some(H => H.x && H.x[tid] && H.x[tid].st.some(r => r[0] === d.id))) restBack++; } }
    // S.fat legacy == confirmed starts
    const starts = {}; for (const g of my) for (const [id] of g.conf || []) starts[id] = (starts[id] || 0) + 1;
    let fatEq = 0, fatN = 0; for (const id of N.L.teams[tid].bat) { if (!(id in (S.fat || {}))) continue; fatN++; const st = starts[id] || 0; }
    // injuries: CPU core players stuck as 一軍候補
    const day = typeof tmNowDay === 'function' ? tmNowDay(N) : 0; let stuck = 0, candN = 0, holdN = 0; const injHist = {}; for (const [id, R2] of Object.entries(Z.inj || {})) { for (const h of R2.hist || []) injHist[h[0]] = (injHist[h[0]] || 0) + 1; if (R2.st === 'cand') { candN++; if (R2.core && R2.t !== tid && day - R2.since > 10 && !R2.hold) stuck++; if (R2.hold) holdN++; } }
    const au = typeof tmAuditSeason === 'function' ? tmAuditSeason(N) : null;
    const diag = (Z.diag || []).map(d => [d.sid, d.lv]); const dup = diag.length - new Set(diag.map(x => x.join('|'))).size;
    // blowout rest: substitutions per team-game in blowouts vs others (from TM records)
    let bSub = 0, bG = 0, cSub = 0, cG = 0; for (const id of order) { const G = recs[id]; if (!G || G.k !== 'R') continue; const blow = Math.abs(G.s[0] - G.s[1]) >= 5; for (const t of [G.h, G.a]) { const X = G.x[t]; if (!X) continue; const n = X.subs.filter(r => { const q = P(r[0]); return q && q.pos !== 'P' && r[1] !== 'PH'; }).length; if (blow) { bSub += n; bG++; } else { cSub += n; cG++; } } }
    return { hasTM: ${hasTM}, team: tid, y: S.y, N: S.N, record: S.st[tid], myGames: my.length, gEq, gN: gNp, planEq, planComparable: my.filter(g => g.plan && g.conf).length, noReason, spEq, spN, paN, paLoad, tri, dh2, triEmg, maxApp, over70, over80, over90, emgN: (Z.alerts || []).filter(a => a.k === 'emg').length,
      leagueRG: gN ? +(runs / gN / 2).toFixed(3) : null, spIP: spN2 ? +(spOut / spN2 / 3).toFixed(2) : null, restN, restBack, injHist, candN, stuck, holdN, audit: au ? { ok: au.ok, games: au.games, pOK: au.pitchersOK, bOK: au.battersOK, err: au.err.slice(0, 5), warn: au.warn.slice(0, 5), cat: au.catcher, ev: au.events } : null,
      diagN: diag.length, diagDup: dup, blowSubPerTeamGame: bG ? +(bSub / bG).toFixed(3) : null, closeSubPerTeamGame: cG ? +(cSub / cG).toFixed(3) : null, ex, paMis: A.paMis || [], dh2x: (A.dh2x || []).slice(0, 5), err: A.err.slice(0, 5),
      dna: (()=>{ if (typeof fdnaCfg !== 'function') return null; const D = fdnaCfg(N), L = (S.tm && S.tm.dnaLog) || [], M = (N.tm && N.tm.cpuMoney) || {}, evs = (N.tm && N.tm.ev) || [];
        const signs = L.filter(e => e.k === 'sign'), got = signs.filter(e => e.dec === '獲得'), skip = signs.filter(e => e.dec === '見送り');
        const gotOk = got.filter(e => { const q = N.L.players[e.id]; return q && (q.team === e.t || (N.trd && (N.trd.list || []).some(x => x.ga.includes(e.id) || x.gb.includes(e.id)))) && evs.some(v => v.k === 'cpu-fr' && v.id === e.id && v.cost === e.cost); }).length;
        const frMax = Math.max(...TEAMS.map(t => { const T = N.L.teams[t.id]; return [...T.bat, ...T.pit, ...(T.fb || []), ...(T.fp || [])].map(id => N.L.players[id]).filter(q => q && q.fr).length; }));
        return { on: D.on, str: D.str, log: L.length, kinds: L.reduce((m, e) => (m[e.k] = (m[e.k] || 0) + 1, m), {}), signGot: got.length, signGotVerified: gotOk, signSkip: skip.length, moneyMin: Math.min(0, ...Object.values(M).map(Number)), frMaxPerTeam: frMax }; })(),
      trades: (N.trd && N.trd.list || []).filter(x => x.y === S.y).length, cpuFr: Object.keys(S.cpuFr || {}).length,
      pctSD: (()=>{ const v = TEAMS.map(t => { const s2 = S.st[t.id]; return s2[0] / Math.max(1, s2[0] + s2[1]); }), m = v.reduce((a, b) => a + b, 0) / v.length; return +Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length).toFixed(4); })(),
      hash: (()=>{ const str = JSON.stringify([S.st, S.bs, S.ps, TEAMS.map(t => N.L.teams[t.id].bat.concat(N.L.teams[t.id].pit))]); let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16) + ':' + str.length; })(),
      ai1035: S.ai1035 ? { games: S.ai1035.games, pitches: S.ai1035.pitches } : null, leadV2: S.leadV2 ? Object.keys(S.leadV2.catchers || {}).length : 0, fatLegacy: Object.fromEntries(N.L.teams[tid].bat.slice(0, 12).map(id => [nm(id), [S.fat && S.fat[id] || 0, starts[id] || 0]])) };
  })()`); } catch (e) { out = { summaryError: String(e.message || e).slice(0, 300), raw: await p.evaluate(() => { const A = window.__A; return A ? { games: A.games.length, err: A.err } : null; }) }; }
  out.ms = Date.now() - t0; out.pageErrors = errs.slice(0, 10);
  fs.writeFileSync(outJson, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out).slice(0, 1500));
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
