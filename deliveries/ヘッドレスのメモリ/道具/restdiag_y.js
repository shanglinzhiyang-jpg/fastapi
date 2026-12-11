// 診断（M4・イベントループへもどしてから測る版）：同じ状態でも、読みこみ（loadSave）・復元（_restoreAll）・試合で進めた後で、GC のあとのヒープが違うか。V8 の場所ごとの大きさも見る。
// node --expose-gc restdiag.js <HD> <save> <out.json>
const path = require('path'), fs = require('fs'), v8 = require('v8'); const [HD, SAVE, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const MB = b => +(b / 1048576).toFixed(1);
const y = () => new Promise(r => setImmediate(r)); const m0 = tag => { global.gc(); global.gc(); const sp = {}; for (const s of v8.getHeapSpaceStatistics()) sp[s.space_name.replace('_space', '')] = MB(s.space_used_size); return { tag, heap: MB(process.memoryUsage().heapUsed), ext: MB(process.memoryUsage().external), old: sp.old, lo: sp.large_object, code: sp.code, map: sp.map }; };
const m = async tag => { await y(); await y(); return m0(tag); };
(async () => { const o = { HD: path.basename(HD), pts: [] }; const H = new DotHeadless({ seed: 501, logs: false, quiet: true });
  try { H.loadSave(SAVE); o.pts.push(await m('load'));
    let s = H._snapAll(); o.pts.push(await m('snap(held)')); H._restoreAll(s); o.pts.push(await m('restore1(held)')); s = null; o.pts.push(await m('restore1')); 
    s = H._snapAll(); H._restoreAll(s); s = null; o.pts.push(await m('restore2'));
    H.loadSave(SAVE); o.pts.push(await m('load2'));
    H.advanceExactGames(1); o.pts.push(await m('load2+1game'));
    s = H._snapAll(); H._restoreAll(s); s = null; o.pts.push(await m('restore3'));
    const sv = path.join(path.dirname(OUT), 'restdiag_tmp_' + process.pid + '.json'); H.exportSave(sv);
    H.loadSave(sv); o.pts.push(await m('load(saved after restore3)')); fs.unlinkSync(sv);
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 800); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); for (const p of o.pts) console.log(JSON.stringify(p)); if (o.err) console.log(o.err); process.exit(0); })();
