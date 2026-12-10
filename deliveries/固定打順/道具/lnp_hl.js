// 固定打順の試験：node lnp_hl.js <HD> <seed> <year> <対象球団> <自分の球団> <on|off> <out.json> [物理]
const path = require('path'), fs = require('fs');
const [HD, seed, year, tgt, team, mode, out, phys] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team, year: +year, leagueYear: +year }); if (phys) h.setPhysicsMode({ mode: phys });
h.ev(`(function(){ const N = window.__game.state.npb; if (!window.__lnp) window.__lnp = { cnt: null, defs: [], sl: { run: 1e9 }, cfg: () => ({}), store: () => ({ c: {} }) };
  if (${JSON.stringify(mode)} === 'off') { const C = window.__lnp.cfg(N); for (const d of window.__lnp.defs) C[d.k] = 'off'; }
  window.__lnpT = []; const _p = mgrPrep; mgrPrep = function (ctx, tid, dh, opt) { const r = _p.apply(this, arguments);
    try { if (r && tid === ${JSON.stringify(tgt)} && !(opt && opt.noRotate) && ctx.S) { const P = id => N.L.players[id]; const st = window.__lnp.store(N);
      window.__lnpT.push({ d: ctx.S.done, md: ctx.md, dh: !!dh, L: r.lineup.map(id => { const p = P(id); if (!p) return id; const k = String(p.kkey || ''); return k ? k.slice(k.lastIndexOf('|') + 1) : (p.pos === 'P' ? 'P:' : '') + (p.name || shortName(p) || id); }),
        sl: Object.entries(st.c || {}).filter(([, v]) => v >= window.__lnp.sl.run).map(([k]) => k) }); } } catch (e) { }
    return r; }; })()`);
h.finishSeason();
const r = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S; return { y: S.y, my: tmMyTeam(N), cnt: window.__lnp.cnt, T: window.__lnpT, st: S.st[${JSON.stringify(tgt)}], stAll: JSON.stringify(S.st).length + ':' + hashStr(JSON.stringify(S.st)) + ':' + hashStr(JSON.stringify(S.bs || {})) }; })()`);
r.nErr = h.errors.length; r.errors = h.errors.slice(0, 6);
const D = { G: ['仁志敏久', '清水隆行', 'ローズ', '小久保裕紀', '高橋由伸', 'ペタジーニ', '阿部慎之助', '二岡智宏'], T: [null, null, 'バース', '掛布雅之', '岡田彰布'] }[tgt];
let exact = 0, slumpG = 0, normalG = 0, other = 0; const pat = {};
for (const g of r.T) { const ok = D.every((n, i) => !n || g.L[i] === n); if (ok) exact++; else if (g.sl.length >= 3) normalG++; else if (g.sl.length) slumpG++; else other++; const key = g.L.slice(0, 9).join(','); pat[key] = (pat[key] || 0) + 1; }
r.sum = { games: r.T.length, exact, slumpMoved: slumpG, normal: normalG, otherMismatch: other, patterns: Object.entries(pat).sort((a, b) => b[1] - a[1]).slice(0, 8) };
fs.writeFileSync(out, JSON.stringify(r, null, 1));
console.log(JSON.stringify({ y: r.y, my: r.my, mode, cnt: r.cnt, st: r.st, sum: r.sum, nErr: r.nErr, err: r.errors.map(e => String(e).slice(0, 200)) }));
process.exit(0);
