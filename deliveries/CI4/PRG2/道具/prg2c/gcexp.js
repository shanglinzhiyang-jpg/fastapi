// PRG-2.2 の C4 の調べ（試し。判定に使わない）：毎試合 getPitchReasons を呼ぶときに GC が増えるかを、GC の回数・時間（perf_hooks）で数える。
// node gcexp.js <headlessDir> <nocall|call|callclone> <out.json> [--games 60]
//   callclone：hlPrg2 の JSON の写し（JSON.parse(JSON.stringify(..))）を、文字列を作らない写し（JSON と同じ規則）に置きかえて呼ぶ（エンジンの中の名前を ev で入れかえる。試しだけ）
const fs = require('fs'), path = require('path'), { PerformanceObserver } = require('perf_hooks');
const a = process.argv.slice(2), hd = a[0], mode = a[1], outF = a[2], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const maxG = Number(opt('games', 60));
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const hr = () => Number(process.hrtime.bigint()) / 1e6;
const gc = { major: 0, minor: 0, inc: 0, weak: 0, majorMs: 0, minorMs: 0, otherMs: 0 };
const obs = new PerformanceObserver(list => { for (const e of list.getEntries()) { const k = e.detail ? e.detail.kind : e.kind; const d = e.duration;
  if (k === 2 || k === 'major') { gc.major++; gc.majorMs += d; } else if (k === 1 || k === 'minor') { gc.minor++; gc.minorMs += d; } else { gc.otherMs += d; if (k === 4) gc.inc++; else gc.weak++; } } });
obs.observe({ entryTypes: ['gc'] });
(async () => {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed: 601, quiet: true });
  await run(H, 'newSeason', { team: 'G' }); await run(H, 'setCi4Mode', { mode: 'strict' });
  if (mode === 'callclone') H.ev(`hlPrg2 = function (N, what, a) {
    const cl = v => { if (v === null) return null; const t = typeof v; if (t === 'string' || t === 'boolean') return v; if (t === 'number') return Number.isFinite(v) ? v : null;
      if (t !== 'object') return undefined; if (typeof v.toJSON === 'function') return cl(v.toJSON());
      if (Array.isArray(v)) return v.map(x => { const y = cl(x); return y === undefined ? null : y; });
      const o = {}; for (const k of Object.keys(v)) { const y = cl(v[k]); if (y !== undefined) o[k] = y; } return o; };
    try { if (what === 'reasons') return cl(prg2Reasons(N, a || {})); if (what === 'dict') return cl(prg2Dict(N)); return { error: '知らない種類：' + what }; } catch (e) { return { error: String(e && e.message || e) }; } }; 0`);
  const seen = new Set(), fresh = () => { const rec = (H._N().S.ai1035 && H._N().S.ai1035.recent) || []; const o = rec.filter(g => g && !seen.has(g.key)); for (const g of o) seen.add(g.key); return o; };
  let games = 0, calls = 0, callMs = 0, sig = 0; const g0 = { ...gc }, c0 = process.cpuUsage(), t0 = hr();
  for (let i = 0; i < 400 && games < maxG; i++) { const r = await run(H, 'advanceExactGames', { n: 1 }); if (!r.gamesAdvanced) break; games += r.gamesAdvanced;
    if (mode !== 'nocall') for (const g of fresh()) { const k0 = hr(); const o = await run(H, 'getPitchReasons', { game: g.key }); callMs += hr() - k0; calls++; sig += JSON.stringify(o.result || o).length; } }
  const t1 = hr(), c1 = process.cpuUsage(c0);
  await new Promise(r => setTimeout(r, 50));
  const out = { hd: path.basename(path.resolve(hd)), mode, games, calls, ms: Math.round(t1 - t0), cpuMs: Math.round((c1.user + c1.system) / 1000), callMs: Math.round(callMs), sigLen: sig,
    gc: { major: gc.major, minor: gc.minor, inc: gc.inc, weak: gc.weak, majorMs: Math.round(gc.majorMs), minorMs: Math.round(gc.minorMs), otherMs: Math.round(gc.otherMs) }, heapMB: Math.round(process.memoryUsage().heapUsed / 1048576) };
  fs.writeFileSync(outF, JSON.stringify(out)); console.log('GCEXP', JSON.stringify(out)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
