// 作りなおしを、新しいエンジンの実体（キャンペーンの最後の状態を読みこんでいない）の中でする試作（調べるためだけ）。mode: mirror | exact
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT, MODE] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex');
(async () => { const t0 = Date.now(); const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp, liveSha = sha(h._cmpStateText()); const res = { dir: DIR, mode: MODE, games: 0, tries: 0, mismatch: [] };
  const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds;
  R._cmpLoadStateText(R._cmpReadState(C.dir, C.init)); const C2 = { ...C, settings: { backup: C.settings.backup } }; R._cmpSettingsApply(C2);
  for (const g of C.ledger) { R.trialBegin({}); const base = R._cmpBase(C2); let GR = null;
    if (MODE === 'exact') { const n = Math.max(1, Math.floor(+g.tried || 1)), keepLast = !g.rebuilt && R._cmpSeed(C, g.g - 1, n) === g.seed;
      for (let t = 1; t <= n; t++) { const sd = R._cmpSeed(C, g.g - 1, t); if (C.fresh === 1) R._cmpFresh(); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: sd }); res.tries++; if (t === n && keepLast) GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; }
      if (!keepLast) { if (C.fresh === 1) R._cmpFresh(); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: g.seed }); res.tries++; GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; } }
    else { if (C.fresh === 1 || +g.try > 1 || g.rebuilt) R._cmpFresh(); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: g.seed }); res.tries++; GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; }
    if (!GR || GR.sig !== g.sig) res.mismatch.push(g.g); await R.trialCommit({}); res.games++; }
  if (C.settings && C.settings.restored) R._cmpSettingsRestore({ settings: { backup: C.settings.backup } });
  const t = R._cmpStateText(); res.finalState = sha(t); res.liveState = liveSha; res.same = res.finalState === liveSha; res.sec = (Date.now() - t0) / 1000;
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write(JSON.stringify(res) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
