// P6.1 CE-039：1シーズンの時間（単独で計る）・シーズンの終わりのヒープ・セーブの大きさを、legacy と physics-v1 で同じ種・同じ球団・同じ年度で測る
// node --expose-gc p61_perf.js <headless> <mode> <seed> <leagueYear> <out.json> <save.json>
// 時間は process.hrtime（ヘッドレスの中の時計 Date.now はゲームの決まった時刻なので使わない）。シーズンの進め方は bp7_lib.run と同じ（days を指定しないとき：finishSeason）
// ほかの処理と同時に動かすと遅くなる。wrapper（p61_perf.sh）で1本ずつ順に動かす
const path = require('path'), fs = require('fs');
const [hd, mode, seedA, yearA, outF, saveF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const mem = () => { if (global.gc) { global.gc(); global.gc(); } const m = process.memoryUsage(); return { heapMB: +(m.heapUsed / 1048576).toFixed(1), rssMB: +(m.rss / 1048576).toFixed(1) }; };
(async () => {
  const seed = +seedA, leagueYear = +yearA || null;
  const H = new DotHeadless({ seed, quiet: true });
  const args = { team: 'G' }; if (leagueYear) args.leagueYear = leagueYear;
  let r = await H.run({ command: 'newSeason', args }); if (!r.ok) throw new Error('newSeason');
  if (mode !== 'legacy') { r = await H.run({ command: 'setPhysicsMode', args: { mode } }); if (!r.ok) throw new Error('mode'); }
  const m0 = mem();
  const t0 = process.hrtime.bigint();
  r = await H.run({ command: 'finishSeason' }); if (!r.ok) throw new Error('advance ' + JSON.stringify(r).slice(0, 300));
  const sec = Number(process.hrtime.bigint() - t0) / 1e9;
  const m1 = mem();
  r = await H.run({ command: 'exportSave', args: { path: saveF } }); if (!r.ok) throw new Error('exportSave');
  const saveBytes = fs.statSync(saveF).size;
  H._act(); const N = H._N();
  if (!N.S || !(N.S.done > 0)) throw new Error('シーズンが進んでいない');
  const out = { mode, seed, leagueYear, cpus: require('os').cpus().length, load: require('os').loadavg(), sec: +sec.toFixed(1), done: N.S ? N.S.done : null, heap0: m0, heap1: m1, saveBytes };
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
  process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); process.exit(1); });
