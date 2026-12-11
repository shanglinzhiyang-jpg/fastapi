// 診断（M4）：読みこんだ直後から、試行（30回）→確定→もう1回の試行（30回）→中止 のあとに生きている割り当ての場所（サンプリングのヒーププロファイラ）
// node --expose-gc prof2.js <HD> <save> <out.txt>
const path = require('path'), fs = require('fs'), inspector = require('inspector');
const [HD, SAVE, OUT] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); H.loadSave(SAVE); const MB = b => (b / 1048576).toFixed(1);
const ses = new inspector.Session(); ses.connect(); const post = (m, p) => new Promise((ok, ng) => ses.post(m, p || {}, (e, r) => e ? ng(e) : ok(r)));
(async () => { global.gc(); global.gc(); const h0 = process.memoryUsage().heapUsed;
  await post('HeapProfiler.enable'); await post('HeapProfiler.startSampling', { samplingInterval: 16384 });
  await H.run({ command: 'trialBegin' }); for (let i = 0; i < 30; i++) await H.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); await H.run({ command: 'trialCommit', args: { try: 3 } });
  await H.run({ command: 'trialBegin' }); for (let i = 0; i < 30; i++) await H.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); await H.run({ command: 'trialEnd' });
  global.gc(); global.gc(); const h1 = process.memoryUsage().heapUsed;
  const { profile } = await post('HeapProfiler.getSamplingProfile'); await post('HeapProfiler.stopSampling');
  const agg = new Map(), stk = new Map();
  const walk = (n, chain) => { const cf = n.callFrame, name = `${cf.functionName || '(anon)'} ${path.basename(cf.url || '')}:${cf.lineNumber + 1}`; const ch = [...chain, name];
    if (n.selfSize) { agg.set(name, (agg.get(name) || 0) + n.selfSize); const key = ch.slice(-7).join(' < '); stk.set(key, (stk.get(key) || 0) + n.selfSize); } for (const c of n.children || []) walk(c, ch); };
  walk(profile.head, []); const total = [...agg.values()].reduce((a, b) => a + b, 0);
  const top = [...agg].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => `${MB(v)}MB ${k}`), tops = [...stk].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `${MB(v)}MB ${k}`);
  fs.writeFileSync(OUT, [`heap after load+gc ${MB(h0)}MB → after trials+gc ${MB(h1)}MB (+${MB(h1 - h0)}). live sampled allocations made after load: ${MB(total)}MB`, ...top, '--- stacks', ...tops].join('\n')); process.exit(0); })();
