const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [file, png] = process.argv.slice(2);
  const { b, p, errs } = await boot(file); await p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(p, { team: 'D', league: {} }); await days(p, 4); await p.waitForTimeout(500);
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], N = window.__tmEval('CUR_N'); sc.modal = null; window.__tmEval('kmFrPage')(sc, N); });
  await p.waitForTimeout(1200); await p.screenshot({ path: png }); console.log('errs', JSON.stringify(errs.slice(0, 3))); await b.close();
})();
