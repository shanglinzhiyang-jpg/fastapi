// 修正22：投手のくわしい成績の画面（選手カードの年度別・成績をくわしく見る・記録のランキング）のスクリーンショット
// node shot_pstat.js <html> <save.json（シーズンの終わり）> <outDir> <mode: card|rich|lead> [view名=被打率] [name]
const { boot } = require('./lib'); const fs = require('fs'); const [html, save, dir, MODE = 'card', VIEW = '被打率', NAME = 'px_' + MODE] = process.argv.slice(2);
const stJ = (() => { const j = JSON.parse(fs.readFileSync(save, 'utf8')); return JSON.stringify(j.state || j); })();
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const r = await B.p.evaluate(async ([s, MODE, VIEW]) => { const G = window.__game, ev = window.__tmEval; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; ev('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const N = G.state.npb, S = N.S, Z = N.mgr && N.mgr.scen; if (Z && Z.setup) ev('k15Finalize')(N, Z, 'normal', null); const sc = G.stack[G.stack.length - 1]; sc.modal = null; const Pp = ev('Pp');
    // 自分の球団で、いちばん長く投げた投手
    const my = N.mgr && N.mgr.team, ps = Object.entries(S.ps).filter(([id, a]) => N.L.players[id] && N.L.players[id].team === my && a[Pp.BF] > 0).sort((a, b) => b[1][Pp.OUT] - a[1][Pp.OUT]); const id = ps.length ? ps[0][0] : null, p = id && N.L.players[id];
    if (MODE === 'card') { ev('ptOpenCard')(sc, N, id)(); await new Promise(r => setTimeout(r, 300)); const V = ev('PT_YRV_P'), vi = V.findIndex(v => v.n === VIEW); if (sc.modal) { sc.modal.pg = 4; } sc.sub = sc.sub || {}; sc.sub.yrv = vi; return { id, n: p && p.n, vi, views: V.map(v => v.n) }; }
    if (MODE === 'rich') { sc.rich(`${ev('shortName')(p)}の成績`, () => ev('rpPlayerStats')(N, p)); await new Promise(r => setTimeout(r, 800)); return { id, n: p && p.n }; }
    if (MODE === 'mt') { sc.tab = ev('TABS').findIndex(t => t.id === 'lead'); sc.sub = sc.sub || {}; sc.sub.lead = 11; const C = ev('MT_CATS'); sc.sub.mtc = C.findIndex(c => c[0] === '被打'); sc.sub.mtl = 1; sc.sub.mtm = +(VIEW) || 0; return { tab: sc.tab, mtc: sc.sub.mtc }; }
    if (MODE === 'cardmt') { ev('ptOpenCard')(sc, N, id)(); await new Promise(r => setTimeout(r, 300)); if (sc.modal) sc.modal.pg = 7; return { id, n: p && p.n }; }
    if (MODE === 'lead') { sc.tab = ev('TABS').findIndex(t => t.id === 'lead'); sc.sub = sc.sub || {}; sc.sub.lead = TEAM_LG(); sc.page = sc.page || {}; sc.page.lead = 5; return { tab: sc.tab, lg: sc.sub.lead }; function TEAM_LG() { return ev('TEAM')[my].lg === 'P' ? 1 : 0; } }
    return null; }, [stJ, MODE, VIEW]);
  console.log(JSON.stringify(r)); await B.p.waitForTimeout(1200);
  if (MODE === 'lead' || MODE === 'mt') { for (let i = 0; i < 5; i++) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; if (G.stack.length > 1 && !sc.tab) G.stack.pop(); }); await B.p.waitForTimeout(400); } }
  if (MODE === 'rich' || MODE === 'cardmt') { const SC = +(process.env.SCROLL || 0); if (SC) { await B.p.mouse.move(195, 500); for (let i = 0; i < 8; i++) { await B.p.mouse.wheel(0, SC / 8); await B.p.waitForTimeout(100); } await B.p.waitForTimeout(600); } }
  await B.p.screenshot({ path: `${dir}/${NAME}.png` }); await B.b.close(); process.exit(0); })();
