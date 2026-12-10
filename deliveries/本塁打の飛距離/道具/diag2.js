// ずれる直前までの状態を細かく出す。node diag2.js <HD> <year> <team> <games> <out> [物理のモード]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [HD, year, team, n, out, mode] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
h.newSeason({ team, year: +year }); if (mode) h.setPhysicsMode({ mode });
const L = []; const H = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 10);
for (let i = 0; i < +n; i++) { h.advanceExactGames(1);
  if (i >= +n - 4) L.push(h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, o = { i: ${i}, done: S.done };
    o.teams = {}; for (const [t, T] of Object.entries(N.L.teams)) o.teams[t] = JSON.stringify([T.bat, T.pit, T.order || null, T.rot || null, T.bp || null]);
    o.mgr = JSON.stringify(N.mgr || {}).length; o.fo = JSON.stringify(N.fo || {}); o.biz = JSON.stringify(N.biz || {}).length;
    o.keys = {}; for (const k of Object.keys(N)) { try { o.keys[k] = JSON.stringify(N[k]).length; } catch (e) { o.keys[k] = -1; } }
    o.pl = {}; for (const [id, p] of Object.entries(N.L.players)) o.pl[id] = JSON.stringify([p.cond, p.fat, p.mot, p.morale, p.inj, p.team, p.hot]);
    return o; })()`)); }
fs.writeFileSync(out, JSON.stringify(L)); console.log('done'); process.exit(0);
