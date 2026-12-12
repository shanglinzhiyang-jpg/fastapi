// 試合 GN を確定した直後の記事の候補 K68_BUF の中身を出す（v7 の流れ。調べるためだけ）
const path = require('path'); const [HD, SAVE, DIR] = process.argv.slice(2); const GN = +(process.env.GN || 2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR, run: false } }); const C = h._camp;
  const C2 = { ...C, settings: { backup: C.settings.backup } }; h._cmpLoadStateText(h._cmpReadState(C.dir, C.init), C); h._cmpSettingsApply(C2);
  for (const g of C.ledger.slice(0, GN)) { h.trialBegin({}); h._cmpBase(C2); h._cmpFresh(C); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: g.seed }); h._cmpBuf = null; await h.trialCommit({}); }
  const b = h.ev('(function(){ return K68_BUF.map(x => ({ kind: x.kind, tid: x.tid, pid: x.pid, pri: x.pri, r: x.r, mine: x.mine, head: typeof x.head === "string" ? x.head.slice(0, 40) : typeof x.head })); })')();
  const done = h._N().S.done; const ld = C.ledger.slice(0, GN + 1).map(g => [g.g, g.date, g.round]);
  process.stdout.write(JSON.stringify({ GN, done, ledger: ld, K68_BUF: b }) + '\n'); process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
