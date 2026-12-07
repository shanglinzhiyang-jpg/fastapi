// 修正版 S3 の補いの試験 X-6（計画 7.7.1、コードの前に書いた基準のとおり）：E-2 のブラウザのメモリ。2026-12-06。
// 版2（2026-12-07 02:30 道具の直し。基準は変えない）：版の名前を読むページに __TM_TEST を立てていなかったので、__tmEval が無く始まる前に止まった（EXIT 1、02:09）。立ててから開く。
// node s3_x6.js <html> <physics-v1 の状態.json> <out.json> [days=30] [modes=legacy,shadow,physics-v1] [reps=3]
// ・S3 あり（on）／window.__DAYTX_OFF=1（off）を、毎回新しいブラウザで交互に（on off off on on off）reps 回ずつ。
// ・30日のあいだ：毎日の処理（window.__solo.HOOKS の1つずつ）のあとと、1日の終わりに JS のヒープ（performance.memory.usedJSHeapSize、gc しない）を記録し、最大を取る。
// ・30日のあと：s3_b30 版3と同じ（2秒待ち、1035 の記録の保存の終わりを最大8秒待って gc した値 heap2）。
// ・合格：(1) 最大の中央値（on）≦ 最大の中央値（off）＋状態の JSON の長さ（文字数をバイトとみなす）×3。(2) heap2 の中央値（on）≦ 中央値（off）×1.10。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [html, physF, outF, daysA, modesA, repsA] = process.argv.slice(2);
const DAYS = +(daysA || 30), MODES = (modesA || 'legacy,shadow,physics-v1').split(','), REPS = +(repsA || 3);
const R = { html: path.basename(html), days: DAYS, reps: REPS, runs: {}, checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, d, JSON.stringify(v).slice(0, 700)); put(); };
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const MB = x => x == null ? null : +(x / 1048576).toFixed(1);
async function run(off, stJ) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144 --expose-gc', '--enable-precise-memory-info'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  await p.addInitScript((off) => {
    let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__reseed('boot61'); Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; if (off) window.__DAYTX_OFF = 1;
  }, !!off);
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const r = await p.evaluate(async ({ j, D }) => {
    const G = window.__game; try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } window.__reseed('load'); G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0;
    const mem = () => performance.memory ? performance.memory.usedJSHeapSize : null; let peak = 0, nS = 0; const S = () => { const v = mem(); nS++; if (v > peak) peak = v; };
    const H = window.__solo.HOOKS; H.forEach((f, i) => { H[i] = function () { try { return f.apply(this, arguments); } finally { S(); } }; });
    if (window.gc) window.gc(); const heap0 = mem(); const stLen = JSON.stringify(G.state).length;
    window.__reseed('x6'); const ends = [];
    for (let d = 0; d < D; d++) { G.soloNextDay(); S(); ends.push(mem()); G.morningNotes = []; }
    const tw = performance.now(); await new Promise(r => setTimeout(r, 2000)); const busy = () => { const A = G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); return A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && now - (+e.at || 0) < 18000).length : 0; };
    while (busy() && performance.now() - tw < 8000) await new Promise(r => setTimeout(r, 50)); const left = busy();
    if (window.gc) window.gc(); const heap2 = mem();
    let dtx = null; try { const i = window.__daytx.info(); dtx = { n: i.n, stop: i.stop, off: i.off }; } catch (e) { }
    return { heap0, peak, nS, heap2, left, stLen, day: G.state.day, done: N.S.done, dtx, endMax: Math.max(...ends) };
  }, { j: stJ, D: DAYS });
  r.errs = errs.slice(0, 3); await b.close(); return r;
}
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8');
  const vb = await chromium.launch(); const vp = await (await vb.newContext()).newPage(); await vp.addInitScript(() => { window.__TM_TEST = 1; }); await vp.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await vp.waitForTimeout(800);
  const ver = await vp.evaluate(() => window.__tmEval('BP2_VER').model); await vb.close(); R.ver = ver;
  const ST = { 'physics-v1': variant(physJ, N => { delete N.bpExtras; }), shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = ver; delete N.bpExtras; }), legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) };
  const ORDER = [false, true, true, false]; // on off off on を繰り返す
  for (const M of MODES) {
    const on = [], off = []; let i = 0;
    while (on.length < REPS || off.length < REPS) { const o = ORDER[i % 4]; i++; if ((o ? off : on).length >= REPS) continue; const x = await run(o, ST[M]); (o ? off : on).push(x); console.log(M, o ? 'off' : 'on', JSON.stringify({ peak: MB(x.peak), heap2: MB(x.heap2), nS: x.nS, done: x.done, dtx: x.dtx, left: x.left })); R.runs[M] = { on, off }; put(); }
    const pOn = med(on.map(x => x.peak)), pOff = med(off.map(x => x.peak)), st = med(on.map(x => x.stLen)), hOn = med(on.map(x => x.heap2)), hOff = med(off.map(x => x.heap2));
    const okRun = [...on, ...off].every(x => x.peak > 0 && x.heap2 > 0 && !x.errs.length) && on.every(x => x.dtx && x.dtx.n === 0) && off.every(x => x.dtx && x.dtx.off === true);
    C(`X-6[${M}] 最大`, `${DAYS} 日のあいだの JS のヒープの最大（毎日の処理のあとと1日の終わり、gc しない）の中央値が、包みなし＋状態の JSON の長さ×3 以下（${REPS} 回ずつ交互）`, okRun && pOn <= pOff + 3 * st,
      { peakOnMB: MB(pOn), peakOffMB: MB(pOff), limitMB: MB(pOff + 3 * st), stateJsonMB: MB(st), peaksOn: on.map(x => MB(x.peak)), peaksOff: off.map(x => MB(x.peak)), samples: on[0] && on[0].nS });
    C(`X-6[${M}] 30日のあと`, `${DAYS} 日のあとのヒープ（M4 の測り方）の中央値が、包みなしの中央値の +10% 以内（${REPS} 回ずつ交互）`, okRun && hOn <= hOff * 1.10,
      { heapOnMB: MB(hOn), heapOffMB: MB(hOff), ratio: +(hOn / hOff).toFixed(3), on: on.map(x => MB(x.heap2)), off: off.map(x => MB(x.heap2)), left: [...on, ...off].map(x => x.left) });
  }
  const f = R.checks.filter(c => c.st === 'FAIL').length; console.log(`SUMMARY pass ${R.checks.length - f} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
