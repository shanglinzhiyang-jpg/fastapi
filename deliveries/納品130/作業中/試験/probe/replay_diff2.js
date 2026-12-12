// replay の最後の状態と、区切りの状態（live）の違う所を出す（調べるためだけ。campaignVerify の replay と同じ手順を外からなぞる）
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const diff = (a, b, p, out) => { if (out.length > 60) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) diff(a[k], b[k], p + '.' + k, out); } else out.push([p, JSON.stringify(a)?.slice(0, 160), JSON.stringify(b)?.slice(0, 160)]); };
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const liveTxt = h._cmpStateText();
  h._cmpLoadStateText(h._cmpReadState(C.dir, C.init)); const C2 = { ...C, settings: { backup: C.settings.backup } }; h._cmpSettingsApply(C2);
  for (const g of C.ledger) { h.trialBegin({}); h._cmpBase(C2); h._cmpBufNew(C.my); await h.trialRun({ games: 1, seed: g.seed }); h._cmpBuf = null; await h.trialCommit({}); if (process.env.MIRROR) h._cmpStateText(); }
  if (C.settings && C.settings.restored) h._cmpSettingsRestore({ settings: { backup: C.settings.backup } });
  const repTxt = h._cmpStateText(); const out = []; diff(JSON.parse(liveTxt), JSON.parse(repTxt), '', out);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.stdout.write(JSON.stringify(out).slice(0, 3000) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
