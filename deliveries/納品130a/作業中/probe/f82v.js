// 納品130a の調べ：v6.4（headless174f）の探索と同じ順（捨てた試行もふくむ exact）で 1〜(G-1) 試合を作りなおし、
// G 試合目の試行 1〜tried を、試合の前に持ちこむエンジンのキャッシュを 1 つずつ始めの値にもどして流す（試験の道具）
// 使い方: node f82v.js <HD174f> <save> <dir> <G> <out.json> <T81 出力.json.gz>
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, GS, OUT, TOUT] = process.argv.slice(2); const G = +GS;
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const RS = { CR_BUF: 'CR_BUF = []', K68_BUF: 'K68_BUF = []', PH_G: 'if (G) PH_G = G', FR_MAX: "if (N && N.S && typeof tmOn0 === 'function' && tmOn0() && typeof tmFrApplyYear === 'function') tmFrApplyYear(N.S)",
  LG_CACHE: "LG_CACHE = { key: '', v: null }", MT_LG: "MT_LG = { key: '', v: null }", OFF_AX: 'OFF_AX = { key: null, v: null }', OFF_PR: 'OFF_PR = { key: null, m: {} }', OFF_SC: 'OFF_SC = { key: null, m: {} }', OFF_DREF: 'OFF_DREF = { key: null, v: null }',
  YS7_C: 'YS7_C = { key: null, s: 1, info: null }', KM_USE_C: 'KM_USE_C = null', RP_CACHE: "RP_CACHE.key = ''; RP_CACHE.m = new Map()" };
const CN = ['CR_BUF', 'K68_BUF', 'PH_G', 'FR_MAX', 'LG_CACHE', 'MT_LG', 'OFF_AX', 'OFF_PR', 'OFF_SC', 'OFF_DREF', 'YS7_C', 'KM_USE_C', 'RP_CACHE'];
(async () => {
  const t0 = Date.now(); const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const rr = await h.run({ command: 'campaignResume', args: { dir: DIR, run: false } }); if (!rr.ok) throw new Error(JSON.stringify(rr.error)); const C = h._camp;
  const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds;
  const C2 = { ...C, settings: { backup: C.settings.backup } }; R._cmpLoadStateText(R._cmpReadState(C.dir, C.init)); R._cmpSettingsApply(C2);
  let tries = 0;
  for (const g of C.ledger.slice(0, G - 1)) { R.trialBegin({}); const base = R._cmpBase(C2); let GR = null; const n = Math.max(1, g.tried), keepLast = !g.rebuilt && R._cmpSeed(C, g.g - 1, n) === g.seed;
    for (let t = 1; t <= n; t++) { const sd = R._cmpSeed(C, g.g - 1, t); if (C.fresh === 1) R._cmpFresh(); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: sd }); tries++; if (t === n && keepLast) GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; }
    if (!keepLast) { if (C.fresh === 1) R._cmpFresh(); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: g.seed }); tries++; GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; }
    if (!GR || GR.sig !== g.sig) throw new Error('exact replay mismatch g' + g.g); await R.trialCommit({}); if (g.g % 10 === 0) process.stdout.write('g' + g.g + ' tries ' + tries + ' ' + ((Date.now() - t0) / 1000).toFixed(0) + 's\n'); }
  const T81 = R._cmpStateText(); if (TOUT) fs.writeFileSync(TOUT, zlib.gzipSync(T81));
  const get = R.ev(`(function(){ const o = {}; ${CN.map(k => k === 'FR_MAX' ? `try { o.FR_MAX = FR_MAX; } catch (e) { }` : k === 'RP_CACHE' ? `try { o.RP_CACHE = { key: RP_CACHE.key, m: RP_CACHE.m }; } catch (e) { }` : `try { o.${k} = ${k}; } catch (e) { }`).join(' ')} return o; })`);
  const set = R.ev(`(function(o){ ${CN.map(k => k === 'RP_CACHE' ? `try { if (o.RP_CACHE) { RP_CACHE.key = o.RP_CACHE.key; RP_CACHE.m = o.RP_CACHE.m; } } catch (e) { }` : `try { if ('${k}' in o) ${k} = o.${k}; } catch (e) { }`).join(' ')} })`);
  const dc = (x, m = new Map()) => { if (x === null || typeof x !== 'object') return x; if (m.has(x)) return m.get(x); const t = Object.prototype.toString.call(x); let y;
    if (t === '[object Map]') { y = new Map(); m.set(x, y); for (const [k, v] of x) y.set(dc(k, m), dc(v, m)); return y; }
    if (t === '[object Set]') { y = new Set(); m.set(x, y); for (const v of x) y.add(dc(v, m)); return y; }
    if (t === '[object Date]') return new Date(x.getTime()); if (Array.isArray(x)) { y = []; m.set(x, y); for (let i = 0; i < x.length; i++) y[i] = dc(x[i], m); return y; }
    y = Object.create(Object.getPrototypeOf(x)); m.set(x, y); for (const k of Object.keys(x)) y[k] = dc(x[k], m); return y; }; // 関数はそのまま（参照）
  const snap = dc(get()); const restore = () => set(dc(snap));
  const gl = C.ledger[G - 1]; const res = { dir: DIR, G, ledger: { try: gl.try, tried: gl.tried, seed: gl.seed, sig: gl.sig.slice(0, 12) }, replayTries: tries, cachesCaptured: Object.keys(snap), variants: {} };
  const N = () => { try { return R._N(); } catch (e) { return null; } };
  const variants = ['asis', 'all', ...CN.map(k => '+' + k), 'asis2'];
  for (const v of variants) {
    restore(); const keys = v === 'all' ? CN : v.startsWith('+') ? [v.slice(1)] : [];
    const f = keys.length ? R.ev(`(function(G, N){ ${keys.map(k => 'try { ' + RS[k] + ' } catch (e) { }').join(' ')} })`) : null;
    R.trialBegin({}); const base = R._cmpBase(C2); const rows = [];
    for (let t = 1; t <= gl.tried; t++) { const sd = R._cmpSeed(C, G - 1, t); if (C.fresh === 1) R._cmpFresh(); if (f) f(R.G, N()); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: sd }); const GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; rows.push([t, sd, GR ? GR.sig.slice(0, 12) : null, GR ? [GR.rs, GR.ra] : null]); }
    try { R.trialEnd(); } catch (e) { }
    res.variants[v] = rows; process.stdout.write(v + ' ' + JSON.stringify(rows[rows.length - 1]) + '\n');
  }
  res.sec = (Date.now() - t0) / 1000; fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
