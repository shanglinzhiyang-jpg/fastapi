// GC のあとのヒープの傾き（MB/試行）：rows の tries >= from の最小二乗
const o = require(require('path').resolve(process.argv[2])); const from = +(process.argv[3] || 100);
const r = o.rows.filter(x => x.tries >= from && x.tag !== 'start');
const n = r.length, mx = r.reduce((a, x) => a + x.tries, 0) / n, my = r.reduce((a, x) => a + x.heapMB, 0) / n;
let sxy = 0, sxx = 0; for (const x of r) { sxy += (x.tries - mx) * (x.heapMB - my); sxx += (x.tries - mx) ** 2; }
process.stdout.write(JSON.stringify({ file: process.argv[2], from, n, slope: +(sxy / sxx).toFixed(4), heapMin: Math.min(...r.map(x => x.heapMB)), heapMax: Math.max(...r.map(x => x.heapMB)), maxRssMB: o.maxRssMB, peakRssMB: o.peakRssMB, final: o.final }) + '\n'); process.exit(0);
