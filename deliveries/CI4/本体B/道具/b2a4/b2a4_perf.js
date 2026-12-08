// CI4 本体B-2a-4 T9（性能）の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §2 T9）。b2a/下書き/b2a_perf.js の time を写し、モードに default（setCi4Mode を呼ばない）を足し、
//  進め方を1シーズン（finishSeason）にした。ゲームのコードは変えない（読むだけ）。書いた時刻はファイルの保存の時刻を見ること。
// node b2a4_perf.js <headlessDir> <default|strict|legacy> <out.json> [--seed 21]
//   ・新しいシーズン（2004 巨人）→ モード（default は何もしない）→ getCi4Mode（modeSeen）→ finishSeason の CPU 時間（process.cpuUsage の user＋system）と実時間。1回ごとに別のプロセス。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], mode = a[1], outF = a[2], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 2 ? a[i + 1] : d; };
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
(async () => {
  if (!['default', 'strict', 'legacy'].includes(mode)) throw new Error('mode');
  const seed = Number(opt('seed', 21));
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true });
  await run(H, 'newSeason', { team: 'G' });
  if (mode !== 'default') await run(H, 'setCi4Mode', { mode });
  const m = await run(H, 'getCi4Mode', {});
  const c0 = process.cpuUsage(), t0 = process.hrtime.bigint(); await run(H, 'finishSeason', {}); const t1 = process.hrtime.bigint(), c1 = process.cpuUsage(c0);
  const g = await run(H, 'getCi4Guard', { mode: 'all' });
  const out = { tool: 'b2a4_perf', hd: path.basename(path.resolve(hd)), mode, modeSeen: m.mode, seed, span: 'season', ms: Number(t1 - t0) / 1e6, cpuMs: (c1.user + c1.system) / 1000, games: g.games, autoN: g.auto && g.auto.n };
  fs.writeFileSync(outF, JSON.stringify(out)); console.log('B2A4_PERF', JSON.stringify(out));
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
