// crbuf_loss7（納品130a）：v7（fresh: 2・読みこみと同じ扱い）の流れで調べる版。GN-1 試合までは P・T とも v7 の流れ（試行の前に写しから戻して読みこみと同じにそろえる）で進め、
// 試合 GN だけ P はふつうに続け（写しに戻さない・そろえない）、T は v7 の流れで走らせる。
// 記事の候補（CR_BUF）の書き先を調べる（調べるためだけ。エンジンは変えない）。
// 同じキャンペーンの台帳で試合 GN-1 まで同じに進めた2つの実体で、試合 GN を
//   P：写しに戻さずに走らせる（ふつうに進めたのと同じ：入れ物はそのまま）
//   T：写しに戻してから走らせる（v6.3 以降のキャンペーンの試行と同じ）
// で同じ種で1試合進め、試合の結果（sig）・新聞の記事・ニュースを比べる。記事を書いた入れ物が、いまの状態か（cur）古い状態か（stale）も数える
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2); const GN = +(process.env.GN || 3);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); await h.run({ command: 'campaignResume', args: { dir: DIR } }); const C = h._camp;
  const mk = () => { const R = new DotHeadless({ seed: 1, quiet: true }); R.loadSave(SAVE); R._camp = C; R._cmpZ = { spec: C.spec, my: C.my, year: C.year, lg: C.lg, G: C.G, sched: C.sched, issues: [] }; R._cmpHooks(); R._cmpCC = R._cmpCompile(R._cmpZ).conds; R._cmpLoadStateText(R._cmpReadState(C.dir, C.init), C); return R; };
  const C2 = { ...C, settings: { backup: C.settings.backup } }; const P = mk(), T = mk(); P._cmpSettingsApply(C2); T._cmpSettingsApply(C2);
  const tap = R => { const L = []; R.ev(`(function(cb){ const o = crPost; crPost = function(N, S, a){ const g = CUR_G, cur = !!(g && g.state && g.state.npb === N); const r = o.apply(this, arguments); try { cb({ kind: a && a.kind, cur, posted: !!r, head: r && r.head ? String(r.head).slice(0, 40) : null }); } catch (e) { } return r; }; })`)(x => { if (R.__on) L.push(x); }); return L; };
  const LP = tap(P), LT = tap(T); const res = { tool: 'crbuf_loss7', dir: DIR, GN, fresh: C.fresh };
  for (const g of C.ledger) { const last = g.g === GN;
    for (const [R, fresh] of [[P, false], [T, true]]) { R.trialBegin({}); const b = R._cmpBase(C2); if (last ? fresh : true) R._cmpFresh(C); R._cmpBufNew(C.my); R.__on = last; R.__n0 = last ? { papers: new Set((R._N().papers || []).map(a => a.id)), news: (R._N().S.news || []).map(x => x.t) } : null; await R.trialRun({ games: 1, seed: g.seed }); R.__on = false; const gr = R._cmpGR(C2, b); R._cmpBuf = null; await R.trialCommit({}); if (last) R.__sig = gr && gr.sig === g.sig; }
    if (last) break; }
  const papers = R => { const N = R._N(); return (N.papers || []).filter(a => !R.__n0.papers.has(a.id)).map(a => a.kind + ':' + String(a.head).slice(0, 30)); };
  const news = R => { const N = R._N(); return (N.S.news || []).map(x => x.t).filter(t => !R.__n0.news.includes(t)); };
  res.sig = { P: P.__sig, T: T.__sig }; res.posts = { P: LP, T: LT };
  res.newPapers = { P: papers(P), T: papers(T) }; res.newNews = { P: news(P), T: news(T) };
  res.staleP = LP.filter(x => !x.cur && x.posted).length; res.staleT = LT.filter(x => !x.cur && x.posted).length;
  res.onlyP = res.newPapers.P.filter(x => !res.newPapers.T.includes(x)); res.onlyT = res.newPapers.T.filter(x => !res.newPapers.P.includes(x));
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write('FINAL ' + JSON.stringify({ sig: res.sig, nP: res.newPapers.P.length, nT: res.newPapers.T.length, staleP: res.staleP, staleT: res.staleT, onlyP: res.onlyP, onlyT: res.onlyT }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
