// キャンペーン・試行の仕組みを使わない、ふつうのヘッドレスの進め方だけで、記事の文が「続けた」「同じプロセスで読みなおした」「別のプロセスで読みなおした」で同じかを調べる（調べるためだけ）
// 使い方: node news_pure.js <HD> <save> <K（先に進める試合の数）> <out.json>
const path = require('path'), fs = require('fs'), os = require('os'); const [HD, SAVE, K, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => { const tmp = path.join(path.dirname(OUT), 'news_pure_mid.json'); const res = { K: +K };
  const mk = () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); return h; };
  const adv = async (h, n) => { const r = await h.run({ command: 'advanceExactGames', args: { n } }); if (!r.ok) throw new Error(JSON.stringify(r.error)); };
  const snap = h => { const N = h._N(), t = h.saveText(), j = JSON.parse(t); const st = j.state; const noNews = JSON.parse(t).state; noNews.npb.S.news = []; noNews.npb.sns = null; if (noNews.npb.tm && noNews.npb.tm.biz) noNews.npb.tm.biz = null; delete noNews.__hm;
    return { news: N.S.news.slice(0, 10).map(x => x.t), log: N.S.log.slice(-3).map(e => [e.s, e.w, e.l]), rng: h._rngState(), all: sha(t), noNewsSnsBizHm: sha(JSON.stringify(noNews)) }; };
  // 先に K 試合
  const h1 = mk(); await adv(h1, +K); h1.exportSave(tmp); const mid1 = sha(h1.saveText());
  // (a) そのまま続ける
  await adv(h1, 1); res.cont = snap(h1);
  // (b) 同じプロセス・同じ実体で、書き出したセーブを読みなおして続ける
  const h2 = mk(); await adv(h2, +K); res.mid_same = sha(h2.saveText()) === mid1; h2.loadSave(tmp); await adv(h2, 1); res.sameProc = snap(h2);
  // (c) 新しい実体で読みこんで続ける（別のプロセスと同じ：エンジンの中の記憶は空）
  const h3 = new DotHeadless({ seed: 1, quiet: true }); h3.loadSave(tmp); await adv(h3, 1); res.newProc = snap(h3);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b); const cmp = (x, y) => ({ news: eq(x.news, y.news), game: eq(x.log, y.log) && x.rng === y.rng, all: x.all === y.all, noNewsSnsBizHm: x.noNewsSnsBizHm === y.noNewsSnsBizHm });
  res.same = { cont_vs_sameProc: cmp(res.cont, res.sameProc), cont_vs_newProc: cmp(res.cont, res.newProc), sameProc_vs_newProc: cmp(res.sameProc, res.newProc) };
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify({ mid_same: res.mid_same, ...res.same }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
