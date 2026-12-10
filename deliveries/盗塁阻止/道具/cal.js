// 試し：node cal.js <HD> <seed> <year> <自分の球団> <on|off> <out> [物理] [base ref k lo hi]
const path = require('path'), fs = require('fs');
const [HD, seed, year, team, mode, out, phys, ...kk] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team, year: +year, leagueYear: +year }); if (phys && phys !== '-') h.setPhysicsMode({ mode: phys });
if (mode !== 'base') { h.ev(fs.readFileSync(path.join(__dirname, 'mod/tm_O53_99_zzzcsr.js'), 'utf8'));
  if (kk.length) h.ev(`Object.assign(window.__csr.k, ${JSON.stringify({ base: +kk[0], ref: +kk[1], k: +kk[2], lo: +kk[3], hi: +kk[4] })})`);
  h.ev(`window.__csr.set(window.__game.state.npb, ${mode === 'on'})`); }
h.finishSeason();
const r = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, rows = fdRows(N, S, { ps: 'C', minOut: 0 }).map(x => ({ t: x.team, nm: x.nm, sba: num(x.sba), cs: num(x.cs) }));
  const T = {}; for (const x of rows) { const t = T[x.t] || (T[x.t] = { sba: 0, cs: 0 }); t.sba += x.sba; t.cs += x.cs; }
  let sb = 0, cs = 0; for (const [id, a] of Object.entries(S.bs)) { sb += num(a[B.SB]); cs += num(a[B.CS]); }
  const reg = rows.filter(x => x.sba >= 30).map(x => [x.t, x.nm, x.cs + '/' + x.sba, +(x.cs / x.sba).toFixed(3)]).sort((a, b) => b[3] - a[3]);
  return { y: S.y, my: tmMyTeam(N), team: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, [v.cs, v.sba, +(v.cs / Math.max(1, v.sba)).toFixed(3)]])), bat: { sb, cs }, reg, cnt: window.__csr ? window.__csr.cnt : null }; })()`);
r.nErr = h.errors.length;
const oth = Object.entries(r.team).filter(([k]) => k !== r.my), L = oth.reduce((a, [, v]) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
const all = Object.values(r.team).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
r.league = +(all[0] / all[1]).toFixed(3); r.others = +(L[0] / L[1]).toFixed(3); r.othMin = Math.min(...oth.map(([, v]) => v[2]));
r.regMax = r.reg.length ? r.reg[0][3] : null; r.regMin = r.reg.length ? r.reg[r.reg.length - 1][3] : null;
fs.writeFileSync(out, JSON.stringify(r, null, 1));
console.log(JSON.stringify({ y: r.y, my: r.my, league: r.league, others: r.others, othMin: r.othMin, regMax: r.regMax, regMin: r.regMin, sb: r.bat.sb, att: all[1], mine: r.team[r.my], nErr: r.nErr, cnt: r.cnt }));
process.exit(0);
