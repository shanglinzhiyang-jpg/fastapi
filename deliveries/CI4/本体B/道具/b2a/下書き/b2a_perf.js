// CI4 本体B-2a T12（性能）の道具の下書き（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §4 の T12）。ゲームのコードは変えない（読むだけ）。書いた時刻はファイルの保存の時刻を見ること。
// node b2a_perf.js <headlessDir> time <legacy|strict> <out.json> [--seed 21] [--n 20]
//   ・新しいシーズン（2004 巨人）→ モード → advanceGames n（既定 20 試合）の CPU 時間（process.cpuUsage の user＋system）と実時間。
//     本体A-4 の perf_a4.js と同じ測り方（1回ごとに別のプロセス。列の台本が legacy と strict の順を入れかえて3周回し、3回の中央値の比を出す）。
// node b2a_perf.js <headlessDir> mem <out.json> [--seed 21]
//   ・strict で1シーズン（finishSeason）を進めたあと、ガードの集計のメモリを2つの方法で測り、大きいほうを判定に使う：
//     (a) 集計の写し CI4G_TX.mark()（取り消しの写しと同じ中身：シーズンの合計と最近の試合の集計）を JSON にした大きさ。
//     (b) --expose-gc で、gc → heapUsed → CI4G_API.reset()（集計を空にする）→ gc → heapUsed の差（集計を消して空いたメモリ）。
//   ・ガードのモジュールの WeakMap（試合の入れ物・判断ごとの印）は、試合の入れ物が消えれば消えるので、(b) の中にふくまれない。印の数は試合中だけの物。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], what = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
(async () => {
  const seed = Number(opt('seed', 21)), n = Number(opt('n', 20));
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true });
  await run(H, 'newSeason', { team: 'G' });
  if (what === 'time') {
    const mode = a[2], outF = a[3]; if (!['legacy', 'strict'].includes(mode)) throw new Error('mode');
    if (mode === 'strict') await run(H, 'setCi4Mode', { mode: 'strict' });
    const c0 = process.cpuUsage(), t0 = process.hrtime.bigint(); await run(H, 'advanceGames', { n }); const t1 = process.hrtime.bigint(), c1 = process.cpuUsage(c0);
    const g = await run(H, 'getCi4Guard', { mode: 'all' });
    const out = { hd: path.basename(path.resolve(hd)), what, mode, seed, n, ms: Number(t1 - t0) / 1e6, cpuMs: (c1.user + c1.system) / 1000, games: g.games, autoN: g.auto && g.auto.n };
    fs.writeFileSync(outF, JSON.stringify(out)); console.log('B2A_PERF', JSON.stringify(out));
  } else if (what === 'mem') {
    const outF = a[2]; if (typeof global.gc !== 'function') throw new Error('--expose-gc が要る');
    await run(H, 'setCi4Mode', { mode: 'strict' }); await run(H, 'finishSeason', {});
    const g0 = await run(H, 'getCi4Guard', { mode: 'all' });
    const jsonBytes = Buffer.byteLength(H.ev('JSON.stringify(CI4G_TX.mark())'), 'utf8');
    const heap = () => { global.gc(); global.gc(); return process.memoryUsage().heapUsed; };
    const h0 = heap(); H.ev('CI4G_API.reset()'); const h1 = heap();
    const g1 = await run(H, 'getCi4Guard', { mode: 'all' });
    const MB = x => Math.round(x / 1048576 * 1000) / 1000;
    const out = { hd: path.basename(path.resolve(hd)), what, seed, games: g0.games, autoN: g0.auto && g0.auto.n, jsonMB: MB(jsonBytes), heapFreedMB: MB(Math.max(0, h0 - h1)), heapBeforeMB: MB(h0), heapAfterMB: MB(h1),
      guardMemMB: Math.max(MB(jsonBytes), MB(Math.max(0, h0 - h1))), resetGames: g1.games, note: '判定は jsonMB と heapFreedMB の大きいほう（guardMemMB）' };
    fs.writeFileSync(outF, JSON.stringify(out)); console.log('B2A_MEM', JSON.stringify(out));
  } else throw new Error('time か mem');
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
