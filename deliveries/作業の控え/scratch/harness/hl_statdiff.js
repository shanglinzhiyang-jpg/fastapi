const { boot, days } = require('./lib'); const fs = require('fs');
(async () => {
  const [html, hdir, st] = process.argv.slice(2), j = fs.readFileSync(st, 'utf8');
  const B = await boot(html, { seed: 7, det: true });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  await B.p.evaluate(() => window.__TM_DET_RESET()); await days(B.p, 1);
  const b = await B.p.evaluate(() => { const S = window.__game.state.npb.S; return { bs: S.bs, ps: S.ps }; }); await B.b.close();
  const { DotHeadless } = require(hdir + '/headless-api.js'); const H = new DotHeadless({ seed: 7, det: true });
  H.G.state = JSON.parse(j); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); H.resetRng(); H._day(); const S = H._N().S; const h = { bs: S.bs, ps: S.ps };
  const out = []; for (const k of ['bs', 'ps']) for (const id of Object.keys(b[k])) { const x = b[k][id], y = h[k][id]; if (JSON.stringify(x) === JSON.stringify(y)) continue; const idx = []; for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) idx.push([i, x[i], y[i]]); out.push([k, id, idx.slice(0, 4)]); if (out.length > 12) break; }
  console.log(JSON.stringify(out, null, 0).slice(0, 3000)); process.exit(0);
})();
