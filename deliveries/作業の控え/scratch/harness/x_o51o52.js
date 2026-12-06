const path = require('path'), crypto = require('crypto'); const [d1, d2, save, nA] = process.argv.slice(2); const n = Number(nA || 12);
const h = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
(async () => { const out = [];
  for (const d of [d1, d2]) { const { DotHeadless } = require(path.resolve(d) + '/headless-api.js'); const H = new DotHeadless({ seed: 11, quiet: true }); await H.run({ command: 'loadSave', args: { path: save } });
    const r = await H.run({ command: 'advanceGames', args: { n } }); const st = JSON.parse(JSON.stringify(H.G.state)); delete st.npb.__hm; out.push({ d, ok: r.ok, state: h(st), rng: H._rngState(), game: h([st.npb.S.st, st.npb.S.bs, st.npb.S.ps, st.npb.S.log]) }); }
  console.log(JSON.stringify(out), 'SAME', out[0].state === out[1].state && out[0].rng === out[1].rng); process.exit(0); })();
