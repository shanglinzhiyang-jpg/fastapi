// 診断：ヘッドレスでブラウザの1日の取り消し（DAYTX.force）を有効にして、乱数の K 回目でエラーを起こす
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => {
  const base = process.argv[3];
  for (const K of process.argv.slice(4).map(Number)) {
    const H = new DotHeadless({ seed: 41, quiet: true }); await H.run({ command: 'loadSave', args: { path: base } }); H._act();
    const D = H.ev('DAYTX'); D.force = true; const n0 = D.n, day0 = H.G.state.day; const f = H.w.__rng; let c = 0;
    f.tr = () => { if (++c === K) { f.tr = null; throw new Error('diag K=' + K); } }; H.errors.length = 0; let thrown = null;
    try { H.G.soloNextDay(); } catch (e) { thrown = e.message; } f.tr = null;
    console.log('K', K, 'rollback', D.n - n0, 'day', day0, '->', H.G.state.day, 'thrown', thrown, 'cur', String(H.ev('BP4TXF.cur')), 'log', JSON.stringify(D.log.slice(-1)).slice(0, 300), 'errs', JSON.stringify(H.errors.slice(0, 3)).slice(0, 300));
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
