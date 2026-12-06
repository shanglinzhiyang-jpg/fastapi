// 修正41の画面の試験に使うセーブ（ブラウザ版の形）を作る：2004年を最後まで→2005年を10日分
// node pq_gen.js <headless> <out state.json>
const path = require('path');
const { DotHeadless: D } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => { const H = new D({ seed: 47, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); await H.run({ command: 'finishSeason' }); const y = H._N().S.y;
  await H.run({ command: 'finishPostseason' }); let d = 0; for (; d < 400 && H._N().S && H._N().S.y === y; d++) { H._act(); H.G.soloNextDay(); H.G.morningNotes = []; }
  const r = await H.run({ command: 'advanceGames', args: { n: 10 } }); const N = H._N();
  H.exportBrowserSave(process.argv[3]); console.log(JSON.stringify({ y0: y, y: N.S.y, done: N.S.done, adv: r.ok, years: Object.keys(N.hrp.pc), recent: (N.S.ai1035 && N.S.ai1035.recent || []).length })); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
