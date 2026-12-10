// 何年か続けて盗塁阻止率を測る：node cs_multi.js <HD> <seed> <自分の球団> <年数> <out.json>
const path = require('path'), fs = require('fs');
const [HD, seed, team, ny, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team });
const res = [];
const meas = () => h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, my = tmMyTeam(N); const rows = fdRows(N, S, { ps: 'C', minOut: 0 }).map(x => ({ t: x.team, nm: x.nm, sba: num(x.sba), cs: num(x.cs), arm: x.arm, id: x.id }));
  const T = {}; for (const x of rows) { const t = T[x.t] || (T[x.t] = [0, 0]); t[0] += x.cs; t[1] += x.sba; }
  const reg = rows.filter(x => x.sba >= 40).map(x => [x.t, x.nm, x.cs, x.sba, +(x.cs / x.sba).toFixed(3), x.arm != null ? +(+x.arm).toFixed(1) : null]).sort((a, b) => b[4] - a[4]);
  let c = 0, a = 0, cm = 0, am = 0; for (const [k, v] of Object.entries(T)) { if (!TEAM[k]) continue; c += v[0]; a += v[1]; if (k === my) { cm += v[0]; am += v[1]; } }
  return { y: S.y, my, league: [c, a, +(c / a).toFixed(3)], others: [c - cm, a - am, +((c - cm) / (a - am)).toFixed(3)], mine: [cm, am, +(cm / Math.max(1, am)).toFixed(3)], team: Object.fromEntries(Object.entries(T).filter(([k]) => TEAM[k]).map(([k, v]) => [k, [v[0], v[1], +(v[0] / Math.max(1, v[1])).toFixed(3)]])), reg }; })()`);
for (let i = 0; i < +ny; i++) {
  h.finishSeason(); const m = meas(); m.nErr = h.errors.length; res.push(m);
  console.log(JSON.stringify({ y: m.y, league: m.league, others: m.others, mine: m.mine, regLow: m.reg.slice(-4), regHigh: m.reg.slice(0, 3), nReg: m.reg.length, nErr: m.nErr }));
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  if (i + 1 < +ny) { h.finishPostseason(); h.advanceTo(`${m.y + 1}-03-31`); }
}
process.exit(0);
