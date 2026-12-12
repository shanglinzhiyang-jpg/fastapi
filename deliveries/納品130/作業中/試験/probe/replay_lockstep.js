// CLR=1 なら試行の前にエンジンの名前の一覧のキャッシュ（RQ.names）を空にする。STOP=0 なら最後まで。新しいエンジンの実体を2つ（選んだ種だけ M・捨てた試行もふくめて同じ順 X）用意し、1試合ずつ並べて作りなおして、最初に状態が分かれる試合と違う所を調べる（調べるためだけ）
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
const diffPaths = (a, b) => { const out = new Map(); const add = p => out.set(p, (out.get(p) || 0) + 1);
  const walk = (x, y, p, d) => { if (x === y || out.size >= 40 && !out.has(p)) return; const ox = x && typeof x === 'object', oy = y && typeof y === 'object';
    if (ox && oy && d < 14 && Array.isArray(x) === Array.isArray(y)) { const A = Array.isArray(x); for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p + (A ? '[]' : '.' + k), d + 1); return; }
    if (JSON.stringify(x) !== JSON.stringify(y)) add(p || '.'); };
  walk(a, b, '', 0); return [...out].map(([path, n]) => ({ path, n })); };
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } }); const C = h._camp; const res = { dir: DIR, rows: [] };
  const mk = () => { const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds; R._cmpLoadStateText(R._cmpReadState(C.dir, C.init)); return R; };
  const C2 = { ...C, settings: { backup: C.settings.backup } }; const M = mk(), X = mk(); if (process.env.CLR === '1') for (const R of [M, X]) { const tr = R.trialRun.bind(R); R.trialRun = o => { R.ev('(function(){ RQ.names = null; })')(); return tr(o); }; } M._cmpSettingsApply(C2); X._cmpSettingsApply(C2);
  const KA = R => sha(JSON.stringify(R.ev('(function(){ return KA_RECENT.map(x => typeof x === "function" ? "fn:" + (hmFnMap().f2p.get(x) || "?") : x); })')()));
  for (const g of C.ledger) { // M：選んだ種だけ
    M.trialBegin({}); const bm = M._cmpBase(C2); if (C.fresh === 1 || +g.try > 1 || g.rebuilt) M._cmpFresh(); M._cmpBufNew(C.my); await M.trialRun({ games: 1, seed: g.seed }); const gm = M._cmpGR(C2, bm); M._cmpBuf = null; await M.trialCommit({});
    // X：捨てた試行もふくめて同じ順
    X.trialBegin({}); const bx = X._cmpBase(C2); const n = Math.max(1, Math.floor(+g.tried || 1)), keepLast = !g.rebuilt && X._cmpSeed(C, g.g - 1, n) === g.seed; let gx = null;
    for (let t = 1; t <= n; t++) { const sd = X._cmpSeed(C, g.g - 1, t); if (C.fresh === 1) X._cmpFresh(); X._cmpBufNew(C.my); await X.trialRun({ games: 1, seed: sd }); if (t === n && keepLast) gx = X._cmpGR(C2, bx); X._cmpBuf = null; }
    if (!keepLast) { if (C.fresh === 1) X._cmpFresh(); X._cmpBufNew(C.my); await X.trialRun({ games: 1, seed: g.seed }); gx = X._cmpGR(C2, bx); X._cmpBuf = null; }
    await X.trialCommit({});
    const tm = M._cmpStateText(), tx = X._cmpStateText(); const row = { g: g.g, try: g.try, tried: g.tried, rebuilt: !!g.rebuilt, keepLast, sigM: gm && gm.sig === g.sig, sigX: gx && gx.sig === g.sig, same: sha(tm) === sha(tx), kaSame: KA(M) === KA(X) };
    if (!row.same && !res.first) { res.first = g.g; row.diff = diffPaths(JSON.parse(tm), JSON.parse(tx)); }
    res.rows.push(row); process.stdout.write(JSON.stringify(row).slice(0, 600) + '\n'); fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); if (process.env.STOP !== '0' && res.first && g.g >= res.first + 1) break; }
  res.finalSame = res.rows.length === C.ledger.length && res.rows[res.rows.length - 1].same;
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write('FINAL ' + JSON.stringify({ first: res.first || null, finalSame: res.finalSame }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
