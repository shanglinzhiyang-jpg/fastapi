// 納品131 の比べの道具（納品132：版 4 の台帳の asc と C.asc も残す）。使い方: node run3.js <HD> <save> <spec.json> <dir|-> <out.json> [上書きJSON]
// エンジンの試合を道具の側でも数える：advanceExactGames（試行・先読み・作りなおし・残りの消化がみなここを通る）の呼び出しと、進んだ自チームの試合の数を、
// campaignStart の間だけ数え、報告の E（tries＋rebuilds＋playOut）と比べる（CMC-17）。確かめ（campaignVerify）の作りなおしは別に数える。
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, DIR, OUT, OVR] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const hr = () => Number(process.hrtime.bigint()) / 1e6;
const out = s => process.stdout.write(s + '\n');
(async () => {
  const t0 = hr(); let pkHeap = 0, pkRss = 0; const smp = () => { const m = process.memoryUsage(); pkHeap = Math.max(pkHeap, m.heapUsed); pkRss = Math.max(pkRss, m.rss); }; const iv = setInterval(smp, 500);
  const P = DotHeadless.prototype, orig = P.advanceExactGames; const cnt = { phase: 'none', start: { calls: 0, games: 0 }, verify: { calls: 0, games: 0 }, none: { calls: 0, games: 0 } };
  P.advanceExactGames = function (n) { const N0 = this._N(), g0 = this._myGames(N0); const r = orig.call(this, n); const N1 = this._N(); const k = cnt[cnt.phase]; k.calls++; k.games += Math.max(0, this._myGames(N1) - g0); return r; };
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE);
  const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), OVR ? JSON.parse(OVR) : {});
  const R = { spec, t0: new Date().toISOString() };
  const p = await h.run({ command: 'campaignPlan', args: spec }); R.plan = { ok: p.ok, status: p.feasibility && p.feasibility.status, error: p.error, warnings: p.warnings };
  if (p.ok && p.feasibility.status === 'ok') {
    cnt.phase = 'start'; const ts = hr();
    const r = await h.run({ command: 'campaignStart', args: { ...spec, ...(DIR && DIR !== '-' ? { dir: DIR, overwrite: true } : {}) } }); R.start = r; R.startMs = hr() - ts;
    cnt.phase = 'verify'; const v = r.ok ? await h.run({ command: 'campaignVerify', args: { replay: !!spec.verifyReplay } }) : null; R.verify = v; cnt.phase = 'none';
    const C = h._camp; if (C) { R.used = C.used; R.playedOut = C.playedOut || 0; R.ledger = C.ledger.map(g => ({ g: g.g, date: g.date, how: g.how, tried: g.tried, try: g.try, res: g.res, rs: g.rs, ra: g.ra, seed: g.seed, sig: g.sig, rebuilt: g.rebuilt, phi: g.phi, ei: g.ei, vf: g.vf, la: g.la ? { why: g.la.why, games: g.la.games, changed: g.la.changed, stage: g.la.stage } : undefined, asc: g.asc })); if (C.asc) R.asc = { mg: C.asc.mg, laRun: C.asc.laRun, laChg: C.asc.laChg, laSkip: C.asc.laSkip, laNo: C.asc.laNo, iw: C.asc.iw, sw: C.asc.sw, nHist: C.asc.nHist, hist: C.asc.hist }; R.cur = C.cur ? { gi: C.cur.gi, t: C.cur.t } : null; }
  } else R.start = null;
  smp(); clearInterval(iv); R.ms = hr() - t0; R.peakHeapMB = +(pkHeap / 1048576).toFixed(1); R.maxRssMB = +(process.resourceUsage().maxRSS / 1024).toFixed(1); R.errors = h.errors.slice(-10); R.harness = cnt;
  const st = R.start || {}, fin = st.final || null, U = R.used || {}; const E = (U.tries || 0) + (U.rebuilds || 0) + (R.playedOut || 0) + (U.extraGames || 0); /* extraGames：1 歩で 2 試合以上進んだときの、ほかで数えていない試合（納品131 の直し。ほかの組では 0） */
  R.E = E; R.harnessEq = cnt.start.games === E;
  fs.writeFileSync(OUT, JSON.stringify(R));
  const vc = (R.verify && R.verify.checks) || [];
  const TR = (R.ledger || []).map(g => g.tried); out(JSON.stringify({ mx: TR.length ? Math.max(...TR) : 0, ascLa: R.asc ? [R.asc.laRun, R.asc.laChg] : undefined, iwWorse: R.asc ? R.asc.iw.worse : undefined, tpl: spec.template, save: spec.save, seed: spec.seed, sv: spec.searchVersion || 2, so: spec.searchOptions, plan: R.plan.status, status: st.status, result: fin && fin.result, byTier: fin && fin.byTier.map(x => x.tier[0] + x.met + '/' + x.total).join(' '), E, tries: U.tries, la: U.la || 0, rebuilds: U.rebuilds, playedOut: R.playedOut, hE: cnt.start.games, hCalls: cnt.start.calls, eq: R.harnessEq, verify: vc.length ? vc.every(x => x.ok) : null, planMs: Math.round(U.planMs || 0), sec: +(R.ms / 1000).toFixed(1), maxRssMB: R.maxRssMB, err: (st.error && st.error.code) || (R.plan.error && R.plan.error.code) || null }));
  process.exit(0);
})().catch(e => { out('ERR ' + (e && e.stack || e)); process.exit(1); });
