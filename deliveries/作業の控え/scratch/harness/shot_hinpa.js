// 元祖貧打の設定画面を縦画面で撮る。node shot_hinpa.js <html> <outDir>
const { boot, newMgrGame } = require('./lib');
(async () => { const [file, dir] = process.argv.slice(2); const B = await boot(file, { seed: 5 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = 1987;
  await newMgrGame(B.p, { team: 'T', league: L });
  await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('npbStadiumMenu')(sc, G, window.__tmEval('CUR_N')); });
  await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/hinpa_menu.png` });
  await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('hinpaMenu')(sc, window.__tmEval('CUR_N')); });
  await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/hinpa_pick.png` });
  console.log('ok', B.errs.slice(0, 3)); process.exit(0); })();
