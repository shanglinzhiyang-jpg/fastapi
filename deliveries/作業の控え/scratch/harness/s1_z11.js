// S1 の Z-11 を計画どおり「1シーズンのあと」で（2026-12-06。s1_zh.js の Z-11 は 30 日だけだった）。基準は計画 S1 §3 の Z-11 のまま：
//   1シーズンのあと、キャッシュの全部の値を正本（zs1Calc）で計算しなおして比べる → 全部同じ。
// 手順は s1_zh.js の Z-11 と同じ（種 31・巨人・キャッシュは追い出さない＝mode none・上限なしにして、できた値を全部残す）。シーズンは newSeason → finishSeason。
// node s1_z11.js <headlessDir> <out.json> [modes=legacy,shadow,physics-v1]
const fs = require('fs'), path = require('path');
const [hdir, outF, modesA] = process.argv.slice(2), MODES = (modesA || 'legacy,shadow,physics-v1').split(',');
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const R = []; const rec = (id, d, ok, ev) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v: ev }); console.log(st, id, d, JSON.stringify(ev).slice(0, 600)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const run = (H, c, a) => H.run({ command: c, args: a || {} });
const ms = () => Number(process.hrtime.bigint() / 1000000n);
(async () => {
  for (const mode of MODES) {
    const t0 = ms(), H = new DotHeadless({ seed: 31, quiet: true });
    let r = await run(H, 'newSeason', { team: 'G' }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r.error));
    if (mode !== 'legacy') { r = await run(H, 'setPhysicsMode', { mode }); if (!r.ok) throw new Error('mode ' + JSON.stringify(r.error)); }
    H.ev(`zs1Clear(); ZS1.off = false; ZS1.cap = 1e9; ZS1.mode = 'none'; zs1Reset();`);
    r = await run(H, 'finishSeason'); if (!r.ok) throw new Error('finishSeason ' + JSON.stringify(r.error));
    const N = H._N(), done = N.S.done, total = N.S.N;
    const bad = H.ev(`(function(){ let n = 0, bad = 0; const ex = []; for (const [k, v] of ZS1_MAP) { const a = k.split('|'); const id = a.slice(0, a.length - 3).join('|'); const w = zs1Calc(id, Number(a[a.length - 3]), Number(a[a.length - 2]), a[a.length - 1] === 'L'); n++; if (w.length !== v.length || w.some((x, i) => !Object.is(x, v[i]))) { bad++; if (ex.length < 3) ex.push(k); } } return { n, bad, ex }; })()`);
    let st = null; try { st = H.ev('zs1Stats()'); } catch (e) { }
    rec(`Z-11[${mode}] 1シーズン`, `1シーズン（newSeason → finishSeason、${done}/${total} 試合）のあと、キャッシュの全部の値＝正本の計算（書きかえられていない）`, done > 0 && done === total && bad.n > 0 && bad.bad === 0, { ...bad, done, total, zs: st, sec: Math.round((ms() - t0) / 1000) });
  }
  const f = R.filter(x => x.st === 'FAIL').length; console.log(`SUMMARY pass ${R.length - f} fail ${f}`); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.push({ id: 'ERR', st: 'FAIL', v: String(e && e.stack || e) }); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); process.exit(1); });
