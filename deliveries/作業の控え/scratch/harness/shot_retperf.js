// 修正21：好成績で現役続行した選手の経歴（選手カードの経歴のページ）のスクリーンショット
// node shot_retperf.js <html> <save.json（年越しのあと）> <outDir> [page=6] [name=rp_card]
const { boot } = require('./lib'); const fs = require('fs'); const [html, save, dir, PG = '6', NAME = 'rp_card'] = process.argv.slice(2);
const stJ = (() => { const j = JSON.parse(fs.readFileSync(save, 'utf8')); return JSON.stringify(j.state || j); })();
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const r = await B.p.evaluate(async ([s, PG]) => { const G = window.__game, ev = window.__tmEval; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; ev('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const N = G.state.npb, Z = N.mgr && N.mgr.scen; if (Z && Z.setup) ev('k15Finalize')(N, Z, 'normal', null);
    const ps = Object.values(N.L.players).filter(p => p && p.team && (p.hx || []).some(h => /現役を続ける/.test(String(h[1])))).sort((a, b) => (b.team === N.mgr.team) - (a.team === N.mgr.team));
    if (!ps.length) return { none: true }; const p = ps[0], sc = G.stack[G.stack.length - 1]; sc.modal = null;
    ev('ptOpenCard')(sc, N, p.id)(); await new Promise(r => setTimeout(r, 300)); if (sc.modal) sc.modal.pg = +PG;
    return { id: p.id, n: p.n, age: p.age, team: p.team, hx: (p.hx || []).slice(-3), modal: !!sc.modal, count: ps.length }; }, [stJ, PG]);
  console.log(JSON.stringify(r)); await B.p.waitForTimeout(800); const SC = +(process.env.SCROLL || 0); if (SC) { await B.p.mouse.move(195, 520); for (let i = 0; i < 6; i++) { await B.p.mouse.wheel(0, SC / 6); await B.p.waitForTimeout(120); } } await B.p.waitForTimeout(1000); await B.p.screenshot({ path: `${dir}/${NAME}.png` }); await B.b.close(); process.exit(0); })();
