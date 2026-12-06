const { DotHeadless } = require('../headless/headless-api.js');
const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 });
H.advanceGames(40);
let D; for (let k = 0; k < 6; k++) { const u = H.advanceUntilDecision(); D = u.decision; if (D && D.games.length >= 3) break; H.applyDecision({}); }
console.log('decision games', JSON.stringify(D.games.map(g => [g.round, g.opponent, g.date])));
H.w.__spl = []; H.ev(`{ const _m = mgrPickSP; mgrPickSP = function (ctx, tid, peek) { const p = _m.apply(this, arguments); if (tid === ctx.N.mgr.team) window.__spl.push([TV_RND, ctx.round, ctx.md, peek, p && p.id, JSON.stringify(ctx.N.mgr.hlSPQ)]); return p; }; }`);
const rot = D.rotation.map(p => p.id).filter(id => id !== (D.probableStarter && D.probableStarter.id)); const want = D.games.map((g, i) => rot[i]);
const a = H.applyDecision({ starters: want });
console.log('want', want, 'got', a.games.map(g => [g.round, g.starter]));
console.log(H.w.__spl.map(x => JSON.stringify(x)).join('\n'));
process.exit(0);
