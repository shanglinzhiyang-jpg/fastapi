// 盗塁阻止率の測定：node cs_hl.js <HD> <seed> <year> <自分の球団> <out.json> [物理]
const path = require('path'), fs = require('fs');
const [HD, seed, year, team, out, phys] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team, year: +year, leagueYear: +year }); if (phys) h.setPhysicsMode({ mode: phys });
h.finishSeason();
const r = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, rows = fdRows(N, S, { ps: 'C', minOut: 0 }).map(x => ({ t: x.team, nm: x.nm, sba: num(x.sba), cs: num(x.cs), arm: x.arm }));
  const T = {}; for (const x of rows) { const t = T[x.t] || (T[x.t] = { sba: 0, cs: 0 }); t.sba += x.sba; t.cs += x.cs; }
  let sb = 0, cs = 0; for (const [id, a] of Object.entries(S.bs)) { sb += num(a[B.SB]); cs += num(a[B.CS]); }
  const top = rows.filter(x => x.sba >= 20).sort((a, b) => b.cs / b.sba - a.cs / a.sba).map(x => [x.t, x.nm, x.cs + '/' + x.sba, +(x.cs / x.sba).toFixed(3)]);
  return { y: S.y, my: tmMyTeam(N), team: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, [v.cs, v.sba, +(v.cs / Math.max(1, v.sba)).toFixed(3)]])), bat: { sb, cs }, top, keys: Object.keys(rows[0] || {}) }; })()`);
r.nErr = h.errors.length;
const L = Object.values(r.team).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]); r.league = [L[0], L[1], +(L[0] / L[1]).toFixed(3)];
fs.writeFileSync(out, JSON.stringify(r, null, 1)); console.log(JSON.stringify({ y: r.y, league: r.league, team: r.team, bat: r.bat, top: r.top.slice(0, 12), nErr: r.nErr, keys: r.keys }));
process.exit(0);
