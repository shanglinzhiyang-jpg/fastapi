const { DotHeadless } = require('../headless/headless-api.js');
const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < 6; i++) H._day();
const f = __dirname + '/../out/hl/resdiag.json'; H.exportSave(f);
const H2 = new DotHeadless({ seed: 11 }); H2.loadSave(f);
for (const X of [H, H2]) { X.w.__crlog = []; X.ev(`{ const _c = crGameCands2; crGameCands2 = function (N, S, C, G, T, cand, lost, won) { const n0 = window.__crlog.length; const c2 = (k, sc, fn) => { window.__crlog.push(['cand', k, sc]); return cand(k, sc, fn); }; window.__crlog.push(['in', G.tid, JSON.stringify(T).slice(0, 4000), JSON.stringify({ ...G, res: undefined }).slice(0, 2000)]); return _c.call(this, N, S, C, G, T, c2, lost, won); }; }`); }
H._act(); H._day(); H2._act(); H2._day();
const a = H.w.__crlog, b = H2.w.__crlog; let i = 0; while (i < Math.min(a.length, b.length) && JSON.stringify(a[i]) === JSON.stringify(b[i])) i++;
console.log('len', a.length, b.length, 'first diff', i); console.log('A', JSON.stringify(a[i]).slice(0, 1500)); console.log('B', JSON.stringify(b[i]).slice(0, 1500));
if (a[i] && b[i] && a[i][0] === 'in') { const x = JSON.parse(a[i][2]), y = JSON.parse(b[i][2]); for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (JSON.stringify(x[k]) !== JSON.stringify(y[k])) console.log('T.' + k, JSON.stringify(x[k]).slice(0, 200), '|', JSON.stringify(y[k]).slice(0, 200)); const g1 = JSON.parse(a[i][3]), g2 = JSON.parse(b[i][3]); for (const k of new Set([...Object.keys(g1), ...Object.keys(g2)])) if (JSON.stringify(g1[k]) !== JSON.stringify(g2[k])) console.log('G.' + k, JSON.stringify(g1[k]).slice(0, 200), '|', JSON.stringify(g2[k]).slice(0, 200)); }
process.exit(0);
