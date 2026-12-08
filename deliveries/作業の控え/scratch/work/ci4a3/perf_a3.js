// CI4 本体A-3 の A3-T10：2004 巨人 種 21 の 20 試合（advanceGames n 20）の時間。node perf_a3.js <headlessDir> <legacy|shadow> <out.json>
// 時間は Node の process.hrtime（ゲームの時計は使わない）。1回ごとに別のプロセスで回す（列の台本が 152v と 152w を交互に回す）。書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'); const [hd, mode, outF] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = (H, c, a) => H.run({ command: c, args: a || {} });
(async () => { const H = new DotHeadless({ seed: 21, quiet: true }); const ns = await run(H, 'newSeason', { team: 'G' }); if (ns.ok === false) throw new Error('newSeason');
  if (mode === 'shadow') { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('mode'); }
  const t0 = process.hrtime.bigint(); const r = await run(H, 'advanceGames', { n: 20 }); const t1 = process.hrtime.bigint();
  const f = await run(H, 'getCi4Shadow', { limit: 1 }); const out = { hd: path.basename(path.resolve(hd)), mode, ms: Number(t1 - t0) / 1e6, ok: r.ok !== false, n: f.ok ? f.summary.n : null, rebuilt: f.ok && f.summary.coverage ? f.summary.coverage.rebuilt : null };
  fs.writeFileSync(outF, JSON.stringify(out)); console.log('PERF', JSON.stringify(out)); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
