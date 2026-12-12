// news_leak3 の続き：_restoreAll の中のどの手順が記事を変えるか（調べるためだけ）
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const C2 = { ...C, settings: { backup: C.settings.backup } };
  const one = async seed => { h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed }); h._cmpBuf = null; return h.trialCommit({}); };
  const g3 = C.ledger[2]; const news = () => h._N().S.news.slice(0, 8).map(x => x.t); const res = {};
  const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${CKP}_state-0003.json.gz`))); res.orig = ck.state.npb.S.news.slice(0, 8).map(x => x.t);
  const fresh = async () => { h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) await one(g.seed); };
  const vars = {
    full: () => h._restoreAll(h._snapAll()),
    notes: () => { res.notesInfo = { stack: (h.G.stack || []).length, notes: (h.G.morningNotes || []).length, sample: JSON.stringify(h.G.morningNotes || []).slice(0, 300) }; h.G.stack = []; h.G.morningNotes = []; },
    reparse: () => { h.G.state = JSON.parse(JSON.stringify(h.G.state)); h._syncEngineRefs(); },
    vol: () => { const f = h.ev('hmVolatile'), g = h.ev('hmVolatileSet'); g(f()); },
    rng: () => { const r = h._rngState(); h.w.__rng.setState(r); if (h.w.__detGet && h.w.__detSet) h.w.__detSet(h.w.__detGet()); },
    bp: () => { try { const B = h.ev('BP2'); const m = B.mark(); B.rollback(m); } catch (e) { res.bpErr = String(e); } try { const Ci = h.ev('typeof CI4SH_API === "undefined" ? null : CI4SH_API'); if (Ci) Ci.rollback(Ci.mark(), h._N()); } catch (e) { res.ciErr = String(e); } h._bpSync(); },
  };
  for (const [k, f] of Object.entries(vars)) { await fresh(); f(); await one(g3.seed); res[k] = news(); }
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  res.same = Object.fromEntries(Object.keys(vars).map(k => [k, eq(res[k], res.orig)]));
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify({ same: res.same, notesInfo: res.notesInfo, bpErr: res.bpErr, ciErr: res.ciErr }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
