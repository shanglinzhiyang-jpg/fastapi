// C の 3 試合目の前の状態をセーブに書き出し、キャンペーンなしの新しい実体で「捨てた試行のあと」と「1回だけ」を比べる（調べるためだけ）
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const C2 = { ...C, gi: 2, settings: { backup: C.settings.backup } }; const res = {};
  h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); h._cmpSettingsApply(C2); for (const g of C.ledger.slice(0, 2)) { h.trialBegin({}); h._cmpBase(C2); h._cmpFresh(); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: g.seed }); h._cmpBuf = null; await h.trialCommit({}); }
  const seeds = [1, 2, 3, 4].map(t => h._cmpSeed(C, 2, t)); const tmp = path.join(path.dirname(OUT), 'cmp_iso_g3.json'); h.exportSave(tmp); res.seeds = seeds;
  const KA = x => sha(JSON.stringify(x.ev('(function(){ return KA_RECENT.map(x => typeof x === "function" ? "fn:" + (hmFnMap().f2p.get(x) || "?") : x); })')()));
  const one = async (ts, hooksOff) => { const x = new DotHeadless({ seed: 1, quiet: true }); x.loadSave(tmp); if (hooksOff === 'hook') { x._cmpHooks(); x._cmpBufNew(C.my); }
    x.trialBegin({}); x._trial.dirty = true; for (const s of ts) await x.trialRun({ games: 1, seed: s }); await x.trialCommit({}); const N = x._N(); x._cmpBuf = null;
    return { ka: KA(x), news: sha(JSON.stringify(N.S.news.slice(0, 12).map(y => y.t))), all: sha(x._cmpStateText()) }; };
  const cmp = (a, b) => ({ ka: a.ka === b.ka, news: a.news === b.news, all: a.all === b.all });
  res.pure = cmp(await one(seeds, null), await one([seeds[3]], null)); process.stdout.write('pure ' + JSON.stringify(res.pure) + '\n');
  res.hooks = cmp(await one(seeds, 'hook'), await one([seeds[3]], 'hook')); process.stdout.write('hooks ' + JSON.stringify(res.hooks) + '\n');
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
