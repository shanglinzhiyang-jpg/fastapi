// 診断：同期のループのあと、同じジョブの中の GC（A）と、イベントループへもどったあとの GC（B）のヒープの差（ジョブの間だけ残る物の大きさ）
const path = require('path'); const [HD, SAVE, NSTR] = process.argv.slice(2); const N = Number(NSTR || 20); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const MB = b => +(b / 1048576).toFixed(1); const gc = () => { global.gc(); global.gc(); };
const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); H.loadSave(SAVE); const s = process.argv[5] === 'str' ? H._snapAll() : H._snapAll({ compact: 'ext' });
(async () => { await new Promise(r => setImmediate(r)); gc(); const h0 = process.memoryUsage().heapUsed;
  for (let i = 0; i < N; i++) { H.advanceExactGames(1); H._restoreAll(s); } gc(); const A = process.memoryUsage().heapUsed;
  await new Promise(r => setImmediate(r)); gc(); const B = process.memoryUsage().heapUsed;
  for (let i = 0; i < N; i++) { H.advanceExactGames(1); H._restoreAll(s); await new Promise(r => setImmediate(r)); } gc(); const C = process.memoryUsage().heapUsed;
  let mt = 0; for (let i = 0; i < 1000; i++) { await null; mt++; } gc(); const D = process.memoryUsage().heapUsed;
  console.log(JSON.stringify({ h0: MB(h0), syncA_sameJob: MB(A), afterYield_B: MB(B), yieldLoop_C: MB(C), afterMicrotasks_D: MB(D) })); process.exit(0); })();
