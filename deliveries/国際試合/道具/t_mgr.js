// I8 代表監督の選び方：node t_mgr.js <HD> <out.json>
const path = require('path'), fs = require('fs'); const [HD, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const STRONG = [{ y: 2006, t: 'G', w: 88, l: 52, rank: 1, lc: 1, jp: 1 }, { y: 2007, t: 'G', w: 85, l: 55, rank: 1, lc: 1, jp: 0 }];
const WEAK = [{ y: 2006, t: 'G', w: 55, l: 85, rank: 6, lc: 0, jp: 0 }, { y: 2007, t: 'G', w: 58, l: 82, rank: 6, lc: 0, jp: 0 }];
const ONE = [{ y: 2007, t: 'G', w: 95, l: 45, rank: 1, lc: 1, jp: 1 }];
function mk(seed, hist) {
  const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed });
  h.newSeason({ team: 'G', year: 2008, leagueYear: 2008 });
  h.ev(`(function(){ const N=window.__game.state.npb; N.mgr.hist=${JSON.stringify(hist)}; N.mgr.name=N.mgr.name||'試験 監督'; return 1; })()`);
  const cap = []; const G = h.G, orig = G.soloNextDay.bind(G); G.soloNextDay = function () { const r = orig(); for (const t of (G.morningNotes || [])) cap.push(String(t)); return r; };
  return { h, cap };
}
const st = h => JSON.parse(h.ev(`(function(){ const N=window.__game.state.npb; const K=tmLeague(N).intl||{}; const e=(N.IH||[]).find(x=>x.y===2008&&x.kind==='oly'); return JSON.stringify({ md:N.S.curMd, kmOn: kmOn(N), user:N.mgr.name, mg:(K.mg||{})['2008:oly']||null, mgH:K.mgH||[], log:(N.mgr.log||[]).map(x=>x.t).filter(t=>/代表/.test(t)), ent: e? { result:e.result, mgr:e.mgr, v2:e.v2, ng:(e.games||[]).length } : null }); })()`));
const R = {}, P = {};
// (a) 打診・(d) 答えないまま大会
{ const { h, cap } = mk(81, STRONG); h.advanceTo('07-08'); const a1 = st(h); h.advanceTo('08-31'); const a2 = st(h);
  R.a = { atDecide: { md: a1.md, mg: a1.mg, log: a1.log, offerNote: cap.some(t => /代表監督の打診/.test(t)) } };
  R.d = { after: { md: a2.md, mg: a2.mg && { st: a2.mg.st, user: a2.mg.user, n: a2.mg.n }, ent: a2.ent, mgH: a2.mgH.slice(-2) } };
  P.a = !!(a1.mg && a1.mg.user === 1 && a1.mg.st === 'offer' && a1.mg.how === 'record' && a1.mg.sc >= 4 && R.a.atDecide.offerNote);
  P.d = !!(a2.mg && a2.mg.st === 'auto' && a2.ent && a2.ent.mgr && a2.ent.mgr.st === 'auto' && a2.ent.mgr.user === 1 && a2.ent.v2);
  R.errA = h.errors.slice(0, 3); }
// (c) 断る
{ const { h } = mk(82, STRONG); h.advanceTo('07-08'); const c0 = st(h); const r = JSON.parse(h.ev(`JSON.stringify(window.__intl2.accept('2008:oly', false))`)); const c1 = st(h); h.advanceTo('08-31'); const c2 = st(h);
  R.c = { before: c0.mg && { st: c0.mg.st, user: c0.mg.user }, accept: r.ok, next: c1.mg && { n: c1.mg.n, t: c1.mg.t, user: c1.mg.user, decl: c1.mg.decl, how: c1.mg.how }, ent: c2.ent, log: c2.log };
  P.c = !!(c0.mg && c0.mg.st === 'offer' && r.ok && c1.mg && c1.mg.user === 0 && c1.mg.decl === 1 && c2.ent && c2.ent.mgr && c2.ent.mgr.user === 0 && c2.ent.mgr.n === c1.mg.n);
  R.errC = h.errors.slice(0, 3); }
// (b) 成績がたりない：弱い成績・1シーズンだけ
for (const [nm, hist, seed] of [['weak', WEAK, 83], ['one', ONE, 84]]) { const { h, cap } = mk(seed, hist); h.advanceTo('07-08'); const b = st(h); h.advanceTo('08-31'); const b2 = st(h);
  R['b_' + nm] = { mg: b.mg && { n: b.mg.n, t: b.mg.t, user: b.mg.user, how: b.mg.how, st: b.mg.st, note: b.mg.note, cand: b.mg.cand }, offerNote: cap.some(t => /代表監督の打診/.test(t)), ent: b2.ent && { result: b2.ent.result, mgr: b2.ent.mgr } };
  P['b_' + nm] = !!(b.mg && b.mg.user === 0 && (b.mg.how === 'hist' || b.mg.how === 'record' || b.mg.how === 'fallback') && !R['b_' + nm].offerNote && b2.ent && b2.ent.mgr && b2.ent.mgr.user === 0);
  if (nm === 'weak') { const f = JSON.parse(h.ev(`JSON.stringify(window.__intl2.decide(2030,'wbc'))`)); R.b_fallback2030 = { n: f.n, t: f.t, user: f.user, how: f.how }; P.b_cpu2030 = f.user === 0 && (f.how === 'fallback' || f.how === 'record') && !!f.t; }
  R['err_' + nm] = h.errors.slice(0, 3); }
P.I8 = !!(P.a && P.b_weak && P.b_one && P.c && P.d);
fs.writeFileSync(OUT, JSON.stringify({ pass: P, R }, null, 1)); console.log(JSON.stringify(P)); process.exit(0);
