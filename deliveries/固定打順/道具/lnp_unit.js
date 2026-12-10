// 固定打順の単体の試験：不振の数をセットして次の試合の打順を見る。阪神は調子を最低にしても変わらないか。
const path = require('path'), fs = require('fs');
const [HD, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const res = {};
function run(year, tgt, user, cases) {
  const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 21 });
  h.newSeason({ team: user, year, leagueYear: year });
  h.ev(`(function(){ const N = window.__game.state.npb; window.__U = []; const _p = mgrPrep; mgrPrep = function (ctx, tid, dh, opt) { const r = _p.apply(this, arguments);
    try { if (r && tid === ${JSON.stringify(tgt)} && !(opt && opt.noRotate)) window.__U.push({ L: r.lineup.map(id => { const p = N.L.players[id]; const k = String(p && p.kkey || ''); return k ? k.slice(k.lastIndexOf('|') + 1) : (p ? 'P:' + p.name : id); }), note: (ctx.S.mgrNote && ctx.S.mgrNote[tid] || {}).notes }); } catch (e) { } return r; }; })()`);
  const o = [];
  for (let i = 0; i < 5 && !h.ev('!!window.__game.state.npb.S'); i++) h.advanceExactGames(1);
  o.push({ pre: h.ev('(function(){const S=window.__game.state.npb.S;return S?S.done:null})()') });
  for (const c of cases) {
    // 対象の試合が来るまで1試合ずつ進める
    h.ev(`(function(){ const N = window.__game.state.npb; const st = window.__lnp.store(N); st.c = ${JSON.stringify(c.cnt || {})}; window.__FM = ${JSON.stringify(!!c.fmLow)}; window.__U = []; })()`);
    let n = 0; while (n < 6) { if (c.fmLow) h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, T = N.L.teams[${JSON.stringify(tgt)}]; S.fm = S.fm || {}; for (const id of T.bat) S.fm[id] = -1; if (${JSON.stringify(!!c.keepCnt)}) window.__lnp.store(N).c = ${JSON.stringify(c.cnt || {})}; })()`); else h.ev(`window.__lnp.store(window.__game.state.npb).c = ${JSON.stringify(c.cnt || {})}`);
      h.advanceExactGames(1); n++; const u = h.ev('window.__U'); if (u.length) { o.push({ name: c.name, L: u[u.length - 1].L, note: u[u.length - 1].note }); break; } }
  }
  o.push({ nErr: h.errors.length, err: h.errors.slice(0, 3).map(String) });
  return o;
}
res.g = run(2004, 'G', 'S', [
  { name: '不振なし', cnt: {} },
  { name: '不振1人（ローズ）', cnt: { 'ローズ': 9 } },
  { name: '不振2人（仁志・小久保）', cnt: { '仁志敏久': 9, '小久保裕紀': 5 } },
  { name: '不振3人→通常', cnt: { '仁志敏久': 9, '小久保裕紀': 9, 'ローズ': 9 } },
  { name: '4試合だけ（まだ不振でない）', cnt: { 'ローズ': 4 } },
]);
res.t85 = run(1985, 'T', 'G', [{ name: '調子を最低（-1）に', fmLow: true }, { name: 'ふつう' }]);
res.t87 = run(1987, 'T', 'G', [{ name: '調子を最低（-1）に', fmLow: true }]);
fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 0).slice(0, 4000)); process.exit(0);
