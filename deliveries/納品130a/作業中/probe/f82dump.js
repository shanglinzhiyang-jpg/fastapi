// 納品130a の調べ：v6.4 の探索のあと（81 試合目まで）の状態（セーブの形）を v7 に読みこみ、82 試合目を v6.4 が選んだ種で流す。
// v7 自身の 81 試合目の状態と比べ、違う所を 1 つずつ v6.4 の値に入れかえて、どこが試合の結果を変えるかを見る（試験の道具）
// 使い方: node f82t.js <HD175> <save> <v7dir> <G> <seed> <T81_v64.json.gz> <out.json>
const path = require('path'), fs = require('fs'), zlib = require('zlib'), crypto = require('crypto'); const [HD, SAVE, DIR, GS, SDS, T6F, OUT] = process.argv.slice(2); const G = +GS, SEED = +SDS;
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o) === undefined ? 'u' : JSON.stringify(o)).digest('hex').slice(0, 12);
(async () => {
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const rr = await h.run({ command: 'campaignResume', args: { dir: DIR, run: false } }); if (!rr.ok) throw new Error(JSON.stringify(rr.error)); const C = h._camp;
  const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds;
  const C2 = { ...C, settings: { backup: C.settings.backup } }; R._cmpLoadStateText(R._cmpReadState(C.dir, C.init), C); R._cmpSettingsApply(C2);
  for (const g of C.ledger.slice(0, G - 1)) { R.trialBegin({}); const base = R._cmpBase(C2); R._cmpFresh(C); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: g.seed }); const GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; if (!GR || GR.sig !== g.sig) throw new Error('replay mismatch g' + g.g); await R.trialCommit({}); }
  const T7 = R._cmpStateText(); fs.writeFileSync(OUT, zlib.gzipSync(T7)); process.stdout.write("dumped\n"); process.exit(0);
  const run = async (txt) => { R._cmpLoadStateText(txt, C); R.trialBegin({}); const base = R._cmpBase(C2); R._cmpFresh(C); R._cmpBufNew(C.my); const r = await R.trialRun({ games: 1, seed: SEED }); const GR = r.ok ? R._cmpGR(C2, base) : null; R._cmpBuf = null; try { R.trialEnd(); } catch (e) { } return GR ? GR.sig.slice(0, 12) + ' ' + GR.rs + '-' + GR.ra : 'ERR'; };
  const out = { G, SEED, T7sha: crypto.createHash('sha256').update(T7).digest('hex').slice(0, 12), T6sha: crypto.createHash('sha256').update(T6).digest('hex').slice(0, 12) };
  out.sigT7 = await run(T7); out.sigT6 = await run(T6); out.sigT7again = await run(T7); process.stdout.write(JSON.stringify(out) + '\n');
  // 形：{ npb: {...} } か、その中の S
  const A = JSON.parse(T7), B = JSON.parse(T6); const top = o => (o.state ? o.state : o); const nA = top(A), nB = top(B); const NP = x => x.npb || x;
  const a = NP(nA), b = NP(nB); const diffs = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (k === 'S') continue; if (hh(a[k]) !== hh(b[k])) diffs.push(['top', k]); }
  if (a.S && b.S) for (const k of new Set([...Object.keys(a.S), ...Object.keys(b.S)])) if (hh(a.S[k]) !== hh(b.S[k])) diffs.push(['S', k]);
  out.diffs = diffs.map(d => d.join('.')); out.hybrid = {}; process.stdout.write('diffs ' + out.diffs.join(',') + '\n');
  for (const [w, k] of diffs) { const X = JSON.parse(T7), x = NP(top(X)); if (w === 'top') { if (k in b) x[k] = b[k]; else delete x[k]; } else { if (k in b.S) x.S[k] = b.S[k]; else delete x.S[k]; } out.hybrid[w + '.' + k] = await run(JSON.stringify(X)); process.stdout.write(w + '.' + k + ' ' + out.hybrid[w + '.' + k] + '\n'); }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
