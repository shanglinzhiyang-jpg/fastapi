const { boot } = require('./lib'); const fs = require('fs');
const [html, save, dir] = process.argv.slice(2); const st = (j => JSON.stringify(j.state || j))(JSON.parse(fs.readFileSync(save, 'utf8')));
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(s => { const G = window.__game; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, st); await B.p.waitForTimeout(1500);
  const out = {};
  for (const [tag, isP] of [['b', false], ['p', true]]) {
    const r = await B.p.evaluate(async (isP) => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, S = N.S; sc.modal = null;
      const p = Object.values(N.L.players).find(q => (q.pos === 'P') === isP && q.fxr && Object.keys(q.fxr).some(y => +y < S.y && (isP ? q.fxr[y].p : q.fxr[y].b)) && S.farm[q.id] && ev('yearRows')(N, q).length >= 2);
      ev('ptOpenCard')(sc, N, p.id)(); await new Promise(r => setTimeout(r, 300)); sc.modal.pg = 4; const V = isP ? ev('PT_YRV_P') : ev('ptYrvB')(N, p); sc.sub = sc.sub || {}; sc.sub.yrv = V.findIndex(v => v.farm); sc.sub.fyrv = 0;
      return { name: p.n, chips: V.map(v => v.n), rows: ev('fsYearRows')(N, p).map(r => r.y) }; }, isP);
    await B.p.waitForTimeout(900); await B.p.screenshot({ path: `${dir}/fy_${tag}_basic.png` });
    await B.p.evaluate(() => { const sc = window.__game.stack[window.__game.stack.length - 1]; sc.sub.fyrv = 1; }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/fy_${tag}_2.png` });
    await B.p.evaluate(() => { const sc = window.__game.stack[window.__game.stack.length - 1]; sc.sub.yrv = 0; }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/fy_${tag}_first.png` });
    out[tag] = r; }
  out.errs = B.errs.slice(0, 3); console.log(JSON.stringify(out)); await B.b.close(); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
