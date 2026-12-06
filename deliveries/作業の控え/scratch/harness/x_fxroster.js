const path = require('path');
const [hdir, save, d0 = '3'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const A = new DotHeadless({ seed: 7, quiet: true }); A.loadSave(save); const B = new DotHeadless({ seed: 7, quiet: true }); B.loadSave(save);
B._N().fxr = 123456789; A._N().fxr = 987654321;
for (let d = 0; d < +d0; d++) { A._day(); B._day(); }
const inst = H => { H.w.__pr = []; H.ev(`(()=>{ const f0 = pnRound; pnRound = function (g, N, S, r) { try { const o = {}; for (const t of TEAMS) { const T = N.L.teams[t.id]; o[t.id] = { bat: T.bat.join(','), pit: T.pit.join(','), inj: [...T.bat, ...T.pit].filter(id => N.L.players[id] && num(N.L.players[id].inj) > 0).join(',') }; } window.__pr.push({ r, o }); } catch (e) { } return f0.apply(this, arguments); }; return 1; })()`); };
inst(A); inst(B); A._day(); B._day();
for (let i = 0; i < Math.min(A.w.__pr.length, B.w.__pr.length); i++) { const a = A.w.__pr[i], b = B.w.__pr[i]; for (const t of Object.keys(a.o)) for (const k of ['bat', 'pit', 'inj']) if (a.o[t][k] !== b.o[t][k]) { console.log('round', a.r, t, k, '\n A', a.o[t][k], '\n B', b.o[t][k]); } }
process.exit(0);
