// 修正版 S3 の X-6 の診断（合否なし。2026-12-07 03:35、X-6 の結果を見たあとに書いた。X-6 の基準と判定は変えない）。
// X-6（s3_x6.js）は 30日のあいだのヒープの最大（gc しない）を、毎回新しいブラウザで S3 あり／なしを比べた。legacy・shadow で不合格。
// ただし「なし」の回どうしでも最大が 170〜230 MB ちがい、gc の時期の差が大きい。そこで次の2つを、同じページの中で測る：
//  (1) 1日の写し（bp4TxSnap：状態の JSON の文字列ほか）が gc のあとも残す大きさ。gc → h0、写しを作る → すぐ h1（gc しない：ごみを含む）→ gc → h2（残る分）→ 写しを捨てて gc → h3。
//  (2) 同じページで S3 あり／なし（window.__DAYTX_OFF を日ごとに切りかえ）を1日ずつ交互に：毎日 gc してから始め、その日の最大（毎日の処理のあと・1日の終わり、gc しない）− 始める前。
// node s3_x6diag.js <html> <physics-v1 の状態.json> <out.json> [days=12] [modes=legacy,shadow,physics-v1]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [html, physF, outF, daysA, modesA] = process.argv.slice(2);
const DAYS = +(daysA || 12), MODES = (modesA || 'legacy,shadow,physics-v1').split(',');
const R = { html: path.basename(html), days: DAYS, runs: {}, checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, v) => { R.checks.push({ id, d, st: 'INFO', v }); console.log('INFO', id, JSON.stringify(v).slice(0, 700)); put(); };
const med = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const MB = x => x == null ? null : +(x / 1048576).toFixed(1);
async function run(stJ) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144 --expose-gc', '--enable-precise-memory-info'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => {
    let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__reseed('boot61'); Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const r = await p.evaluate(async ({ j, D }) => {
    const G = window.__game; try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } window.__reseed('load'); G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0;
    const mem = () => performance.memory.usedJSHeapSize, gc = () => { window.gc(); window.gc(); };
    const snapF = window.__tmEval('bp4TxSnap');
    // (1) 写しの大きさ（3回）
    const snaps = [];
    for (let i = 0; i < 3; i++) {
      gc(); const h0 = mem(); let s = snapF(G); const h1 = mem(); gc(); const h2 = mem(); const len = s.json.length; s = null; gc(); const h3 = mem();
      snaps.push({ h0, h1, h2, h3, len, garbage: h1 - h2, kept: h2 - h0, back: h3 - h0 });
    }
    // (2) 同じページで あり／なし を1日ずつ交互に（あり なし なし あり …）
    let peak = 0; const S = () => { const v = mem(); if (v > peak) peak = v; };
    const H = window.__solo.HOOKS; H.forEach((f, i) => { H[i] = function () { try { return f.apply(this, arguments); } finally { S(); } }; });
    window.__reseed('x6d'); const days = []; const ORDER = [0, 1, 1, 0];
    for (let d = 0; d < D; d++) {
      const off = ORDER[d % 4]; window.__DAYTX_OFF = off ? 1 : 0; G.morningNotes = [];
      gc(); const base = mem(); peak = base; G.soloNextDay(); S(); const end = mem(); gc(); const after = mem();
      days.push({ d, off, base, peak, end, after, rise: peak - base, kept: after - base });
    }
    window.__DAYTX_OFF = 0;
    let dtx = null; try { const i = window.__daytx.info(); dtx = { n: i.n, stop: i.stop }; } catch (e) { }
    return { snaps, days, dtx, day: G.state.day, stLen: JSON.stringify(G.state).length };
  }, { j: stJ, D: DAYS });
  r.errs = errs.slice(0, 3); await b.close(); return r;
}
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8');
  const vb = await chromium.launch(); const vp = await (await vb.newContext()).newPage(); await vp.addInitScript(() => { window.__TM_TEST = 1; }); await vp.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await vp.waitForTimeout(800);
  const ver = await vp.evaluate(() => window.__tmEval('BP2_VER').model); await vb.close(); R.ver = ver;
  const ST = { 'physics-v1': variant(physJ, N => { delete N.bpExtras; }), shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = ver; delete N.bpExtras; }), legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) };
  for (const M of MODES) {
    const x = await run(ST[M]); R.runs[M] = x;
    const on = x.days.filter(d => !d.off), off = x.days.filter(d => d.off);
    C(`X6D[${M}] 写し`, '1日の写し（bp4TxSnap）：gc のあとも残る分 kept・作るときのごみ garbage・捨てたあと back（MB、3回）。len は状態の JSON の文字数', { kept: x.snaps.map(s => MB(s.kept)), garbage: x.snaps.map(s => MB(s.garbage)), back: x.snaps.map(s => MB(s.back)), lenMB: MB(x.snaps[0].len), errs: x.errs });
    C(`X6D[${M}] 1日`, '同じページで1日ずつ交互：その日の最大 − 始める前（gc のあと）の中央値と、1日のあと gc して残った分の中央値（MB）。あり／なし', { riseOn: MB(med(on.map(d => d.rise))), riseOff: MB(med(off.map(d => d.rise))), keptOn: MB(med(on.map(d => d.kept))), keptOff: MB(med(off.map(d => d.kept))), risesOn: on.map(d => MB(d.rise)), risesOff: off.map(d => MB(d.rise)), dtx: x.dtx, day: x.day });
  }
  console.log('SUMMARY info ' + R.checks.length); put(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
