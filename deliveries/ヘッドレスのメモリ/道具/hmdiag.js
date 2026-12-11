// 診断（M4）：読みこみの後と復元の後で、状態の JSON の長さと、記憶の写し（HM_ITEMS）の項目ごとの長さが違うか。
// node --expose-gc hmdiag.js <HD> <save> <out.json>
const path = require('path'), fs = require('fs'); const [HD, SAVE, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const MB = b => +(b / 1048576).toFixed(1);
const y = () => new Promise(r => setImmediate(r));
(async () => { const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); const o = { pts: [] };
  const look = async tag => { await y(); await y(); global.gc(); global.gc(); const items = H.ev('HM_ITEMS'); const L = {}; let tot = 0;
    for (const [k, get] of items) { let n = -1; try { const v = get(); n = JSON.stringify(v instanceof Map ? [...v] : v instanceof Set ? [...v] : v === undefined ? null : v).length; } catch (e) { n = 'ERR ' + e.message; } L[k] = n; if (typeof n === 'number') tot += n; }
    const stLen = JSON.stringify(H.G.state).length; o.pts.push({ tag, heap: MB(process.memoryUsage().heapUsed), stLen, hmTot: tot, items: L }); };
  try { H.loadSave(SAVE); await look('load'); let s = H._snapAll(); H._restoreAll(s); s = null; await look('restore1');
    s = H._snapAll(); H._restoreAll(s); s = null; await look('restore2');
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 800); }
  const a = o.pts[0], b = o.pts[1]; if (a && b) { o.diff = Object.keys(a.items).map(k => [k, a.items[k], b.items[k]]).filter(x => x[1] !== x[2]); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); console.log(JSON.stringify(o.pts.map(p => [p.tag, p.heap, p.stLen, p.hmTot]))); console.log(JSON.stringify(o.diff)); if (o.err) console.log(o.err); process.exit(0); })();
