// 試行の仕組みだけ（キャンペーンなし）で、(A) 捨てた試行のあとに選んだ種・(B) 写しから戻して1回目に同じ種・(C) 動いている状態でその種、の確定後の状態が同じかを調べる（調べるためだけ）
// 使い方: node trial_leak.js <HD> <save> <K> <nDiscard> <out.json>
const path = require('path'), fs = require('fs'); const [HD, SAVE, K, ND, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => s === undefined ? "undef" : require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => { const res = { K: +K, nDiscard: +ND };
  const adv = async (h, n) => { const r = await h.run({ command: 'advanceExactGames', args: { n } }); if (!r.ok) throw new Error(JSON.stringify(r.error)); };
  const mk = async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); if (+K) await adv(h, +K); return h; };
  const snap = h => { const N = h._N(), t = h.saveText(), j = JSON.parse(t); const st = j.state; const hm = st.__hm; delete st.__hm; const news = st.npb.S.news; st.npb.S.news = []; const sns = st.npb.sns; st.npb.sns = null;
    return { news: N.S.news.slice(0, 10).map(x => x.t), log: N.S.log.slice(-2).map(e => [e.s, e.w, e.l]), rng: h._rngState(), all: sha(t), rest: sha(JSON.stringify(st)), hm: sha(JSON.stringify(hm)), newsSha: sha(JSON.stringify(news)), sns: sha(JSON.stringify(sns)) }; };
  const KEEP = 1001;
  const A = await mk(); A.trialBegin({}); A._trial.dirty = true; for (let i = 0; i < +ND; i++) await A.trialRun({ games: 1, seed: 500 + i }); await A.trialRun({ games: 1, seed: KEEP }); await A.trialCommit({}); res.A = snap(A);
  const B = await mk(); B.trialBegin({}); B._trial.dirty = true; await B.trialRun({ games: 1, seed: KEEP }); await B.trialCommit({}); res.B = snap(B);
  const C = await mk(); C.trialBegin({}); await C.trialRun({ games: 1, seed: KEEP }); await C.trialCommit({}); res.C = snap(C);
  const cmp = (x, y) => Object.fromEntries(['news', 'log', 'rng', 'all', 'rest', 'hm', 'newsSha', 'sns'].map(k => [k, JSON.stringify(x[k]) === JSON.stringify(y[k])]));
  res.same = { A_vs_B: cmp(res.A, res.B), B_vs_C: cmp(res.B, res.C) };
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify(res.same) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
