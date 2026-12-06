// node v16_shot.js <html> <png> <title> <pageExpr(N)> [days]
const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [file, png, title, expr, nd = '30', pre = ''] = process.argv.slice(2);
  const { b, p, errs } = await boot(file); await p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, +nd); await p.waitForTimeout(500);
  if (pre) await p.evaluate(s => window.__tmEval(s), pre);
  await p.evaluate(([t, e]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.rich(t, () => window.__tmEval(`(N=>${e})(CUR_N)`)); }, [title, expr]); await p.waitForTimeout(900);
  await p.screenshot({ path: png }); console.log('errs', JSON.stringify(errs.slice(0, 3))); await b.close();
})();
