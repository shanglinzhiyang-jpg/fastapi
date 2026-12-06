// P1 の物理の計算の速さを測る（ゲームは変えない）。node bp1_perf.js <headlessDir> <out.json> [N]
const path = require('path'), fs = require('fs');
const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const outF = process.argv[3], N = +(process.argv[4] || 20000);
(async () => {
  const H = new DotHeadless({ seed: 3, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  const BP = H.ev('BP'), D = BP.U.deg2rad, rng = BP.rng(['perf', 1], 'shadow');
  const balls = []; for (let i = 0; i < N; i++) balls.push([20 + rng() * 30, D(-20 + rng() * 65), D(-50 + rng() * 100), rng() * 2500, (rng() - 0.5) * 1500]);
  const run = (dtAir) => { const t0 = process.hrtime.bigint(); let ev = 0, steps = 0; const ends = {}; for (const b of balls) { const r = BP.fly(BP.launch(b[0], b[1], b[2], { back: b[3], side: b[4] }), BP.PARK_STD, dtAir ? { dtAir } : undefined); ev += r.events.length; steps += r.summary.steps; ends[r.summary.end] = (ends[r.summary.end] || 0) + 1; } const ms = Number(process.hrtime.bigint() - t0) / 1e6; return { n: N, ms: +ms.toFixed(1), usPerBall: +(ms * 1000 / N).toFixed(1), evPerBall: +(ev / N).toFixed(2), stepsPerBall: +(steps / N).toFixed(1), ends }; };
  run(); // 暖機
  const res = { node: process.version, def: run(), fine: run(0.005), mem: Math.round(process.memoryUsage().rss / 1048576) };
  console.log(JSON.stringify(res)); if (outF) fs.writeFileSync(outF, JSON.stringify(res, null, 1));
  process.exit(0);
})();
