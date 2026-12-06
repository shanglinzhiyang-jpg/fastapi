// P6：BP-136（1試合・1日の所要時間。1シーズンは bp7_batch.js の perf_* の sec）・BP-138 の速さの側（記録を切ったとき）
// node bp7_perf.js <headless> <out.json> [reps=6]
// ほかの試験と同時に動いていると遅くなる。数字は「この機械・このときの値」（基準なし・記録）
const path = require('path'), fs = require('fs');
const [hd, outF, repA] = process.argv.slice(2); const REP = +repA || 6;
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? +(b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2).toFixed(1) : null; };
(async () => {
  const out = { reps: REP, cpus: require('os').cpus().length, load: require('os').loadavg(), rows: [] };
  for (const [mode, trace] of [['legacy', null], ['shadow', true], ['physics-v1', true], ['physics-v1', false]]) {
    const H = new DotHeadless({ seed: 81, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
    if (mode !== 'legacy') { const r = await H.run({ command: 'setPhysicsMode', args: { mode } }); if (!r.ok) throw new Error('mode'); }
    if (trace === false) await H.run({ command: 'setPhysicsTrace', args: { on: false } });
    await H.run({ command: 'advanceGames', args: { n: 1 } }); // 1日目（準備の読みこみ）を外す
    const day = [], game = [];
    for (let i = 0; i < REP; i++) { let t = process.hrtime.bigint(); let r = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (!r.ok) throw new Error('day'); day.push(Number(process.hrtime.bigint() - t) / 1e6);
      t = process.hrtime.bigint(); r = await H.run({ command: 'advanceExactGames', args: { n: 1 } }); if (!r.ok) throw new Error('game ' + JSON.stringify(r.error)); game.push(Number(process.hrtime.bigint() - t) / 1e6); }
    const row = { mode, trace, dayMs: med(day), gameMs: med(game), dayAll: day.map(x => +x.toFixed(0)), gameAll: game.map(x => +x.toFixed(0)) };
    out.rows.push(row); console.log(JSON.stringify(row));
  }
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
