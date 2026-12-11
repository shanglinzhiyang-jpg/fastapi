// 診断：前後の版を同じプロセスに読みこみ、交互に測る（機械のゆれを打ち消す）。
// node --expose-gc --max-old-space-size=3072 bench.js <HD_old> <HD_new> <save> <snap|retry> <回数> <out.json>
const path = require('path'), fs = require('fs');
const [HO, HN, SAVE, MODE, NSTR, OUT] = process.argv.slice(2); const NREP = Number(NSTR || 30);
const { DotHeadless: DO } = require(path.resolve(HO) + '/headless-api.js'); const { DotHeadless: DN } = require(path.resolve(HN) + '/headless-api.js');
const now = () => Number(process.hrtime.bigint()) / 1e6; const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }; const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
(async () => { const o = { mode: MODE, n: NREP }; const A = new DO({ seed: 501, logs: false, quiet: true }); A.loadSave(SAVE); const B = new DN({ seed: 501, logs: false, quiet: true }); B.loadSave(SAVE); global.gc();
  const T = { snapOld: [], snapNew: [], restOld: [], restNew: [], itOld: [], itNew: [], itApi: [] };
  if (MODE === 'snap') { for (let i = 0; i < NREP; i++) { for (const [H, k] of (i % 2 ? [[A, 'Old'], [B, 'New']] : [[B, 'New'], [A, 'Old']])) { let a = now(); const s = H._snapAll(); T['snap' + k].push(now() - a); a = now(); H._restoreAll(s); T['rest' + k].push(now() - a); } } }
  else { const sa = A._snapAll(), sb = B._snapAll();
    for (let i = 0; i < NREP; i++) { const order = [['Old', async () => { A.advanceExactGames(1); A._restoreAll(sa); }], ['New', async () => { B.advanceExactGames(1); B._restoreAll(sb); }]]; if (i % 2) order.reverse();
      for (const [k, f] of order) { const a = now(); await f(); T['it' + k].push(now() - a); await new Promise(r => setImmediate(r)); } }
    B._restoreAll(sb); }
  for (const k of Object.keys(T)) if (T[k].length) o[k] = { mean: +mean(T[k]).toFixed(1), median: +med(T[k]).toFixed(1), n: T[k].length };
  if (o.snapOld) { o.snapRatioMean = +(o.snapNew.mean / o.snapOld.mean).toFixed(3); o.snapRatioMedian = +(o.snapNew.median / o.snapOld.median).toFixed(3); o.restRatioMean = +(o.restNew.mean / o.restOld.mean).toFixed(3); }
  if (o.itOld) { o.itRatioMean = +(o.itNew.mean / o.itOld.mean).toFixed(3); o.itRatioMedian = +(o.itNew.median / o.itOld.median).toFixed(3); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); console.log(JSON.stringify(o)); process.exit(0); })();
