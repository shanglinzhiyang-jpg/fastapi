// CI4 本体B-1 の監査（判定に使わない）：確かめの種に使う年でペナントを始められるか。newSeason だけ（試合は進めない）。書いた時刻はファイルの保存の時刻を見ること。
// node year_probe.js <headlessDir> <out.json>
const fs = require('fs'), path = require('path');
const [hd, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
(async () => {
  const R = [];
  for (const [y, cfg] of [[2004, { team: 'G' }], [2011, { team: 'F', leagueYear: 2011 }], [2007, { team: 'G', leagueYear: 2007 }], [2013, { team: 'G', leagueYear: 2013 }], [2007, { team: 'S', leagueYear: 2007 }], [2013, { team: 'E', leagueYear: 2013 }]]) {
    const H = new DotHeadless({ seed: 201, quiet: true }); let ns, err = null;
    try { ns = await H.run({ command: 'newSeason', args: cfg }); } catch (e) { err = String(e && e.message || e).slice(0, 200); }
    let info = null;
    try { const N = H._N(), S = N.S || {}; info = { y: S.y, teams: Object.keys(N.L && N.L.teams || {}).length, me: N.me && N.me.team, players: Object.keys(N.L && N.L.players || {}).length, games: S.sched ? S.sched.length : null }; } catch (e) { info = { err: String(e.message).slice(0, 120) }; }
    const row = { y, cfg, ok: ns ? ns.ok !== false : false, error: ns && ns.ok === false ? ns.error : err, info }; R.push(row); console.log(JSON.stringify(row).slice(0, 400));
  }
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('YEAR_PROBE_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
