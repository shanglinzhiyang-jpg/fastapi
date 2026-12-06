// 修正25：二軍だけの選手の選手カード（年度別）・成績をくわしく見る のスクリーンショット
// node shot_fyr.js <html> <save.json> <outDir> <mode: card|rich> <playerId> [viewIndex=0] [name]
const { boot } = require('./lib'); const fs = require('fs'); const [html, save, dir, MODE = 'card', PID, VI = '0', NAME = 'fyr_' + MODE] = process.argv.slice(2);
const stJ = (() => { const j = JSON.parse(fs.readFileSync(save, 'utf8')); return JSON.stringify(j.state || j); })();
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const r = await B.p.evaluate(async ([s, MODE, PID, VI]) => { const G = window.__game, ev = window.__tmEval; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; ev('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const N = G.state.npb, Z = N.mgr && N.mgr.scen; if (Z && Z.setup) ev('k15Finalize')(N, Z, 'normal', null); const sc = G.stack[G.stack.length - 1]; sc.modal = null; const p = N.L.players[PID];
    const info = { id: PID, n: p && p.n, team: p && p.team, views: ev('fsViews')(N, p).map(v => v.n), first: ev('yearRows')(N, p).length, farm: ev('fsYearRows')(N, p).length };
    if (MODE === 'card') { ev('ptOpenCard')(sc, N, PID)(); await new Promise(r => setTimeout(r, 300)); if (sc.modal) sc.modal.pg = 4; sc.sub = sc.sub || {}; sc.sub.fyrv = +VI; return info; }
    if (MODE === 'rich') { sc.rich(`${ev('shortName')(p)}の成績`, () => ev('rpPlayerStats')(N, p)); await new Promise(r => setTimeout(r, 800)); return info; }
    return null; }, [stJ, MODE, PID, VI]);
  console.log(JSON.stringify(r)); await B.p.waitForTimeout(1200);
  const SC = +(process.env.SCROLL || 0); if (SC) { await B.p.mouse.move(195, 500); for (let i = 0; i < 8; i++) { await B.p.mouse.wheel(0, SC / 8); await B.p.waitForTimeout(100); } await B.p.waitForTimeout(600); }
  await B.p.screenshot({ path: `${dir}/${NAME}.png` }); await B.b.close(); process.exit(0); })();
