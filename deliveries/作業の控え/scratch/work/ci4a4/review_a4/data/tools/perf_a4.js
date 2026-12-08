// CI4 本体A-4 の A4-T10（ヘッドレス）：2004 巨人 種 21 の 20 試合（advanceGames n 20）の CPU 時間と実時間。node perf_a4.js <headlessDir> <legacy|shadow> <out.json>
// 計画 deliveries/CI4/本体A-4/CI4_BODY_A4_PLAN.md §5（審査 A3-T12 の L5 を受けて、判定は CPU 時間〔process.cpuUsage の user＋system〕の5回の中央）。
// perf_a3.js に CPU 時間と、要約の timeUs（1球の計算の時間）を足した物。1回ごとに別のプロセスで回す（列の台本が前の版とこの版を交互に回す）。書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'); const [hd, mode, outF] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = (H, c, a) => H.run({ command: c, args: a || {} });
(async () => { const H = new DotHeadless({ seed: 21, quiet: true }); const ns = await run(H, 'newSeason', { team: 'G' }); if (ns.ok === false) throw new Error('newSeason');
  if (mode === 'shadow') { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('mode'); }
  const c0 = process.cpuUsage(), t0 = process.hrtime.bigint(); const r = await run(H, 'advanceGames', { n: 20 }); const t1 = process.hrtime.bigint(), c1 = process.cpuUsage(c0);
  const f = await run(H, 'getCi4Shadow', { limit: 1 }); const sm = f.ok ? f.summary : null;
  const out = { hd: path.basename(path.resolve(hd)), mode, ms: Number(t1 - t0) / 1e6, cpuMs: (c1.user + c1.system) / 1000, userMs: c1.user / 1000, sysMs: c1.system / 1000, ok: r.ok !== false,
    n: sm ? sm.n : null, rebuilt: sm && sm.coverage ? sm.coverage.rebuilt : null, timeUs: sm ? sm.timeUs || null : null };
  fs.writeFileSync(outF, JSON.stringify(out)); console.log('PERF', JSON.stringify(out)); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
