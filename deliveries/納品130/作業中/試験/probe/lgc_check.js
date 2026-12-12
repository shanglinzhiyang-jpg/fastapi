// リーグ平均のキャッシュ（LG_CACHE）が、捨てた試行から選んだ試行へ残るかを確かめる（調べるためだけ。エンジンは変えない）
// 台帳の選んだ種だけで試合 GN-1 まで進めた実体を3つ作り、試合 GN を
//   a：写しに戻して選んだ種だけ（選んだ種だけの作りなおしと同じ）
//   b：捨てた試行（1..try-1）のあとで選んだ種（キャンペーンと同じ）
//   c：b と同じだが、試行の前に毎回 LG_CACHE を写しを取ったときの値に戻す
// で進め、状態（記事・ニュース・S.p3.hot など）を比べる
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2); const GN = +(process.env.GN || 16);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const sha = s => require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } }); const C = h._camp; const C2 = { ...C, settings: { backup: C.settings.backup } };
  const mk = () => { const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds; R._cmpLoadStateText(R._cmpReadState(C.dir, C.init)); R._cmpSettingsApply(C2); return R; };
  const Rs = { a: mk(), b: mk(), c: mk() }; const res = { dir: DIR, GN };
  for (const g of C.ledger) { const last = g.g === GN;
    for (const [nm, R] of Object.entries(Rs)) {
      R.trialBegin({}); const getLG = R.ev('(function(){ return JSON.stringify(LG_CACHE); })'), setLG = R.ev('(function(s){ LG_CACHE = JSON.parse(s); })'); const lg0 = getLG();
      if (last) res['lg0_' + nm] = lg0.slice(0, 200);
      if (!last || nm === 'a') { if (C.fresh === 1 || +g.try > 1 || g.rebuilt) R._cmpFresh(); R._cmpBufNew(C.my); await R.trialRun({ games: 1, seed: g.seed }); R._cmpBuf = null; }
      else { const n = Math.max(1, Math.floor(+g.tried || 1)); for (let t = 1; t <= n; t++) { const sd = R._cmpSeed(C, g.g - 1, t); if (C.fresh === 1) R._cmpFresh(); if (nm === 'c') setLG(lg0); R._cmpBufNew(C.my); await R.trialRun({ games: 1, seed: sd }); R._cmpBuf = null; } if (n !== +g.try) throw new Error('keepLast 以外は未対応'); }
      await R.trialCommit({}); }
    if (last) break; }
  const st = R => R._cmpStateText(); const T = { a: st(Rs.a), b: st(Rs.b), c: st(Rs.c) };
  res.sha = { a: sha(T.a), b: sha(T.b), c: sha(T.c) }; res.ab = res.sha.a === res.sha.b; res.ac = res.sha.a === res.sha.c;
  const hot = R => JSON.stringify(R._N().S.p3 && R._N().S.p3.hot); res.hot = { a: hot(Rs.a), b: hot(Rs.b), c: hot(Rs.c) };
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write('FINAL ' + JSON.stringify({ sha: res.sha, ab: res.ab, ac: res.ac }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
