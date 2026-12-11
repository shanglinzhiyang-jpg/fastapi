// 再試行で残るメモリの割り当て場所（サンプリングのヒーププロファイラ。生きている割り当てだけが出る）
const path = require('path'), fs = require('fs'), inspector = require('inspector');
const [HD, SAVE, NSTR, OUT] = process.argv.slice(2); const NREP = Number(NSTR || 30);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); H.loadSave(SAVE);
const ses = new inspector.Session(); ses.connect(); const post = (m, p) => new Promise((ok, ng) => ses.post(m, p || {}, (e, r) => e ? ng(e) : ok(r)));
(async () => {
  const snap = H._snapAll(); for (let i = 0; i < 3; i++) { H.advanceExactGames(1); H._restoreAll(snap); }
  global.gc(); global.gc();
  await post('HeapProfiler.enable'); await post('HeapProfiler.startSampling', { samplingInterval: 16384 });
  for (let i = 0; i < NREP; i++) { H.advanceExactGames(1); H._restoreAll(snap); }
  global.gc(); global.gc();
  const { profile } = await post('HeapProfiler.getSamplingProfile'); await post('HeapProfiler.stopSampling');
  const agg = new Map(), stk = new Map();
  const walk = (n, chain) => { const cf = n.callFrame, name = `${cf.functionName || '(anon)'} ${path.basename(cf.url || '')}:${cf.lineNumber + 1}`; const ch = [...chain, name];
    if (n.selfSize) { agg.set(name, (agg.get(name) || 0) + n.selfSize); const key = ch.slice(-6).join(' < '); stk.set(key, (stk.get(key) || 0) + n.selfSize); }
    for (const c of n.children || []) walk(c, ch); };
  walk(profile.head, []);
  const top = [...agg].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => `${(v / 1048576).toFixed(1)}MB ${k}`);
  const tops = [...stk].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${(v / 1048576).toFixed(1)}MB ${k}`);
  const total = [...agg.values()].reduce((a, b) => a + b, 0);
  fs.writeFileSync(OUT, [`total live sampled ${(total / 1048576).toFixed(1)}MB after ${NREP} retries`, ...top, '--- stacks', ...tops].join('\n'));
  process.exit(0);
})();
