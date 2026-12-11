// 再試行のあとのヒープの写しを取り、残っている型つき配列（Float32Array）を持っている物の道筋を数える
const path = require('path'), fs = require('fs'), v8 = require('v8');
const [HD, NREP, OUTDIR] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const H = new DotHeadless({ seed: 77, logs: false, quiet: true }); H.newSeason({ team: 'G' }); H.advanceExactGames(10);
const snap = H._snapAll(); for (let i = 0; i < Number(NREP); i++) { H.advanceExactGames(1); H._restoreAll(snap); }
global.gc(); global.gc();
const f = v8.writeHeapSnapshot(path.join(OUTDIR, 'h.heapsnapshot')); console.log('wrote', f, fs.statSync(f).size, JSON.stringify(process.memoryUsage()));
process.exit(0);
