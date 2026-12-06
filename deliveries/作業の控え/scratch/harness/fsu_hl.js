// 修正45：二軍の投手の登板数・投球回（ヘッドレス）。node fsu_hl.js <headless> <out.json> [seed] [team] [year]
const path = require('path'), fs = require('fs');
const [dir, outF, seed = 45, team = 'S', year] = process.argv.slice(2);
(async () => {
  const D = require(path.resolve(dir) + '/headless-api.js').DotHeadless, H = new D({ seed: +seed, quiet: true });
  const args = { team }; if (year) args.leagueYear = +year;
  const r = await H.run({ command: 'newSeason', args }); if (!r.ok) { console.log('newSeason fail', JSON.stringify(r).slice(0, 300)); process.exit(1); }
  let N = H._N();
  const fin = await H.run({ command: 'finishSeason' }); if (!fin.ok) console.log('finish fail', JSON.stringify(fin).slice(0, 300));
  N = H._N(); const S = N.S;
  function num(v) { v = Number(v); return Number.isFinite(v) ? v : 0; }
  const F = S.farm || {}, rows = [];
  for (const [id, f] of Object.entries(F)) { if (!f || !f.p || !num(f.p[0])) continue; const p = N.L.players[id] || {}; const q = f.p; rows.push({ id, n: p.n, team: p.team, role: p.role, g: num(q[0]), gs: num(q[1]), rel: num(q[0]) - num(q[1]), ip: +(num(q[5]) / 3).toFixed(1), w: num(q[2]), l: num(q[3]), sv: num(q[4]), hld: num(q[10]), np: num(q[17]) }); }
  const teamGames = S.fst ? Object.fromEntries(Object.entries(S.fst).map(([t, a]) => [t, a[0] + a[1] + a[2]])) : {};
  const by = k => rows.slice().sort((a, b) => b[k] - a[k]).slice(0, 8);
  const sum = { done: S.done, N: S.N, farmGames: teamGames, pitchers: rows.length, maxG: by('g'), maxIP: by('ip'), maxGS: by('gs'), startersInRelief: rows.filter(x => x.gs >= 10 && x.rel >= 5).length, swingWorst: rows.filter(x => x.gs >= 10).sort((a, b) => b.rel - a.rel).slice(0, 5), ip150: rows.filter(x => x.ip >= 150).length, ip130: rows.filter(x => x.ip >= 130).length, g60: rows.filter(x => x.g >= 60).length, g50: rows.filter(x => x.g >= 50).length, dec30: rows.filter(x => x.w + x.l >= 25).length };
  fs.writeFileSync(outF, JSON.stringify({ sum, rows }, null, 1));
  console.log(JSON.stringify(sum, null, 0).slice(0, 4000)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
