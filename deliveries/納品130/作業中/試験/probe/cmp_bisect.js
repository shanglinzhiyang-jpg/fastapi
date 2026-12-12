// キャンペーンのどの部分が「捨てた試行の跡」を残すか（調べるためだけ）。C の 3 試合目：元の流れ（1〜3を試して捨て、4を確定）と作りなおし（4だけ）を、部分を外して比べる
// 使い方: node cmp_bisect.js <HD> <save> <dir> <out.json> <variant...>
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT, ...VARS] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const C2 = { ...C, gi: 2, settings: { backup: C.settings.backup } }; const res = {};
  const KA = () => h.ev('(function(){ return KA_RECENT.map(x => typeof x === "function" ? "fn:" + (hmFnMap().f2p.get(x) || "?") : x); })')();
  const fresh = async () => { h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) { h.trialBegin({}); h._cmpBase(C2); h._cmpFresh(); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: g.seed }); h._cmpBuf = null; await h.trialCommit({}); } };
  const seeds = [1, 2, 3, 4].map(t => h._cmpSeed(C, 2, t));
  const kmC = h.ev('kmCloser'); const GR0 = h._cmpGR.bind(h);
  const run = async (v, discard) => { await fresh(); h.trialBegin({}); const base = h._cmpBase(C2); const ts = discard ? seeds : [seeds[3]];
    for (let i = 0; i < ts.length; i++) { h._cmpFresh(); if (v !== 'nobuf') h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: ts[i] });
      const last = i === ts.length - 1; if (v === 'all' || last) h._cmpGR(C2, base); else if (v === 'nocloser') { const cc = h._cmpCC; h._cmpCC = cc.filter(c => c.usage !== 'closer'); h._cmpGR(C2, base); h._cmpCC = cc; } else if (v === 'closeronly') { try { kmC(h._N()); } catch (e) { } } else if (v === 'nobuf') h._cmpGR(C2, base);
      h._cmpBuf = null; }
    await h.trialCommit({}); const N = h._N(); return { ka: sha(JSON.stringify(KA())), news: sha(JSON.stringify(N.S.news.slice(0, 12).map(x => x.t))), all: sha(h._cmpStateText()) }; };
  for (const v of VARS) { const A = await run(v, true), B = await run(v, false); res[v] = { ka: A.ka === B.ka, news: A.news === B.news, all: A.all === B.all }; process.stdout.write(v + ' ' + JSON.stringify(res[v]) + '\n'); }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
