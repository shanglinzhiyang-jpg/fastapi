// node v16_shots.js <html> <outDir> : portrait screenshots of the screens the user marked
const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [file, dir] = process.argv.slice(2);
  const { b, p, errs } = await boot(file); await p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(p, { team: 'D', league: { } }); await days(p, 20); await p.waitForTimeout(500);
  const shots = [
    ['dna_league', '球団DNA', `(()=>{ const pg=fdnaPage(N); return { blocks: pg.tabs[1].blocks }; })()`],
    ['bullpen', 'ブルペン管理', `tmPageBullpen(N)`],
    ['catcher', '捕手', `tmPageCatcher(N)`],
    ['plan', '球団再建', `tmPagePlan(N)`],
    ['versus', '対戦分析', `(()=>{ const x=tmPageAnalysis(N); return x.tabs?{blocks:x.tabs[0].blocks}:x; })()`],
    ['dna_log', '球団DNA', `(()=>{ const pg=fdnaPage(N); return { blocks: pg.tabs[2].blocks }; })()`],
    ['audit', 'データ監査', `tmPageAudit(N)`],
  ];
  for (const [id, title, expr] of shots) {
    try {
      await p.evaluate(([t, e]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.rich(t, () => window.__tmEval(`(N=>${e})(CUR_N)`)); }, [title, expr]); await p.waitForTimeout(900);
      await p.screenshot({ path: `${dir}/ui_${id}.png` });
    } catch (e) { console.log('shot fail', id, String(e).slice(0, 120)); }
  }
  console.log('errs', JSON.stringify(errs.slice(0, 4))); await b.close();
})();
