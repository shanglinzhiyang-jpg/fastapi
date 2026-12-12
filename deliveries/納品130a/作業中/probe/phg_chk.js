// PH_G がヘッドレスの G と同じものかを見る（調べるためだけ）
const path = require('path'); const [HD, SAVE, DIR] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR, run: false } }); const C = h._camp;
  const C2 = { ...C, settings: { backup: C.settings.backup } }; h._cmpLoadStateText(h._cmpReadState(C.dir, C.init), C); h._cmpSettingsApply(C2);
  const q = () => h.ev('(function(G){ return { same: PH_G === G, nul: PH_G == null, st: PH_G && PH_G.state === G.state, fr: FR_MAX, k68: K68_BUF.length, tm: typeof tmOn0 === "function" ? tmOn0() : null }; })')(h.G);
  const out = [['load', q()]];
  for (const g of C.ledger.slice(0, 3)) { h.trialBegin({}); h._cmpBase(C2); h._cmpFresh(C); out.push(['pre' + g.g, q()]); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: g.seed }); h._cmpBuf = null; out.push(['run' + g.g, q()]); await h.trialCommit({}); out.push(['com' + g.g, q()]); }
  process.stdout.write(JSON.stringify(out) + '\n'); process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
