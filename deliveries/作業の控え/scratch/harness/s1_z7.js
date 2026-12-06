// S1 Z-7：年度の更新（オフ → 開幕 → 2日）を、常駐のエンジンで zoneHot のキャッシュなし（off）とあり（既定）で進め、最後のセーブが同じか
// node s1_z7.js <headlessDir> <baseSave(season end)> <workDir> <out.json> [days=2]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, base, wdir, outF, daysA] = process.argv.slice(2), HD = path.resolve(hdir), DAYS = +(daysA || 2);
fs.rmSync(wdir, { recursive: true, force: true });
const { AiDirect } = require(HD + '/ai-direct.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const cp = to => { fs.mkdirSync(path.dirname(to), { recursive: true }); for (const f of fs.readdirSync(path.dirname(base))) { const s = path.join(path.dirname(base), f); if (fs.statSync(s).isFile()) fs.copyFileSync(s, path.join(path.dirname(to), f)); } };
const fp = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); const st = j.state; if (st && st.npb) delete st.npb.ilSave; return { state: h(st), plog: h(st && st.npb && st.npb.plog || null), rng: j.meta && j.meta.rng, clock: j.meta && j.meta.clock, y: st && st.npb && st.npb.S && st.npb.S.y }; };
const out = { hdir, base, days: DAYS, runs: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
(async () => {
  for (const which of ['off', 'on']) {
    const F = path.join(wdir, which, 'cur.json'); cp(F);
    const D = new AiDirect({ save: F, mode: 'continuous', resident: true, diag: () => {} });
    // 読むだけの命令でエンジンを常駐させ、つまみを入れてから進める（つまみはセーブに入らない）
    let r = await D.run('report', { save: F, type: 'standings' }); if (!r.ok) throw new Error('report ' + JSON.stringify(r.error));
    const H = D._cache && D._cache.H; if (!H) throw new Error('no resident engine');
    H.ev(`zs1Clear(); ZS1.off = ${which === 'off'}; zs1Reset();`);
    const log = [];
    for (let k = 0; k < 40; k++) { r = await D.run('offseason', { save: F, mode: 'continuous', _: ['advance'], until: 'opening' }); log.push([r.ok, r.stopReason || (r.error && r.error.code)]); if (!r.ok || /opening/.test(String(r.stopReason || ''))) break; }
    if (D._cache && D._cache.H !== H) throw new Error('engine replaced (knob lost)');
    r = await D.run('advance', { save: F, mode: 'continuous', days: DAYS, report: 'none' }); log.push([r.ok, r.stopReason || (r.error && r.error.code)]);
    const sameEngine = !!(D._cache && D._cache.H === H);
    out.runs[which] = { fp: fp(F), zs: H.ev('zs1Stats()'), sameEngine, log, stats: D.stats }; put();
  }
  const a = out.runs.off.fp, b = out.runs.on.fp;
  out.same = a.state === b.state && a.plog === b.plog && a.rng === b.rng && a.clock === b.clock;
  out.pass = out.same && out.runs.off.sameEngine && out.runs.on.sameEngine && out.runs.off.zs.off === true && out.runs.on.zs.off === false;
  put(); console.log((out.pass ? 'PASS' : 'FAIL') + ' Z-7 ' + JSON.stringify({ off: a, on: b, zsOff: out.runs.off.zs, zsOn: out.runs.on.zs })); process.exit(0);
})().catch(e => { console.error(e); out.err = String(e && e.stack || e); put(); process.exit(1); });
