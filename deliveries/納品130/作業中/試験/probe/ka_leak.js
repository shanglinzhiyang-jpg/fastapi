// 捨てた試行が KA_RECENT（最近使った言い回しの記憶）を戻しきれずに残すか（調べるためだけ）。C の 3 試合目で、元の流れ（試行 1〜4）と作りなおし（4 だけ）を比べる
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const C2 = { ...C, settings: { backup: C.settings.backup } };
  const KA = () => h.ev('(function(){ return KA_RECENT.map(x => typeof x === "function" ? "fn:" + (hmFnMap().f2p.get(x) || "?") : x); })')();
  const fresh = async () => { h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) { h.trialBegin({}); h._cmpBase(C2); if (Number(g.try) > 1 || g.rebuilt) h._cmpFresh(); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: g.seed }); h._cmpBuf = null; await h.trialCommit({}); } };
  const g3 = C.ledger[2]; const seeds = [1, 2, 3, 4].map(t => h._cmpSeed(C, 2, t)); const res = { g3seed: g3.seed, seeds };
  const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${CKP}_state-0003.json.gz`))); const ka0 = ck.state.npb.__hm ? ck.state.npb.__hm.data.KA_RECENT : null;
  const kaOrig = (ka0 || []).map(x => x && typeof x === 'object' && '__fn' in x ? 'fn:' + x.__fn : x);
  // M1：作りなおし（戻す → 4 だけ）
  await fresh(); const before = KA(); h.trialBegin({}); h._cmpBase(C2); h._cmpFresh(); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: seeds[3] }); h._cmpBuf = null; await h.trialCommit({}); const m1 = KA();
  // M2：元の流れ（1・2・3 を試して捨て、4 を確定）
  await fresh(); h.trialBegin({}); h._cmpBase(C2); const kaB = KA(); const per = [];
  for (let t = 0; t < 4; t++) { h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: seeds[t] }); h._cmpBuf = null; per.push(KA().length); if (t < 3) { h._trialReset(); const k = KA(); per.push('reset:' + (JSON.stringify(k) === JSON.stringify(kaB))); h._trial.dirty = true; } }
  await h.trialCommit({}); const m2 = KA();
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  res.same = { m1_orig: eq(m1, kaOrig), m2_orig: eq(m2, kaOrig), m1_m2: eq(m1, m2) }; res.per = per; res.tailOrig = kaOrig.slice(-6); res.tailM1 = m1.slice(-6); res.tailM2 = m2.slice(-6);
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify(res) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
