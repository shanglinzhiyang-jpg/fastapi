// 状態のどの項目を JSON で作りなおすと記事が元の実行と同じになるかを、二分探索で探す（調べるためだけ）
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const [HD, SAVE, DIR, CKP, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const C2 = { ...C, settings: { backup: C.settings.backup } };
  const one = async seed => { h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed }); h._cmpBuf = null; return h.trialCommit({}); };
  const g3 = C.ledger[2]; const news = () => h._N().S.news.slice(0, 8).map(x => x.t);
  const ck = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${CKP}_state-0003.json.gz`))); const orig = JSON.stringify(ck.state.npb.S.news.slice(0, 8).map(x => x.t));
  const fresh = async () => { h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) await one(g.seed); };
  const log = []; let n = 0;
  // keys は ['N.x'] / ['S.y'] / ['G.z'] の形。G は G.state の npb 以外
  const test = async keys => { await fresh(); const G = h.G, N = h._N(), S = N.S; for (const k of keys) { const [w, kk] = [k.slice(0, 1), k.slice(2)]; const o = w === 'N' ? N : w === 'S' ? S : G.state; if (o[kk] !== undefined) o[kk] = JSON.parse(JSON.stringify(o[kk])); } h._syncEngineRefs(); await one(g3.seed); const ok = JSON.stringify(news()) === orig; n++; log.push({ n, keys: keys.length <= 8 ? keys : keys.length + ' keys', ok }); process.stdout.write(`test ${n} (${keys.length}) ${ok}\n`); return ok; };
  await fresh(); const N0 = h._N(); const all = [...Object.keys(h.G.state).filter(k => k !== 'npb').map(k => 'G.' + k), ...Object.keys(N0).filter(k => k !== 'S').map(k => 'N.' + k), ...Object.keys(N0.S).map(k => 'S.' + k)];
  const found = [];
  const rec = async keys => { if (keys.length === 1) { found.push(keys[0]); return; } const a = keys.slice(0, keys.length >> 1), b = keys.slice(keys.length >> 1); const ra = await test(a); if (ra) return rec(a); const rb = await test(b); if (rb) return rec(b); found.push({ interaction: keys.length <= 20 ? keys : keys.length + ' keys' }); };
  const okAll = await test(all); if (okAll) await rec(all);
  const res = { total: all.length, okAll, found, log };
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify({ okAll, found }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
