const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [file, dir] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file); await p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await ev(`(()=>{ const N=CUR_N||window.__game.state.npb; ilCfg(N).mode='18'; return 1; })()`);
  await days(p, 1); const R = await ev(`ilRange(CUR_N.S)`);
  while ((await ev(`CUR_N.S.done`)) < R.iE + 3) await days(p, 3);
  const shot = async (nm, expr) => { await p.evaluate(([e]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.rich('交流戦', () => window.__tmEval(`(N=>${e})(CUR_N)`)); }, [expr]); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/il_${nm}.png` }); };
  await shot('awards', `({ blocks: ilPage(N).tabs.find(t=>t.label==='表彰').blocks })`);
  await shot('events', `({ blocks: ilPage(N).tabs.find(t=>t.label==='イベント').blocks })`);
  await shot('records', `({ blocks: ilRecordPage(N).tabs[0].blocks })`);
  if (await ev(`typeof ilNewsTab==='function'`)) await shot('news', `({ blocks: ilPage(N).tabs.find(t=>t.label==='ニュース').blocks })`);
  console.log('errs', JSON.stringify(errs.slice(0, 3))); await b.close();
})();
