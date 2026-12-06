// 修正20：延長15回の試合の詳細（イニングのスコア）のスクリーンショット
const { boot } = require('./lib'); const fs = require('fs'); const [html, save, dir, XI = '15', MIN = '14', NAME = 'xi_box'] = process.argv.slice(2);
const stJ = (() => { const j = JSON.parse(fs.readFileSync(save, 'utf8')); return JSON.stringify(j.state || j); })();
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const r = await B.p.evaluate(([s, XI, MIN]) => { const G = window.__game, ev = window.__tmEval; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; ev('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const N = G.state.npb, S = N.S, my = N.mgr.team; ev('xInnSet')(N, +XI); const Z = N.mgr.scen; if (Z && Z.setup) ev('k15Finalize')(N, Z, 'normal', null); const opp = ev('TEAMS').map(t => t.id).filter(t => t !== my && ev('TEAM')[t].lg === ev('TEAM')[my].lg); let found = null;
    for (let i = 0; i < 6000 && !found; i++) { const o = opp[i % opp.length], h = i % 2 ? my : o, a = h === my ? o : my; const res = ev('playGame')(N, S, h, a, 'R', S.curMd || 40, 5000 + i, { notes: [], toasts: [], games: [], farm: [] }); if (res.inn >= +MIN) found = res.inn; }
    const sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.tab = ev('TABS').findIndex(t => t.id === 'games'); const rows = sc.rows(); const k = rows.findIndex(x => { try { return JSON.stringify(x, (key, v) => typeof v === 'function' ? undefined : v).includes('"inn":' + found); } catch (e) { return false; } });
    if (k >= 0) { sc.sel.games = k; ev('ptAct')(sc, rows[k])(); } return { found, k, n: rows.length, modal: !!sc.modal }; }, [stJ, XI, MIN]);
  console.log(JSON.stringify(r)); await B.p.waitForTimeout(1500); await B.p.screenshot({ path: `${dir}/${NAME}.png` }); await B.b.close(); process.exit(0); })();
