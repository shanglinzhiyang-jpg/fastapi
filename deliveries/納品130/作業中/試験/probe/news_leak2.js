// news_leak の続き：どの戻し方で記事が変わるか（KA_RECENT の関数の戻し・状態の JSON の作りなおし）を分けて調べる（調べるためだけ）
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); const C2 = { ...C, settings: { backup: C.settings.backup } }; h._cmpSettingsApply(C2);
  const one = async seed => { h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed }); h._cmpBuf = null; return h.trialCommit({}); };
  for (const g of C.ledger.slice(0, 2)) await one(g.seed);
  const S0 = h._snapAll(); const g3 = C.ledger[2]; const news = () => h._N().S.news.slice(0, 8).map(x => x.t); const res = {};
  const info = h.ev('(function(){ const L = KA_RECENT; let fn = 0, nop = 0, str = 0; for (const x of L) { if (typeof x === "function") { fn++; if (!hmFnMap().f2p.get(x)) nop++; } else str++; } return { len: L.length, fn, fnNoPath: nop, str }; })')();
  res.kaRecent = info;
  const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${CKP}_state-0003.json.gz`))); res.orig = ck.state.npb.S.news.slice(0, 8).map(x => x.t);
  // K：KA_RECENT だけ戻しの形（hmFnEnc → hmFnDec）を通す
  h._restoreAll(S0); h.ev('(function(){ const v = KA_RECENT.map(hmFnEnc); KA_RECENT.length = 0; for (const x of v) KA_RECENT.push(hmFnDec(x)); })')(); await one(g3.seed); res.K = news();
  // J：状態だけ JSON で作りなおす（記憶はそのまま）
  h._restoreAll(S0); { const raw = h.ev('(function(){ return KA_RECENT.slice(); })')(); h.G.state = JSON.parse(JSON.stringify(h.G.state)); h._syncEngineRefs(); h.ev('(function(a){ KA_RECENT.length = 0; for (const x of a) KA_RECENT.push(x); })')(raw); } await one(g3.seed); res.J = news();
  // 0：何もしない（作りなおしと同じ）
  h._restoreAll(S0); await one(g3.seed); res.Z = news();
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  res.same = { K_orig: eq(res.K, res.orig), J_orig: eq(res.J, res.orig), Z_orig: eq(res.Z, res.orig) };
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify({ kaRecent: res.kaRecent, same: res.same }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
