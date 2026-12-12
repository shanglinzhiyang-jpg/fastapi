// 耐久（F）の集計：1,000・3,000・5,000・10,000 試行の時点のヒープ・RSS・時間、最大RSS、ヒープの傾き（100 試行目から・GC のあと・最小二乗）、キャンペーンごとの結果と確かめ
// 使い方: node fagg.js <F.json>...
'use strict'; const fs = require('fs');
const out = {};
for (const f of process.argv.slice(2)) { const r = JSON.parse(fs.readFileSync(f, 'utf8')); const st = r.rows.filter(x => x.tag === 'step' || x.tag === 'start');
  const at = n => { const x = st.filter(y => y.tries <= n).pop(); return x ? { tries: x.tries, heapMB: x.heapMB, rssMB: x.rssMB, sec: Math.round(x.sec) } : null; };
  const s = st.filter(x => x.tag === 'step' && x.tries >= 100); const fit = k => { const n = s.length, mx = s.reduce((a, x) => a + x.tries, 0) / n, my = s.reduce((a, x) => a + x[k], 0) / n; let sxy = 0, sxx = 0; for (const x of s) { sxy += (x.tries - mx) * (x[k] - my); sxx += (x.tries - mx) ** 2; } return +(sxy / sxx).toFixed(5); };
  const fitR = (a, b) => { const q = s.filter(x => x.tries >= a && x.tries <= b); const n = q.length; if (n < 3) return null; const mx = q.reduce((u, x) => u + x.tries, 0) / n, my = q.reduce((u, x) => u + x.heapMB, 0) / n; let sxy = 0, sxx = 0; for (const x of q) { sxy += (x.tries - mx) * (x.heapMB - my); sxx += (x.tries - mx) ** 2; } return +(sxy / sxx).toFixed(5); };
  const last = st[st.length - 1];
  out[f] = { done: r.done, totalTries: last.tries, sec: Math.round(last.sec), at1000: at(1000), at3000: at(3000), at5000: at(5000), at10000: at(10000), maxRssMB: r.maxRssMB, peakRssMB: r.peakRssMB, errors: (r.errors || []).length, errorRows: r.rows.filter(x => x.tag === 'error').length,
    heapSlope100: fit('heapMB'), rssSlope100: fit('rssMB'), heapSlope100_1000: fitR(100, 1000), heapSlope1000_end: fitR(1000, 1e9), heapMin: Math.min(...s.map(x => x.heapMB)), heapMax: Math.max(...s.map(x => x.heapMB)),
    camps: r.camps.map(c => ({ k: c.k, seed: c.seed, status: c.status, result: c.result, tries: c.tries, games: c.games, verify: c.verify === true ? true : (c.verify && c.verify.code) || c.verify, last: !!c.last })) };
}
process.stdout.write(JSON.stringify(out, null, 1) + '\n'); process.exit(0);
