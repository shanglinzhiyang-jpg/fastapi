// v7（納品130a）：選んだ種だけで続けて作ったもの（R1）の各試合のあと K で止め、新しい実体に状態のファイルの文字列を読みこんで（R2）、最後まで続けた各試合の状態が R1 と同じかを、全部の K で確かめる（調べるためだけ）
const path = require('path'), fs = require('fs'), crypto = require('crypto'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const sha = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 16);
(async () => { const t0 = process.hrtime.bigint(); const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR, run: false } }); const C = h._camp;
  const mk = () => { const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds; return R; };
  const C2 = { ...C, settings: { backup: C.settings.backup } };
  const step = async (R, g) => { R.trialBegin({}); R._cmpBase(C2); R._cmpFresh(C); R._cmpBufNew(C.my); await R.trialRun({ games: 1, seed: g.seed }); R._cmpBuf = null; await R.trialCommit({}); };
  const R1 = mk(); R1._cmpLoadStateText(R1._cmpReadState(C.dir, C.init), C); R1._cmpSettingsApply(C2); const L = C.ledger, s1 = [], T = [];
  for (const g of L) { await step(R1, g); const t = R1._cmpStateText(); s1.push(sha(t)); T.push(t); }
  const res = { dir: DIR, games: L.length, fresh: C.fresh, finalR1: s1[s1.length - 1], ks: [] };
  for (let K = 1; K < L.length; K++) { let R2 = mk(); R2._cmpLoadStateText(T[K - 1], C); let first = null;
    for (let i = K; i < L.length; i++) { await step(R2, L[i]); const s = sha(R2._cmpStateText()); if (s !== s1[i]) { first = L[i].g; break; } }
    res.ks.push({ K, same: first === null, firstDiffGame: first }); process.stdout.write(`K${K}:${first === null ? 'ok' : 'NG@' + first} `); R2 = null; if (global.gc) global.gc(); }
  res.allSame = res.ks.every(x => x.same); res.sec = Number((process.hrtime.bigint() - t0) / 1000000000n);
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write('\n' + JSON.stringify({ allSame: res.allSame, games: res.games, sec: res.sec, ng: res.ks.filter(x => !x.same) }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
