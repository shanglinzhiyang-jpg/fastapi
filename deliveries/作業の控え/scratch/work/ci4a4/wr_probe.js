// 道具の確かめ：エンジンの中の WeakRef が gc() で空になるか（入れ物でないただの物で）
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 31, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  H.ev('(function(){ window.__PW = new WeakRef({ big: new Array(1000).fill(1) }); })()');
  const tick = () => new Promise(r => setImmediate(r)); await tick(); global.gc(); await tick(); global.gc(); await tick();
  console.log('plain object alive after gc:', H.ev('window.__PW.deref() ? 1 : 0'));
  // 1035 の入れ物を持ちそうな所：window の上の名前で、最後の試合の入れ物を指すもの
  await H.run({ command: 'advanceGames', args: { n: 1 } });
  H.ev(`(function(){ const lc = leadCommit; })()`);
  process.exit(0); })();
