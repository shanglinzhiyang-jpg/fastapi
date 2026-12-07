// CI4 第2段.1 D-T8：1日の処理の時間を測る（計画 work/ci4e/CI4_S2_PLAN.md の D-T8）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_t8.js <headlessDir> <out.json> [--games 6] [--seed 31] [--team G]
//   新しいシーズン（自分の球団）を作り、自分の球団の試合を games 日進める時間を外の時計（process.hrtime）で測る。自分の球団の試合は、1035 の detail が真になり、深い検査の包みが働く。
//   読むだけ。ゲームの中の乱数・時計にはさわらない（時間は外で測る）。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; };
const games = +(opt('games') || 6), seed = +(opt('seed') || 31), team = opt('team') || 'G';
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed, quiet: true });
  const r0 = await H.run({ command: 'newSeason', args: { team } }); if (r0.ok === false) throw new Error('newSeason ' + JSON.stringify(r0.error));
  if (global.gc) global.gc();
  const t0 = process.hrtime.bigint(); const r = await H.run({ command: 'advanceGames', args: { n: games } }); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  if (r.ok === false) throw new Error('advanceGames ' + JSON.stringify(r.error));
  let deep = null; try { deep = H.ev('typeof ci4DeepCtl === "function" ? ci4DeepCtl({}) : null'); } catch (e) { deep = null; }
  const out = { hd: path.basename(path.resolve(hd)), games, seed, team, ms, msPerDay: ms / games, deep };
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log('T8', JSON.stringify(out)); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
