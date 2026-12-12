// 試し（trialRun）を何回か回してから同じ種で確定すると、記事が変わるかを調べる（調べるためだけ）。
// 引数：HD SAVE DIR CKP OUT。C の 1・2 試合目を種どおりに作りなおし、3 試合目を A（1回だけ）・B（ほかの種を5回のあと）・R（作りなおしの確定）で比べる
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); const C2 = { ...C, settings: { backup: C.settings.backup } }; h._cmpSettingsApply(C2);
  const one = async (seed, others, commitTry) => { h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); if (!commitTry) for (const s of others) await h.trialRun({ games: 1, seed: s }); await h.trialRun({ games: 1, seed }); if (commitTry) for (const s of others) await h.trialRun({ games: 1, seed: s }); h._cmpBuf = null; const c = await h.trialCommit(commitTry ? { try: 1 } : {}); return c; };
  for (const g of C.ledger.slice(0, 2)) await one(g.seed, [], false);
  const S0 = h._snapAll(); const g3 = C.ledger[2];
  const fp = () => { const G = h.G; const hm = h.ev('hmSnap')(G.state); const vol = h.ev('hmVolatile')(); const o = {}; for (const k of Object.keys(hm.data || {})) { try { o['hm.' + k] = sha(JSON.stringify(hm.data[k], (kk, v) => v instanceof Map ? [...v] : v instanceof Set ? [...v] : typeof v === 'function' ? 'fn:' + String(v).slice(0, 80) : v)); } catch (e) { o['hm.' + k] = 'ERR'; } } for (const k of Object.keys(vol || {})) { try { o['vol.' + k] = sha(JSON.stringify(vol[k], (kk, v) => v instanceof Map ? [...v] : typeof v === 'function' ? 'fn' : v)); } catch (e) { o['vol.' + k] = 'ERR'; } } o.state = sha(JSON.stringify(G.state)); return o; };
  const news = () => h._N().S.news.slice(0, 8).map(x => x.t);
  const res = {};
  // A：1回だけ
  const ca = await one(g3.seed, [], false); res.A = { news: news(), sig: sha(h._cmpStateText()), commit: ca.rebuilt };
  // 写しのもれ：試しの前と、ほかの種で試して戻したあとの指紋
  h._restoreAll(S0); const f0 = fp(); h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); const f0b = fp(); await h.trialRun({ games: 1, seed: 11 }); h._trialReset(); const f1 = fp(); h._cmpBuf = null; h.trialEnd();
  res.leak = Object.keys({ ...f0b, ...f1 }).filter(k => f0b[k] !== f1[k]); res.leakBeginVsBase = Object.keys({ ...f0, ...f0b }).filter(k => f0[k] !== f0b[k]);
  // B：ほかの種を5回のあとで同じ種
  h._restoreAll(S0); const cb = await one(g3.seed, [11, 22, 33, 44, 55], false); res.B = { news: news(), sig: sha(h._cmpStateText()), rebuilt: cb.rebuilt };
  // R：1回目に同じ種、ほかの種のあと try:1 で作りなおして確定
  h._restoreAll(S0); const cr = await one(g3.seed, [11, 22, 33], true); res.R = { news: news(), sig: sha(h._cmpStateText()), rebuilt: cr.rebuilt };
  const f = `${CKP}_state-0003.json.gz`; if (fs.existsSync(f)) { const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(f))); res.orig = { news: ck.state.npb.S.news.slice(0, 8).map(x => x.t) }; }
  res.same = { AB: JSON.stringify(res.A.news) === JSON.stringify(res.B.news), AR: JSON.stringify(res.A.news) === JSON.stringify(res.R.news), Aorig: res.orig ? JSON.stringify(res.A.news) === JSON.stringify(res.orig.news) : null, Borig: res.orig ? JSON.stringify(res.B.news) === JSON.stringify(res.orig.news) : null, Rorig: res.orig ? JSON.stringify(res.R.news) === JSON.stringify(res.orig.news) : null };
  res.g3 = { seed: g3.seed, try: g3.try, tried: g3.tried, rebuilt: g3.rebuilt };
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify({ same: res.same, leak: res.leak, leakBeginVsBase: res.leakBeginVsBase, g3: res.g3 }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
