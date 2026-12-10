// 連敗の特性の試験（ヘッドレス）：node lsk_hl.js <HD> <seed> <year> <自分の球団> <on|off> <out.json> [物理のモード]
// その年の対象の球団の公式戦の結果を1試合ずつ記録し、いちばん長い連敗（引き分けをはさむ）と、計画した連敗の区間を調べる
const path = require('path'), fs = require('fs');
const [HD, seed, year, team, mode, out, phys] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team, year: +year, leagueYear: +year }); if (phys) h.setPhysicsMode({ mode: phys });
h.ev(`(function(){ const N = window.__game.state.npb; if (${JSON.stringify(mode)} === 'off') { const C = window.__lsk.cfg(N); for (const d of window.__lsk.defs) C[d.k] = 'off'; }
  window.__lskT = {}; const _ag = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) {
    try { if (cur && cur.kind === 'R' && res) for (const d of window.__lsk.active()) if (cur.h === d.tid || cur.a === d.tid) { const me = cur.h === d.tid ? res.hs : res.as, op = cur.h === d.tid ? res.as : res.hs; (window.__lskT[d.k] = window.__lskT[d.k] || []).push([me, op, tmTeamGames(S, d.tid)]); } } catch (e) { console.error('[lskT]', e); }
    return _ag.apply(this, arguments); }; })()`);
h.finishSeason();
const r = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, K = window.__lsk.store(N), o = { y: S.y, defs: window.__lsk.active().map(d => d.k), cnt: window.__lsk.cnt, plan: K.s, res: {} };
  for (const [k, L] of Object.entries(window.__lskT)) { let cur = 0, best = 0, bestEnd = -1, streaks = []; L.forEach((g, i) => { if (g[0] < g[1]) { cur++; if (cur > best) { best = cur; bestEnd = i; } } else if (g[0] > g[1]) { if (cur >= 5) streaks.push([i - cur, cur]); cur = 0; } });
    if (cur >= 5) streaks.push([L.length - cur, cur]); const w = L.filter(g => g[0] > g[1]).length, l = L.filter(g => g[0] < g[1]).length, t = L.length - w - l;
    o.res[k] = { games: L.length, w, l, t, longest: best, longestEnd: bestEnd, streaks5: streaks, first10: L.slice(0, 10).map(g => g[0] + '-' + g[1]) }; }
  o.st = S.st; return o; })()`);
r.nErr = h.errors.length; r.errors = h.errors.slice(0, 6);
fs.writeFileSync(out, JSON.stringify(r, null, 1));
console.log(JSON.stringify({ y: r.y, mode, defs: r.defs, res: r.res, plan: r.plan && Object.fromEntries(Object.entries(r.plan.p || {}).map(([k, v]) => [k, v.st.map(x => [x.s, x.lost, x.done, x.fail, x.tie, x.d0, x.d1])])), cnt: r.cnt, nErr: r.nErr }));
process.exit(0);
