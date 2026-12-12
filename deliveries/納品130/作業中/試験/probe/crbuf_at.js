// 試行の区切り（試合を確定した直後）に、記事の候補（CR_BUF）が残っているかを見る（調べるためだけ）
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2); const NG = +(process.env.NG || 4);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } }); const C = h._camp;
  const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds; R._cmpLoadStateText(R._cmpReadState(C.dir, C.init));
  const C2 = { ...C, settings: { backup: C.settings.backup } }; R._cmpSettingsApply(C2); const rows = [];
  const look = tag => { const x = R.ev('(function(){ return { n: CR_BUF.length, ks: CR_BUF.map(c => c.k + "@" + c.r), done: CUR_N && CUR_N.S ? CUR_N.S.done : null, pend: (function(){ try { return kmPending(CUR_G, CUR_N); } catch (e) { return "?"; } })() }; })')(); x.tag = tag; x.sDone = R._N().S.done; rows.push(x); process.stdout.write(JSON.stringify(x).slice(0, 400) + '\n'); };
  look('init');
  for (const g of C.ledger) { if (g.g > NG) break; R.trialBegin({}); const b = R._cmpBase(C2); if (C.fresh === 1 || +g.try > 1 || g.rebuilt) R._cmpFresh(); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: g.seed }); look('afterRun g' + g.g + ' steps=' + JSON.stringify(r && r.result && r.result.runs ? null : null)); R._cmpBuf = null; await R.trialCommit({}); look('afterCommit g' + g.g); }
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1)); process.stdout.write('FINAL\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
