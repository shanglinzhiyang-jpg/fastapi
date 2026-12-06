// 修正版 S3 の E-3（ヘッドレスの時間）：S3 の版（hdA）が S2 の版（hdB）の ±5% 以内（計画 E-3 の基準のまま）。2026-12-06 17:20、最終の版の試験の前に書いた。
// node s3_e3.js <hdA headless146> <hdB headless142> <out.json> [pairs=5] [games=30] [modes=legacy,physics-v1]
// ・1回ずつ別のプロセス（node s3_e3.js one <hd> <mode> <games> <seed>）で、新しいシーズン → モード → advanceGames 30（自分の球団の30試合＝およそ30日）にかかった時間を測る。
// ・この機械はほかの重い試験と共用なので、壁の時計の時間は他の試験の影響を受ける。判定は、そのプロセスが使った CPU の時間（user＋system）の中央値の比で行い、
//   壁の時計の時間も記録する（測り方は試験の前に決めた。報告に書く）。A・B を交互に（A B B A …）走らせて、時間の流れによるかたよりを減らす。
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
if (process.argv[2] === 'one') {
  const [, , , hd, mode, gamesA, seedA] = process.argv; const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  (async () => { const H = new DotHeadless({ seed: +seedA || 41, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); if (mode !== 'legacy') await H.run({ command: 'setPhysicsMode', args: { mode } });
    const c0 = process.cpuUsage(), t0 = process.hrtime.bigint(); const r = await H.run({ command: 'advanceGames', args: { n: +gamesA } }); const t1 = process.hrtime.bigint(), c1 = process.cpuUsage(c0);
    process.stdout.write(JSON.stringify({ ok: r.ok !== false, err: r.error || null, wallMs: Number(t1 - t0) / 1e6, cpuMs: (c1.user + c1.system) / 1000, day: H.G.state.day }) + '\n'); process.exit(0); })().catch(e => { process.stdout.write(JSON.stringify({ ok: false, err: String(e && e.stack || e).slice(0, 300) }) + '\n'); process.exit(1); });
} else {
  const [hA, hB, outF, pairsA, gamesA, modesA] = process.argv.slice(2), P = +(pairsA || 5), GM = +(gamesA || 30), MODES = (modesA || 'legacy,physics-v1').split(',');
  const R = { hA: path.basename(hA), hB: path.basename(hB), pairs: P, games: GM, runs: {}, checks: [] };
  const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  const one = (hd, mode) => { const r = spawnSync(process.execPath, [__filename, 'one', hd, mode, String(GM), '41'], { encoding: 'utf8', maxBuffer: 1 << 24 }); try { return JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch (e) { return { ok: false, err: String(r.stderr).slice(0, 300) }; } };
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
  for (const M of MODES) { const A = [], B = []; for (let i = 0; i < P; i++) { const order = i % 2 ? [['B', hB], ['A', hA]] : [['A', hA], ['B', hB]];
      for (const [k, hd] of order) { const x = one(hd, M); (k === 'A' ? A : B).push(x); console.log(M, k, i, JSON.stringify(x)); R.runs[M] = { A, B }; put(); } }
    const ok = [...A, ...B].every(x => x.ok), cA = med(A.map(x => x.cpuMs)), cB = med(B.map(x => x.cpuMs)), wA = med(A.map(x => x.wallMs)), wB = med(B.map(x => x.wallMs)), day = [...new Set([...A, ...B].map(x => x.day))];
    const ratio = cA / cB, st = ok && day.length === 1 && Math.abs(ratio - 1) <= 0.05 ? 'PASS' : 'FAIL';
    const v = { cpuMedMs: { A: +cA.toFixed(0), B: +cB.toFixed(0) }, cpuRatio: +ratio.toFixed(4), wallMedMs: { A: +wA.toFixed(0), B: +wB.toFixed(0) }, wallRatio: +(wA / wB).toFixed(4), sameDay: day, allOk: ok };
    R.checks.push({ id: `E-3[${M}]`, d: `ヘッドレス：新しいシーズン → advanceGames ${GM} の時間。S3 の版（${R.hA}）の CPU の時間の中央値が S2 の版（${R.hB}）の ±5% 以内（${P} 回ずつ、交互に。壁の時計の時間も記録）`, st, v }); console.log(st, `E-3[${M}]`, JSON.stringify(v)); put(); }
  const f = R.checks.filter(x => x.st === 'FAIL').length; console.log(`SUMMARY pass ${R.checks.length - f} fail ${f}`); put(); process.exit(0);
}
