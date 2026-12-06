const fs = require('fs'); const { boot, days } = require('./lib');
const [html, save, nd] = process.argv.slice(2);
(async () => { const B = await boot(html, { seed: 7, det: true }); const raw = JSON.parse(fs.readFileSync(save, 'utf8')); const j = JSON.stringify(raw.state || raw);
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  const chk = () => B.p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, S = N.S, Bx = ev('B'); const out = { over: [], players: 0, teamG: {} };
    for (const p of Object.values(N.L.players)) { if (!p || p.pos === 'P') continue; const rows = ev('yearRows')(N, p); const r = rows.find(x => x.now); if (!r) continue; const fd = ev('fdyOf')(N, p, r); if (!fd || !fd.OF) continue; out.players++;
      const g = Number(r.a[Bx.G]) || 0, of = fd.OF[0], u = S.fsOF ? S.fsOF[p.id] : null; if (of > g) out.over.push([p.n, p.team, of, g]);
      if (out.sample == null || of > out.sample[2]) out.sample = [p.n, p.team, of, g, u]; }
    out.hasFsOF = !!S.fsOF; out.fsOFn = S.fsOF ? Object.keys(S.fsOF).length : 0; out.done = S.done; return out; });
  const a = await chk(); await days(B.p, Number(nd || 0)); const b = Number(nd || 0) ? await chk() : null;
  console.log(JSON.stringify({ before: { players: a.players, overCount: a.over.length, over: a.over.slice(0, 5), max: a.sample, hasFsOF: a.hasFsOF }, after: b && { done: b.done, players: b.players, overCount: b.over.length, max: b.sample, fsOFn: b.fsOFn }, errs: B.errs.slice(0, 2) })); await B.b.close(); process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
