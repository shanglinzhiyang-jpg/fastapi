// 試行の仕組みを使わないふつうの進め方（advanceExactGames）で、そのまま進めたときと、セーブして読みなおしてから進めたときで記事が変わるか（調べるためだけ）
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const C2 = { ...C, settings: { backup: C.settings.backup } }; const CC0 = h._cmpCC;
  const one = async seed => { h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed }); h._cmpBuf = null; return h.trialCommit({}); };
  const g3 = C.ledger[2]; const news = () => h._N().S.news.slice(0, 8).map(x => x.t); const res = {};
  const fresh = async () => { h._camp = C; h._cmpCC = CC0; h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) await one(g.seed); h._camp = null; };
  const adv = async () => { h.w.__rng.setState(h.ev('lvMix')(g3.seed >>> 0, 7)); const r = await h.run({ command: 'advanceExactGames', args: { n: 1 } }); if (!r.ok) throw new Error(JSON.stringify(r.error)); return { news: news(), log: h._N().S.log.slice(-1).map(e => [e.s, e.w, e.l]), rng: h._rngState() }; };
  await fresh(); res.cont = await adv();
  await fresh(); h._cmpLoadStateText(h._cmpStateText()); res.saveLoad = await adv();
  const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${CKP}_state-0003.json.gz`))); res.orig = ck.state.npb.S.news.slice(0, 8).map(x => x.t);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  res.same = { newsContVsSaveLoad: eq(res.cont.news, res.saveLoad.news), gameContVsSaveLoad: eq(res.cont.log, res.saveLoad.log) && res.cont.rng === res.saveLoad.rng, saveLoad_eq_orig: eq(res.saveLoad.news, res.orig), cont_eq_orig: eq(res.cont.news, res.orig) };
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify(res.same) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
