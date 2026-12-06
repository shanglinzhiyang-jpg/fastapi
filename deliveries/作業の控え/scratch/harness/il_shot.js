const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [file, dir] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file); await p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await ev(`(()=>{ const N=CUR_N||window.__game.state.npb; const c=ilCfg(N); c.mode='18'; return 1; })()`);
  await days(p, 1); const R = await ev(`ilRange(CUR_N.S)`);
  while ((await ev(`CUR_N.S.done`)) < R.iS + 12) await days(p, 3);
  for (const [i, nm] of [[0, 'overview'], [1, 'standings'], [3, 'players']]) {
    await p.evaluate(([i]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.rich('交流戦', () => { const pg = window.__tmEval('ilPage')(window.__tmEval('CUR_N')); return { blocks: pg.tabs[i].blocks }; }); }, [i]);
    await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/il_${nm}.png` });
  }
  console.log('errs', JSON.stringify(errs.slice(0, 3))); await b.close();
})();
