const { boot, newMgrGame, days } = require('./lib');
(async () => { const [file, dir] = process.argv.slice(2); const { b, p, errs, ev } = await boot(file); await p.setViewportSize({ width: 390, height: 844 }); await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, 8);
  for (const [i, nm] of [[0, 'home'], [4, 'rules'], [2, 'calendar']]) { await p.evaluate(([i]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.rich('編成センター', () => ({ blocks: window.__tmEval('offPage')(window.__tmEval('CUR_N')).tabs[i].blocks })); }, [i]); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/off_${nm}.png` }); }
  console.log('errs', JSON.stringify(errs.slice(0, 3))); await b.close(); })();
