// 修正51-2 F512-T4 の道具の調べ（読むだけ）：newSeason のあと、N.S・S.done・S.N と advanceGames の戻り値を見る。
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 21, quiet: true }); const r0 = await H.run({ command: 'newSeason', args: { team: 'G' } });
  const N = H._N(), S = N.S; console.log('newSeason', JSON.stringify(r0).slice(0, 200)); console.log('S?', !!S, 'done', S && S.done, 'N', S && S.N, 'keys', S && Object.keys(S).slice(0, 30).join(','));
  let pairs = null; try { pairs = H.ev('p5Pairs')(N, S, S.done); } catch (e) { pairs = 'ERR ' + e.message; } console.log('pairs', JSON.stringify(pairs).slice(0, 200));
  const r = await H.run({ command: 'advanceGames', args: { n: 1 } }); console.log('adv', JSON.stringify(r).slice(0, 300)); const S2 = H._N().S; console.log('after done', S2 && S2.done);
  process.exit(0); })().catch(e => { console.error('ERR', e.stack); process.exit(1); });
