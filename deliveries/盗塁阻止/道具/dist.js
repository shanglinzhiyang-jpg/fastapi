const path = require('path');
const [HD, seed, year, n] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team: 'G', year: +year, leagueYear: +year });
h.ev(`(function(){ window.__DS = { b: {}, w: 0 }; const _b = sbBase; sbBase = function (Bt, F, rp, st, qk) { const r = _b.apply(this, arguments);
 try { const T = F.T, u = 0.6 + (st - 55 + (hasT(rp, 'fast') ? 8 : 0)) / 80 - (num(T.carm, 50) - 50) / 200 - (qk - 50) / 220 - ((num(T.csA, 50) - 50) + 0.5 * (num(T.pop, 50) - 50) + 0.25 * (num(T.cthr, 50) - 50)) / 200;
  const k = Math.floor(u * 20) / 20; window.__DS.b[k.toFixed(2)] = (window.__DS.b[k.toFixed(2)] || 0) + r; window.__DS.w += r; } catch (e) {} return r; }; })()`);
h.advanceExactGames(+n);
const d = h.ev('window.__DS'); let c = 0; for (const k of Object.keys(d.b).sort((a, b) => a - b)) { c += d.b[k]; console.log(k, (d.b[k] / d.w).toFixed(3), 'cum', (c / d.w).toFixed(3)); }
process.exit(0);
