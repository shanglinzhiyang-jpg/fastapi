// 診断：時計の進み方だけを変えた2回（同じセーブ・同じ乱数）で、1日進めたあとの状態のどこが変わるか（＝壁の時計からできる値）
// node clock_diag.js <hd> <base.json> <out.json> [days=1]
const fs = require('fs'), path = require('path');
const [hd, base, outF, dA] = process.argv.slice(2); const DAYS = +(dA || 1);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const paths = (a, b, p, out) => { if (out.length > 200) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) paths(a[k], b[k], p + '.' + k, out); return; } out.push({ p, a: JSON.stringify(a === undefined ? null : a).slice(0, 80), b: JSON.stringify(b === undefined ? null : b).slice(0, 80) }); };
(async () => {
  const runs = [];
  for (const mult of [1, 37]) {
    const H = new DotHeadless({ seed: 41, quiet: true }); await H.run({ command: 'loadSave', args: { path: base } }); H._act();
    const w = H.w;
    if (mult > 1) { const pn = w.__glob.perfNow; w.__glob.perfNow = () => { let v; for (let i = 0; i < mult; i++) v = pn(); return v; }; if (w.__detSet) w.__detSet(w.__detGet() + 987654); }
    const r = await H.run({ command: 'advanceGames', args: { n: DAYS } });
    const j = JSON.parse(H.saveText()); if (j.state.npb) delete j.state.npb.ilSave;
    runs.push({ ok: r.ok, st: j.state, rng: j.meta.rng });
  }
  const out = []; paths(runs[0].st, runs[1].st, 'state', out);
  const R = { ok: runs.map(r => r.ok), rngSame: runs[0].rng === runs[1].rng, n: out.length, diffs: out };
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log(JSON.stringify({ ok: R.ok, rngSame: R.rngSame, n: R.n })); for (const d of out.slice(0, 60)) console.log(d.p, d.a, '|', d.b);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
