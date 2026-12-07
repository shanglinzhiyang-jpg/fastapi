// 診断（判定なし）：A-3h の「物理の記録」（getPhysicsSummary）のどこが違うか。2026-12-06 23:1x、復旧後のやりなおしで A-3h が 5/6 不合格になったため。
// 版2（2026-12-07 01:40）：環境変数 A3H_ALL=1 で、不合格の残り2つ（physics-v9→shadow・版 bp-9.9→physics-v1）も見る。前の4つは同じ手順のまま。
// node s3_a3hdiag.js <headlessDir> <workDir from s3_hl_a3 (bad_v9.json etc.)> <out.json> [seed=41]
const fs = require('fs'), path = require('path');
const [hd, wdir, outF, sA] = process.argv.slice(2), SEED = +(sA || 41); const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: SEED, quiet: true }); const run = (H, c, a) => H.run({ command: c, args: a || {} });
const body = r => { if (!r || typeof r !== 'object') return r; const { ms, requestId, ...x } = r; return x; };
const diff = (a, b, p = '', out = []) => { if (JSON.stringify(a) === JSON.stringify(b)) return out; if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); } else out.push({ path: p, bad: JSON.stringify(a === undefined ? null : a).slice(0, 400), good: JSON.stringify(b === undefined ? null : b).slice(0, 400) }); return out; };
(async () => { const R = [];
  for (const [label, badF, good, M] of [['physics-v9', 'bad_v9.json', 'base_legacy.json', 'legacy'], ['physics-v9', 'bad_v9.json', 'base_legacy.json', 'physics-v1'], ['版 bp-9.9', 'bad_ver.json', 'base_p1.json', 'legacy'], ['版 bp-9.9', 'bad_ver.json', 'base_p1.json', 'shadow']].concat(process.env.A3H_ALL ? [['physics-v9', 'bad_v9.json', 'base_legacy.json', 'shadow'], ['版 bp-9.9', 'bad_ver.json', 'base_p1.json', 'physics-v1']] : [])) {
    const X = mk(); await run(X, 'loadSave', { path: path.join(wdir, badF) }); const a1 = await run(X, 'advanceGames', { n: 1 }); await run(X, 'setPhysicsMode', { mode: M }); await run(X, 'advanceGames', { n: 1 }); const px = body(await run(X, 'getPhysicsSummary'));
    const Y = mk(); await run(Y, 'loadSave', { path: path.join(wdir, good) }); await run(Y, 'setPhysicsMode', { mode: M }); await run(Y, 'advanceGames', { n: 1 }); const py = body(await run(Y, 'getPhysicsSummary'));
    const d = diff(px, py); R.push({ case: label + '→' + M, stopCode: a1.error && a1.error.code, nDiff: d.length, diff: d.slice(0, 30) }); console.log(label + '→' + M, 'diffs', d.length); d.slice(0, 12).forEach(x => console.log('  ', x.path, 'bad=', x.bad.slice(0, 160), 'good=', x.good.slice(0, 160))); }
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); process.exit(0); })().catch(e => { console.error('ERR', e.stack); process.exit(1); });
