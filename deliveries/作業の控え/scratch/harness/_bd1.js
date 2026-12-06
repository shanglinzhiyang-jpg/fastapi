const path = require('path');
const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: 7, quiet: true });
  let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); console.log('new', r.ok !== false);
  r = await H.run({ command: 'advanceGames', args: { n: 30 } }); console.log('adv', r.ok !== false, r.error && r.error.message);
  const N = H._N(), B = N.bd; console.log('bd', !!B, B && Object.keys(B.P).length, B && B.ev.length, 'runs', B && B.runs, 'y', B && B.y);
  const T = N.L.teams.G; const ids = [...T.bat.slice(0, 3), ...T.pit.slice(0, 3)];
  for (const id of ids) { const x = H.ev('bdPlayer')(N, id, { days: 5 }); console.log(JSON.stringify({ n: x.name, pos: x.pos, cond: x.condition, top: x.topPart, fat: x.fatigue, form: x.form, season: x.season, days: x.recentDays.slice(0, 4).map(d => [d.day, d.condition, d.topPart, d.topPartValue, d.played]), games: x.recentGames.slice(0, 3) })); }
  const rec = B.P[T.bat[0]]; console.log('log days', rec.log.map(e => e[0]).slice(-8).join(','));
  console.log('ev', JSON.stringify(B.ev.slice(0, 6)));
  const sz = JSON.stringify(B).length; console.log('size', sz, 'N size', JSON.stringify(N).length);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
