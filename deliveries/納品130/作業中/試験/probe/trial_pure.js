// 試行の仕組み（trialBegin/trialRun/trialCommit。キャンペーンなし）で1試合を確定したあと、「続けた」と「読みなおした」で同じかを調べる（調べるためだけ）
// 使い方: node trial_pure.js <HD> <save> <K> <out.json>
const path = require('path'), fs = require('fs'); const [HD, SAVE, K, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => { const res = { K: +K };
  const mk = async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); if (+K) await adv(h, +K); return h; };
  const adv = async (h, n) => { const r = await h.run({ command: 'advanceExactGames', args: { n } }); if (!r.ok) throw new Error(JSON.stringify(r.error)); };
  const snap = h => { const N = h._N(), t = h.saveText(); return { news: N.S.news.slice(0, 10).map(x => x.t), log: N.S.log.slice(-3).map(e => [e.s, e.w, e.l]), rng: h._rngState(), all: sha(t) }; };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b); const cmp = (x, y) => ({ news: eq(x.news, y.news), game: eq(x.log, y.log) && x.rng === y.rng, all: x.all === y.all });
  const variants = {
    v1_try1: async h => { h.trialBegin({}); await h.trialRun({ games: 1, seed: 11 }); await h.trialCommit({}); },
    v2_try2: async h => { h.trialBegin({}); await h.trialRun({ games: 1, seed: 10 }); await h.trialRun({ games: 1, seed: 11 }); await h.trialCommit({}); },
    v3_rebuild: async h => { h.trialBegin({}); await h.trialRun({ games: 1, seed: 11 }); await h.trialRun({ games: 1, seed: 10 }); await h.trialCommit({ try: 1 }); },
    v4_begin_only: async h => { h.trialBegin({}); h.trialEnd ? h.trialEnd({}) : null; await adv(h, 1); },
  };
  for (const [name, fn] of Object.entries(variants)) { try {
    const tmp = path.join(path.dirname(OUT), `trial_pure_${name}.json`);
    const h1 = await mk(); await fn(h1); h1.exportSave(tmp); const mid = snap(h1); await adv(h1, 1); const cont = snap(h1);
    const h2 = new DotHeadless({ seed: 1, quiet: true }); h2.loadSave(tmp); await adv(h2, 1); const reload = snap(h2);
    res[name] = { mid: mid.all, midLog: mid.log, cont_vs_reload: cmp(cont, reload) }; process.stdout.write(name + ' ' + JSON.stringify(res[name].cont_vs_reload) + '\n');
  } catch (e) { res[name] = { err: String(e && e.message || e).slice(0, 300) }; process.stdout.write(name + ' ERR ' + res[name].err + '\n'); } }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
