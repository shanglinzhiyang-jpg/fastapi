// 状態の入れ物の作りなおし（中身は同じ）で記事が変わるか：N・S・G.state を浅い写しにする／undefined の項目を消す（調べるためだけ）
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const C2 = { ...C, settings: { backup: C.settings.backup } };
  const one = async seed => { h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed }); h._cmpBuf = null; return h.trialCommit({}); };
  const g3 = C.ledger[2]; const news = () => h._N().S.news.slice(0, 8).map(x => x.t); const res = {};
  const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${CKP}_state-0003.json.gz`))); const orig = JSON.stringify(ck.state.npb.S.news.slice(0, 8).map(x => x.t));
  const fresh = async () => { h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) await one(g.seed); };
  const undef = o => Object.keys(o).filter(k => o[k] === undefined);
  const vars = {
    shallowN: () => { h.G.state.npb = Object.assign({}, h.G.state.npb); h._syncEngineRefs(); },
    shallowS: () => { const N = h._N(); N.S = Object.assign({}, N.S); h._syncEngineRefs(); },
    shallowG: () => { h.G.state = Object.assign({}, h.G.state); h._syncEngineRefs(); },
    undef: () => { const G = h.G, N = h._N(), S = N.S; res.undefKeys = { G: undef(G.state), N: undef(N), S: undef(S) }; for (const o of [G.state, N, S]) for (const k of undef(o)) delete o[k]; },
  };
  for (const [k, f] of Object.entries(vars)) { await fresh(); f(); await one(g3.seed); res[k] = JSON.stringify(news()) === orig; process.stdout.write(`${k} ${res[k]}\n`); }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify(res) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
