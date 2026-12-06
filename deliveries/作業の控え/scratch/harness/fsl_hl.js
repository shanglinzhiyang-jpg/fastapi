// 修正45：一軍のリーグ全体の成績が、二軍の直しのあとも同じくらいか（ヘッドレス）。node fsl_hl.js <headless> <seed> <team> [leagueYear]
const path = require('path');
const [dir, seed, team, ly] = process.argv.slice(2);
(async () => {
  const D = require(path.resolve(dir) + '/headless-api.js').DotHeadless, H = new D({ seed: +seed, quiet: true });
  const a = { team }; if (ly) a.leagueYear = +ly; await H.run({ command: 'newSeason', args: a }); await H.run({ command: 'finishSeason' });
  const N = H._N(), S = N.S; const teams = Object.keys(N.L.teams); const out = {};
  for (const t of teams) { const r = await H.run({ command: 'getTeamStats', args: { team: t } }); out[t] = r && r.ok ? r : { err: String(r && r.error).slice(0, 80) }; }
  console.log(JSON.stringify({ done: S.done, teams: out }).slice(0, 200000));
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
