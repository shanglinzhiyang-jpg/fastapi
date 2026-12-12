// 納品131 の事前の調べ（開発用のデータだけ）：試合ごとに n 回試して、決まった規則で 1 つを確定しながら進む。
// すべての試行の特徴（条件の値）を記録する（見本の重みのつけ方・条件どうしの相関の調べに使う）。
// laGames の試合では、最初の K 個の候補のそれぞれから、次の試合を M 回、本物のエンジンで試す（先読みの調べ）。
// 確定は候補 1 にし、次の試合の本当の試行（同じ種）と、先読みの試行が同じになるか（記録の sig）を確かめる。
// 使い方: node nat.js <HD> <save> <mode:nat|lose> <seed> <games> <n> <out.json> [laGames=4,8,12,16,20] [K=4] [M=12]
const path = require('path'), fs = require('fs');
const [HD, SAVE, MODE, SEED, GAMES, NT, OUT, LAG, KK, MM] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const fnv = s => { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const hr = () => Number(process.hrtime.bigint()) / 1e6;
(async () => {
  const t0 = hr(); const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE);
  const N = h._N(), my = h._myTeam(N), T = N.L.teams[my], S = N.S, B = h.ev('B'), Pp = h.ev('Pp');
  const bats = T.bat.slice().sort((a, b) => ((S.bs[b] || [])[B.PA] || 0) - ((S.bs[a] || [])[B.PA] || 0));
  const pits = T.pit.slice().sort((a, b) => ((S.ps[b] || [])[Pp.GS] || 0) - ((S.ps[a] || [])[Pp.GS] || 0));
  const cl = T.pit.slice().sort((a, b) => ((S.ps[b] || [])[Pp.SV] || 0) - ((S.ps[a] || [])[Pp.SV] || 0))[0];
  const top = bats[0], sec = bats[1], thr = bats[2], ace = pits[0], sp2 = pits[1];
  const so = (id, type, stat, player) => ({ id, tier: 'SOFT', type, stat, op: 'ge', value: 0, ...(player ? { player } : {}) });
  const conds = [so('tW', 'team', 'W'), so('tL', 'team', 'L'), so('tRS', 'team', 'RS'), so('tRA', 'team', 'RA'), so('tHR', 'team', 'HR'), so('tSOL', 'team', 'shutoutL'), so('tSOW', 'team', 'shutoutW'), so('tH', 'team', 'H'),
    so('b1H', 'batter', 'H', top), so('b1HR', 'batter', 'HR', top), so('b1AB', 'batter', 'AB', top), so('b1K', 'batter', 'K', top), so('b1PA', 'batter', 'PA', top), so('b2H', 'batter', 'H', sec), so('b2HR', 'batter', 'HR', sec), so('b3HR', 'batter', 'HR', thr),
    so('p1G', 'pitcher', 'G', ace), so('p1K', 'pitcher', 'K', ace), so('p1W', 'pitcher', 'W', ace), so('p1ER', 'pitcher', 'ER', ace), so('p1OUT', 'pitcher', 'OUT', ace), so('p2G', 'pitcher', 'G', sp2), so('p2K', 'pitcher', 'K', sp2), so('clSV', 'pitcher', 'SV', cl), so('clG', 'pitcher', 'G', cl),
    { id: 'sHit', tier: 'SOFT', type: 'batter', stat: 'hitlessPA', player: top, op: 'ge', value: 40 }];
  const G = +GAMES, n = +NT, K = +(KK || 4), M = +(MM || 12), laSet = new Set(String(LAG == null ? '4,8,12,16,20' : LAG).split(',').filter(Boolean).map(Number));
  const spec = { period: { games: G }, maxTries: 1e6, seed: +SEED, strategy: 'naive', onBudget: 'pause', signals: false, conditions: conds };
  const { C } = h._cmpSetup(spec); h._camp = C; C.dir = null; const CC = h._cmpCC;
  const recs = [], las = [], eq = { checked: 0, same: 0, diff: [] }; let laTries = 0, laMs = 0, snapMs = 0;
  const info = GR => ({ res: GR.res, rs: GR.rs, ra: GR.ra, opp: GR.opp, home: GR.home ? 1 : 0, sp: GR.sp, date: GR.date });
  let laNext = null; /* 確定した候補の先読みの結果（次の試合の本当の試行と比べる） */
  for (let g = 0; g < G; g++) {
    h._cmpGameBegin(C); const xs = [];
    for (let t = 0; t < n; t++) { const x = await h._cmpTry(C); if (!x || !x.GR) { process.stdout.write(`noGame g${g} t${t}\n`); break; } xs.push(x); recs.push({ g, t: x.t, seed: x.seed, f: x.f, pt: x.pt, sig: x.GR.sig, ...info(x.GR) }); }
    if (!xs.length) break;
    if (laNext) { for (let m = 0; m < Math.min(laNext.length, xs.length); m++) { eq.checked++; if (laNext[m].sig === xs[m].GR.sig) eq.same++; else eq.diff.push({ g, m, la: laNext[m].sig.slice(0, 12), real: xs[m].GR.sig.slice(0, 12) }); } laNext = null; }
    let pick;
    if (laSet.has(g) && g + 1 < G) {
      const Tr = h._trial, cands = xs.slice(0, K), L = { g, cands: [] }; const Zn = Object.assign({}, C, { gi: g + 1 });
      for (let j = 0; j < cands.length; j++) {
        const c = cands[j], ta = hr();
        h._cmpFresh(C); h._cmpBufNew(C.my); Tr.dirty = true; h._trialApplySeed(c.seed); await h._trialExec([{ command: 'advanceExactGames', args: { n: 1 } }]);
        const GRc = h._cmpGR(C, h._cmpBase0); h._cmpBuf = null; const okC = GRc && GRc.sig === c.GR.sig; laTries++;
        const ts = hr(); const snap1 = h._snapAll({ compact: 'ext' }); snapMs += hr() - ts; const outer = Tr.undo; Tr.undo = new Map(); const base1 = h._cmpBase(C); const smp = [];
        for (let m = 1; m <= M; m++) {
          h._restoreAll(snap1); h._trialLogUndo(); h._cmpLoadLike();
          const sd = h._cmpSeed(C, g + 1, m); h._cmpBufNew(C.my); h._trialApplySeed(sd); let GR = null;
          try { await h._trialExec([{ command: 'advanceExactGames', args: { n: 1 } }]); GR = h._cmpGR(Zn, base1); } catch (e) { process.stdout.write('la err ' + e.message + '\n'); }
          h._cmpBuf = null; laTries++; if (!GR) continue; smp.push({ m, seed: sd, sig: GR.sig, f: h._cmpFeats(GR), ...info(GR) });
        }
        for (const [k, v] of Tr.undo) if (!outer.has(k)) outer.set(k, v); Tr.undo = outer; Tr.dirty = true;
        L.cands.push({ t: c.t, seed: c.seed, candOk: okC, f: c.f, ...info(c.GR), samples: smp }); laMs += hr() - ta;
        if (j === 0) laNext = smp;
      }
      las.push(L); pick = 0; h._cmpLastSeed = null; /* 先読みで状態が動いたので、確定は必ず作りなおす */
    } else if (MODE === 'lose') { let bi = 0, bs = -1; xs.forEach((x, i) => { const s = (x.GR.res === 'L' ? 100 : 0) + (x.GR.rs === 0 ? 10 : 0) - x.GR.rs * 0.01; if (s > bs) { bs = s; bi = i; } }); pick = bi; }
    else pick = fnv(`${SEED}:${g}`) % xs.length;
    const x = xs[pick]; await h._cmpCommit(C, { t: x.t, seed: x.seed, f: x.f, GR: x.GR, sig: x.GR.sig, sc: null }, 'probe');
    if (laNext && pick !== 0) laNext = null;
    if (g % 5 === 4) process.stdout.write(`g${g + 1} recs ${recs.length} la ${laTries} rss ${Math.round(process.memoryUsage().rss / 1048576)}MB ${((hr() - t0) / 1000).toFixed(0)}s\n`);
  }
  const out = { save: path.basename(SAVE), mode: MODE, seed: +SEED, games: C.gi, n, K, M, team: my, players: { top, sec, thr, ace, sp2, cl }, condIds: CC.map(c => c.id), recs, las, eq, laTries, laMs: Math.round(laMs), snapMs: Math.round(snapMs), ledger: C.ledger.map(e => ({ g: e.g, date: e.date, res: e.res, rs: e.rs, ra: e.ra, sp: e.sp, opp: e.opp })), sec: +((hr() - t0) / 1000).toFixed(1), maxRssMB: Math.round(process.resourceUsage().maxRSS / 1024) };
  fs.writeFileSync(OUT, JSON.stringify(out)); process.stdout.write(JSON.stringify({ done: true, games: C.gi, recs: recs.length, laTries, eq: { checked: eq.checked, same: eq.same }, sec: out.sec, maxRssMB: out.maxRssMB }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
