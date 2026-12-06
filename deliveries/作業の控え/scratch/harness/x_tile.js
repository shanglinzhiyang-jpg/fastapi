const { boot } = require('./lib'); const fs = require('fs');
const [html, save, dir] = process.argv.slice(2); const st = (j => JSON.stringify(j.state || j))(JSON.parse(fs.readFileSync(save, 'utf8')));
(async () => { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(s => { const G = window.__game; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, st); await B.p.waitForTimeout(1500);
  for (const [tag, isP, wh] of [['bat', false, 300], ['pit', true, 160], ['pit2', true, 520]]) {
    await B.p.evaluate(async (isP) => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, S = N.S; sc.modal = null; const k = isP ? 'p' : 'b';
      const id = Object.keys(S.farm).find(id => N.L.players[id] && (N.L.players[id].pos === 'P') === isP && (S.farm[id][k] || []).length >= 17 && S.farm[id][k][isP ? 5 : 1] > 150);
      ev('FS_OPEN')[id] = true; ev('ptOpenCard')(sc, N, id)(); }, isP);
    await B.p.waitForTimeout(800); await B.p.mouse.move(195, 600); await B.p.mouse.wheel(0, wh); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/${tag}.png` }); }
  console.log(JSON.stringify(B.errs.slice(0, 3))); await B.b.close(); process.exit(0); })();
