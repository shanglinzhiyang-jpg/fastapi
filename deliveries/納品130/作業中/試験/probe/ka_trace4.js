// ka_trace2：演出の乱数（N.fxr）を引いた場所（呼び出しの列）を記録して、M と X で最初に違う所を出す。記事の言い回しの重複よけ（KA_RECENT）の分かれ目を調べる（調べるためだけ。エンジンは変えない）。
Error.stackTraceLimit = 40;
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
    T.draws = []; const fxTrace = () => { const N = R._N(); if (!N || N.__fxT) return; let v = N.fxr; Object.defineProperty(N, 'fxr', { configurable: true, enumerable: true, get() { return v; }, set(x) { v = x; if (T.on && !T.rest) { const st = String(new Error().stack).split('\n').slice(2, 12).map(s => (s.match(/at (\S+)/) || [])[1] || '?').filter(s => !/^(Object\.|new|Array\.)/.test(s) || true).join('<'); T.draws.push({ st, ka: T.pushes.length, v: x }); } } }); Object.defineProperty(N, '__fxT', { value: 1, enumerable: false }); };
    const ra = R._restoreAll.bind(R); R._restoreAll = function (...a) { T.rest = true; try { return ra(...a); } finally { T.rest = false; if (T.on) { T.atStart = KA.map(d); fxTrace(); } } }; R.__fxTrace = fxTrace;
    T.crs = []; R.ev('(function(cb){ const o = critRound; critRound = function(){ try { cb(CR_BUF.map(x => ({ k: x.k, r: x.r, sc: Math.round(x.sc * 1000) / 1000 })), arguments[1] && arguments[1].done); } catch (e) { } return o.apply(this, arguments); }; })')((L, done) => { if (T.on) T.crs.push({ done, L }); });
    T.posts = []; R.ev(`(function(cb){ const o = crPost; crPost = function(N, S, a){ let info = null; try { const C = crSt(N), g = CUR_G; info = { kind: a && a.kind, game: CR_GAME.has(a && a.kind), crGame: [...CR_GAME].sort().join(','), CR_DAY, gday: g && g.state ? g.state.day : null, gIsCur: !!(g && g.state && g.state.npb === N), today: JSON.stringify(C.today), force: C.force || 0, pri: a && a.pri, mine: a && a.mine }; } catch (e) { info = { err: String(e) }; } const r = o.apply(this, arguments); try { info.ret = !!r; cb(info); } catch (e) { } return r; }; })`)(x => { if (T.on) T.posts.push(x); });
    R.__T = T; R.__KA = KA; return T; };
  const TM = inst(M), TX = inst(X); const res = { dir: DIR, GN };
  for (const g of C.ledger) { const last = g.g === GN;
    M.trialBegin({}); const bm = M._cmpBase(C2); if (C.fresh === 1 || +g.try > 1 || g.rebuilt) M._cmpFresh(); M._cmpBufNew(C.my); if (last) { TM.on = true; TM.atStart = M.__KA.map(TM.d); M.__fxTrace(); } await M.trialRun({ games: 1, seed: g.seed }); TM.on = false; M._cmpBuf = null; await M.trialCommit({});
    X.trialBegin({}); const n = Math.max(1, Math.floor(+g.tried || 1)), keepLast = !g.rebuilt && X._cmpSeed(C, g.g - 1, n) === g.seed;
    for (let t = 1; t <= n; t++) { const sd = X._cmpSeed(C, g.g - 1, t); if (C.fresh === 1) X._cmpFresh(); X._cmpBufNew(C.my); if (last && t === n && keepLast) { TX.on = true; TX.atStart = X.__KA.map(TX.d); X.__fxTrace(); } await X.trialRun({ games: 1, seed: sd }); TX.on = false; X._cmpBuf = null; }
    if (!keepLast) { if (C.fresh === 1) X._cmpFresh(); X._cmpBufNew(C.my); if (last) { TX.on = true; TX.atStart = X.__KA.map(TX.d); X.__fxTrace(); } await X.trialRun({ games: 1, seed: g.seed }); TX.on = false; X._cmpBuf = null; }
    await X.trialCommit({});
    if (last) break; }
  const a = TM.atStart, b = TX.atStart; res.startSame = JSON.stringify(a) === JSON.stringify(b); res.startLen = [a.length, b.length];
  res.startDiff = []; for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) res.startDiff.push({ i, M: a[i], X: b[i] });
  res.nullsM = a.filter(x => x === 'null').length; res.nullsX = b.filter(x => x === 'null').length; res.unmappedM = a.filter(x => /^fn\?/.test(x)).length; res.unmappedX = b.filter(x => /^fn\?/.test(x)).length;
  res.pushes = [TM.pushes.length, TX.pushes.length]; const k = TM.pushes.findIndex((p, i) => JSON.stringify(p) !== JSON.stringify(TX.pushes[i])); res.firstPush = k; if (k >= 0) { res.atFirst = { M: TM.pushes[k], X: TX.pushes[k] }; }
  res.startDiff = res.startDiff.slice(0, 20);
  res.crs = { M: TM.crs, X: TX.crs }; { const a = TM.posts, b = TX.posts; const k = a.findIndex((p, i) => JSON.stringify(p) !== JSON.stringify(b[i])); res.postFirst = k; res.postCtx = k >= 0 ? { M: a.slice(Math.max(0, k - 2), k + 3), X: b.slice(Math.max(0, k - 2), k + 3) } : null; res.postN = [a.length, b.length]; }
  res.draws = [TM.draws.length, TX.draws.length]; const j = TM.draws.findIndex((p, i) => !TX.draws[i] || p.st !== TX.draws[i].st || p.v !== TX.draws[i].v); res.firstDraw = j;
  if (j >= 0) { const sl = (A) => A.slice(Math.max(0, j - 3), j + 4).map((p, i) => ({ i: Math.max(0, j - 3) + i, ka: p.ka, v: p.v, st: p.st })); res.drawCtx = { M: sl(TM.draws), X: sl(TX.draws) }; }
  const cnt = A => { const m = {}; for (const p of A) { const k = p.st.split('<').slice(0, 3).join('<'); m[k] = (m[k] || 0) + 1; } return m; }; const cM = cnt(TM.draws), cX = cnt(TX.draws); res.siteDiff = [...new Set([...Object.keys(cM), ...Object.keys(cX)])].filter(k => cM[k] !== cX[k]).map(k => ({ k, M: cM[k] || 0, X: cX[k] || 0 }));
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write('FINAL ' + JSON.stringify(res).slice(0, 1500) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
