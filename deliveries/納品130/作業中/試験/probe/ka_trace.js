// 記事の言い回しの重複よけ（KA_RECENT）の分かれ目を調べる（調べるためだけ。エンジンは変えない）。
// replay_lockstep と同じ2つの実体（M：選んだ種だけ・X：捨てた試行もふくめて同じ順）で、試合 GN の「選んだ試行」の中の KA_RECENT への追加・候補・除外を記録し、最初に違う所を出す
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2); const GN = +(process.env.GN || 3);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const crypto = require('crypto'); const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } }); const C = h._camp;
  const mk = () => { const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds; R._cmpLoadStateText(R._cmpReadState(C.dir, C.init)); return R; };
  const C2 = { ...C, settings: { backup: C.settings.backup } }; const M = mk(), X = mk(); M._cmpSettingsApply(C2); X._cmpSettingsApply(C2);
  const inst = R => { const KA = R.ev('(function(){ return KA_RECENT; })')(); const f2p = R.ev('(function(){ return hmFnMap().f2p; })')();
    const d = v => typeof v === 'function' ? (f2p.get(v) ? 'fn:' + f2p.get(v) : 'fn?' + sha(String(v))) : v === null ? 'null' : typeof v === 'string' ? 's:' + v.slice(0, 40) : typeof v + ':' + String(v).slice(0, 30);
    const T = { on: false, rest: false, pushes: [], cand: [], atStart: null, d };
    const ip = Array.prototype.push, ii = Array.prototype.includes;
    KA.push = function (...a) { if (T.on && !T.rest) for (const v of a) { T.pushes.push({ v: d(v), cands: T.cand.map(c => c[0] + (c[1] ? '#X' : '')), ka: this.length }); T.cand = []; } return ip.apply(this, a); };
    KA.includes = function (x) { const r = ii.call(this, x); if (T.on && !T.rest) T.cand.push([d(x), r]); return r; };
    const ra = R._restoreAll.bind(R); R._restoreAll = function (...a) { T.rest = true; try { return ra(...a); } finally { T.rest = false; if (T.on) T.atStart = KA.map(d); } };
    R.__T = T; R.__KA = KA; return T; };
  const TM = inst(M), TX = inst(X); const res = { dir: DIR, GN };
  for (const g of C.ledger) { const last = g.g === GN;
    M.trialBegin({}); const bm = M._cmpBase(C2); if (C.fresh === 1 || +g.try > 1 || g.rebuilt) M._cmpFresh(); M._cmpBufNew(C.my); if (last) { TM.on = true; TM.atStart = M.__KA.map(TM.d); } await M.trialRun({ games: 1, seed: g.seed }); TM.on = false; M._cmpBuf = null; await M.trialCommit({});
    X.trialBegin({}); const n = Math.max(1, Math.floor(+g.tried || 1)), keepLast = !g.rebuilt && X._cmpSeed(C, g.g - 1, n) === g.seed;
    for (let t = 1; t <= n; t++) { const sd = X._cmpSeed(C, g.g - 1, t); if (C.fresh === 1) X._cmpFresh(); X._cmpBufNew(C.my); if (last && t === n && keepLast) { TX.on = true; TX.atStart = X.__KA.map(TX.d); } await X.trialRun({ games: 1, seed: sd }); TX.on = false; X._cmpBuf = null; }
    if (!keepLast) { if (C.fresh === 1) X._cmpFresh(); X._cmpBufNew(C.my); if (last) { TX.on = true; TX.atStart = X.__KA.map(TX.d); } await X.trialRun({ games: 1, seed: g.seed }); TX.on = false; X._cmpBuf = null; }
    await X.trialCommit({});
    if (last) break; }
  const a = TM.atStart, b = TX.atStart; res.startSame = JSON.stringify(a) === JSON.stringify(b); res.startLen = [a.length, b.length];
  res.startDiff = []; for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) res.startDiff.push({ i, M: a[i], X: b[i] });
  res.nullsM = a.filter(x => x === 'null').length; res.nullsX = b.filter(x => x === 'null').length; res.unmappedM = a.filter(x => /^fn\?/.test(x)).length; res.unmappedX = b.filter(x => /^fn\?/.test(x)).length;
  res.pushes = [TM.pushes.length, TX.pushes.length]; const k = TM.pushes.findIndex((p, i) => JSON.stringify(p) !== JSON.stringify(TX.pushes[i])); res.firstPush = k; if (k >= 0) { res.atFirst = { M: TM.pushes[k], X: TX.pushes[k] }; }
  res.startDiff = res.startDiff.slice(0, 20);
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write('FINAL ' + JSON.stringify(res).slice(0, 1500) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
