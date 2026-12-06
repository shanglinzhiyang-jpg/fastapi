// 修正版 S3 のブラウザ 30 日（計画 D-1 のブラウザ・D-3・B-6・E-1・E-2）
// node s3_b30.js <html直す前 O57x> <html直した版 O57y> <physics-v1 の状態.json> <out.json> [days=30] [modes=legacy,shadow,physics-v1]
// 3 通りで同じ 30 日を進める：O57x／O57y（S3 あり）／O57y で window.__DAYTX_OFF=1（S3 の包みを使わない）。
// ・D-1：ふつうに遊んだ 30 日で、1日の処理の止まる印（DAYTX_TAG と同じ）のエラーが 0（O57x と O57y の両方）。
// ・B-6：エラーなしの 30 日で、O57y の結果（状態・一時記憶・物理の記録）と乱数の数が O57x と同じ。
// ・D-3：__DAYTX_OFF の O57y も O57x と同じ。
// ・E-1：S3 で足した時間（1日あたりの中央値の差）が、1日の中央値の 25% 以下。
// ・E-2：30 日のあとのヒープ（gc のあと）が、包みなしより +10% 以内。1日の写しの大きさ（状態の JSON）を記録。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
// M5（2026-12-06 17:05）：開く前にタイトルの花火（window.__TitleFX）を止める。本物の流れ（新しく始める・続きから）はタイトルを出るとき FX('stop') を呼ぶが、
//   試験はタイトルを通らず openNPB を直接呼ぶので、花火が裏で動きつづけ、Math.random（試験では数える乱数）を引いていた（s3_idle：3モードとも 3 秒で 1300〜2300 回）。
const { items, sameItems, h, normMark } = require('./s3_lib.js');
const hb = s => h(normMark(s ? JSON.parse(s) : null));
const [htmlA, htmlB, physF, outF, daysA, modesA] = process.argv.slice(2);
const DAYS = +(daysA || 30), MODES = (modesA || 'legacy,shadow,physics-v1').split(',');
const TAG = /^\[(npb\] day|npb\] ev dispatch|npb\] morning|km\] daily|cpu\] front|cpu\] foreign|farm\] sim|host\] hook|solo\] auto|mgr\] one|live\] round|live\] sim|daytx\])/;
const R = { before: path.basename(htmlA), after: path.basename(htmlB), days: DAYS, runs: {}, checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, d, JSON.stringify(v).slice(0, 700)); put(); };
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
async function boot(file, off) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144 --expose-gc', '--enable-precise-memory-info'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [], tags = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') { const t = m.text(); if (TAG.test(t)) tags.push(t.slice(0, 200)); else errs.push('console: ' + t.slice(0, 200)); } });
  await p.addInitScript((off) => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__rget = () => x; window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; if (off) window.__DAYTX_OFF = 1;
  }, !!off);
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  return { b, p, errs, tags };
}
async function run30(file, off, M, stJ) {
  const B = await boot(file, off), p = B.p;
  const r = await p.evaluate(async ({ j, D }) => {
    const G = window.__game; try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } window.__reseed('load'); G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0;
    if (window.gc) window.gc(); const heap0 = performance.memory ? performance.memory.usedJSHeapSize : null; const stLen = JSON.stringify(G.state).length;
    window.__reseed('b30'); const c0 = window.__rcnt, ms = []; let notes = 0, err = 0;
    for (let d = 0; d < D; d++) { const t = performance.now(); G.soloNextDay(); ms.push(performance.now() - t); const n = (G.morningNotes || []).map(String); notes += n.length; err += n.filter(x => /処理のエラー|物理エンジンの設定/.test(x)).length; G.morningNotes = []; }
    const rngEnd = window.__rget(), drawsEnd = window.__rcnt - c0;   // 版3：乱数は30日の直後に記録（待ちの間の動きを入れない）
    if (window.gc) window.gc(); const heap1 = performance.memory ? performance.memory.usedJSHeapSize : null;
    // 版3（2026-12-06 測り方の直し M4・M1）：2秒待ち、1035 の記録の保存（保存を始めて10秒以内の 'saving'）が終わるまで最大8秒待ってから gc して測る（E-2 の判定はこの値。基準 +10% は変えない）
    const tw = performance.now(); await new Promise(r => setTimeout(r, 2000)); const busy = () => { const A = G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); return A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && now - (+e.at || 0) < 18000).length : 0; };
    while (busy() && performance.now() - tw < 8000) await new Promise(r => setTimeout(r, 50)); const left = busy(), waited = Math.round(performance.now() - tw);
    if (window.gc) window.gc(); const heap2 = performance.memory ? performance.memory.usedJSHeapSize : null;
    const s = window.__tmEval('bp4TxSnap')(G); const bpm = s.bpm ? JSON.parse(JSON.stringify(s.bpm, (k, v) => k === 'ms' ? undefined : v)) : null;
    let dtx = null; try { dtx = window.__daytx ? window.__daytx.info() : null; } catch (e) { }
    // 版2（2026-12-06 15:40）：S3 は hmVolatile の写しに K68_BUF・KMB を足すので、写しの文字を版どうしで比べると形のちがいだけで一致しない。
    //   両方の版で同じ項目（元の4項目＋K68_BUF と KM_BATCH を直接読む）を比べる（vol2）。vol は参考に残す
    let vol2 = null; try { const V0 = window.__tmEval('hmVolatile')() || {}; const ev = n => { try { return window.__tmEval(n); } catch (e) { return undefined; } }; const KB = ev('KM_BATCH');
      vol2 = JSON.stringify({ CR_BUF: V0.CR_BUF, K69_BUF: V0.K69_BUF, HRD_Q: V0.HRD_Q, AWX_G: V0.AWX_G ? [...V0.AWX_G.entries()] : null, K68_BUF: ev('K68_BUF'), KMB: KB && Array.isArray(KB.games) ? { n: KB.games.length, line: KB.line } : null }); } catch (e) { vol2 = 'ERR ' + e.message; }
    return { json: s.json, vol: JSON.stringify(s.vol), vol2, bpm: JSON.stringify(bpm), draws: drawsEnd, rng: rngEnd, ms, heap0, heap1, heap2, left, waited, stLen, notes, errNotes: err, day: G.state.day, done: N.S.done, dtx: dtx ? { n: dtx.n, stop: dtx.stop, on: dtx.on, off: dtx.off } : null };
  }, { j: stJ, D: DAYS });
  const out = { it: items(JSON.parse(r.json), { dropMs: true }), vol: h(r.vol), vol2: h(r.vol2), vol2Err: /^ERR/.test(r.vol2 || '') ? r.vol2 : null, bpm: hb(r.bpm), draws: r.draws, rng: r.rng, msMed: med(r.ms), msSum: r.ms.reduce((a, b) => a + b, 0), heap0: r.heap0, heap1: r.heap1, heap2: r.heap2, left: r.left, waited: r.waited, stLen: r.stLen, notes: r.notes, errNotes: r.errNotes, day: r.day, done: r.done, dtx: r.dtx, tags: B.tags.slice(0, 10), nTags: B.tags.length, errs: B.errs.slice(0, 5) };
  await B.b.close(); return out;
}
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
const dif = (a, b) => { const d = sameItems(a.it, b.it); if (a.left || b.left) d.push('1035の記録の保存が終わらない'); if (a.vol2Err || b.vol2Err || a.vol2 !== b.vol2) d.push('エンジンの一時記憶'); if (a.bpm !== b.bpm) d.push('物理の記録'); if (a.rng !== b.rng) d.push('乱数の状態'); if (a.draws !== b.draws) d.push('乱数の数'); return d; };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8');
  const ST = { 'physics-v1': variant(physJ, N => { delete N.bpExtras; }), shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = 'bp-1.0-p2'; delete N.bpExtras; }), legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) };
  for (const M of MODES) {
    const X = await run30(htmlA, false, M, ST[M]); console.log(M, 'O57x', JSON.stringify({ ms: X.msMed, draws: X.draws, day: X.day, done: X.done, tags: X.nTags }));
    const Y = await run30(htmlB, false, M, ST[M]); console.log(M, 'O57y', JSON.stringify({ ms: Y.msMed, draws: Y.draws, day: Y.day, done: Y.done, tags: Y.nTags }));
    const Z = await run30(htmlB, true, M, ST[M]); console.log(M, 'O57y OFF', JSON.stringify({ ms: Z.msMed, draws: Z.draws, day: Z.day, done: Z.done, tags: Z.nTags }));
    R.runs[M] = { X, Y, Z }; put();
    C(`D-1b[${M}]`, `ブラウザでふつうに ${DAYS} 日進めて、1日の処理の止まる印のエラーが 0（直す前の版・直した版）`, X.nTags === 0 && Y.nTags === 0, { before: X.nTags, after: Y.nTags, tags: [...X.tags, ...Y.tags].slice(0, 5), done: [X.done, Y.done] });
    C(`B-6[${M}]`, `エラーなしの ${DAYS} 日：直した版の結果（状態の項目・一時記憶・物理の記録・乱数）が直す前の版と同じ。取り消しは 0`, dif(X, Y).length === 0 && Y.dtx && Y.dtx.n === 0 && Y.errNotes === 0, { diff: dif(X, Y), draws: [X.draws, Y.draws], dtx: Y.dtx, errNotes: Y.errNotes });
    C(`D-3[${M}]`, `__DAYTX_OFF の直した版も直す前の版と同じ`, dif(X, Z).length === 0 && Z.dtx && Z.dtx.off === true, { diff: dif(X, Z), dtx: Z.dtx });
    const add = Y.msMed - Z.msMed;
    C(`E-1[${M}]`, `S3 で足した時間（1日の中央値の差）が、1日の中央値の 25% 以下`, add <= 0.25 * Z.msMed, { onMed: +Y.msMed.toFixed(1), offMed: +Z.msMed.toFixed(1), beforeMed: +X.msMed.toFixed(1), addMs: +add.toFixed(1), ratio: +(add / Z.msMed).toFixed(3) });
    C(`E-2[${M}]`, `${DAYS} 日のあとのヒープ（2秒と保存の終わりを待って gc のあと：M4）が、包みなしより +10% 以内（gc 直後の値・1日の写しの大きさ＝状態の JSON の長さも記録）`, Y.heap2 != null && Z.heap2 != null && Y.heap2 <= Z.heap2 * 1.10, { heapOnMB: +(Y.heap2 / 1048576).toFixed(1), heapOffMB: +(Z.heap2 / 1048576).toFixed(1), heapBeforeMB: +(X.heap2 / 1048576).toFixed(1), ratio: +(Y.heap2 / Z.heap2).toFixed(3), atOnce: { on: +(Y.heap1 / 1048576).toFixed(1), off: +(Z.heap1 / 1048576).toFixed(1), before: +(X.heap1 / 1048576).toFixed(1) }, waited: [X.waited, Y.waited, Z.waited], left: [X.left, Y.left, Z.left], stateJsonMB: +(Y.stLen / 1048576).toFixed(2) });
  }
  const n = R.checks.filter(c => c.st === 'PASS').length, f = R.checks.filter(c => c.st === 'FAIL').length; console.log(`SUMMARY pass ${n} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error(e); R.err = String(e && e.stack || e); put(); process.exit(1); });
