// 修正29の FT-04 と同じ（阪神・自動休養 auto・90試合）を、種を変えて流し、捕手ごとの先発試合数を出す（納品70で、FT-04 の不合格を調べるのに使った）
// node ft04_seeds.js <headlessDir> <seed> [team]   例：for s in $(seq 1 30); do node ft04_seeds.js ../headless 7; done
const path = require('path'); const [hd, seed, team] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: +seed, quiet: true }); await H.run({ command: 'newSeason', args: { team: team || 'T' } }); const N = H._N(); H.ev('tmCfg')(N).rest = 'auto';
  await H.run({ command: 'advanceGames', args: { n: 90 } }); const S = H._N().S, T0 = H._N().L.teams[team || 'T'], ld = S.tm.load;
  const cs = T0.bat.map(id => H._N().L.players[id]).filter(p => p && p.pos === 'C').map(p => ({ n: p.n, st: +(ld[p.id] && ld[p.id].st || 0) })).sort((a, b) => b.st - a.st);
  console.log(JSON.stringify({ hd: path.basename(hd), seed: +seed, team: team || 'T', games: S.done, cs: cs.slice(0, 3) })); process.exit(0);
})();
