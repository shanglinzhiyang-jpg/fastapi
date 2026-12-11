// 診断（M4 の確定のあと）：同じ1試合を、ふつうに進めた・試行で確定した・写しから復元しただけ、でヒープを比べる（イベントループへもどしてから GC）。
// node --expose-gc commitdiag.js <HD> <save> <out.json>
const path = require('path'), fs = require('fs'), v8 = require('v8'); const [HD, SAVE, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const MB = b => +(b / 1048576).toFixed(1); const y = () => new Promise(r => setImmediate(r));
const m = async (tag, H) => { await y(); await y(); global.gc(); global.gc(); const sp = {}; for (const s of v8.getHeapSpaceStatistics()) sp[s.space_name.replace('_space', '')] = MB(s.space_used_size); return { tag, heap: MB(process.memoryUsage().heapUsed), old: sp.old, code: sp.code, lo: sp.large_object, stLen: JSON.stringify(H.G.state).length }; };
(async () => { const o = { HD: path.basename(HD), pts: [] };
  try {
    const A = new DotHeadless({ seed: 501, logs: false, quiet: true }); A.loadSave(SAVE); o.pts.push(await m('A load', A)); A.advanceExactGames(1); o.pts.push(await m('A +1 game (plain)', A));
    let s = A._snapAll(); A._restoreAll(s); s = null; o.pts.push(await m('A snap+restore of the played state', A));
    A.advanceExactGames(1); o.pts.push(await m('A +1 more game', A)); s = A._snapAll(); A._restoreAll(s); s = null; o.pts.push(await m('A snap+restore again', A));
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 800); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); for (const p of o.pts) console.log(JSON.stringify(p)); if (o.err) console.log(o.err); process.exit(0); })();
