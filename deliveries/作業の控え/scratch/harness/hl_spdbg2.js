const { DotHeadless } = require('../headless/headless-api.js');
const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 });
H.advanceGames(30); let bad = 0, tot = 0;
for (let k = 0; k < 14; k++) { const u = H.advanceUntilDecision(); const D = u.decision; if (!D) break; const prob = D.probableStarter && D.probableStarter.id; const rot = D.rotation.filter(p => !p.injuredDays).map(p => p.id).filter(id => id !== prob); const want = D.games.map((g, i) => rot[i] || null);
  H.ev('HL_SPLOG').length = 0; const a = H.applyDecision({ starters: want }); const wb = Object.fromEntries(D.games.map((g, i) => [g.round, want[i]])); const gb = Object.fromEntries(a.games.map(g => [g.round, g.starter]));
  const mism = Object.keys(gb).filter(r => wb[r] && gb[r] !== wb[r]); tot += Object.keys(gb).length; if (mism.length) { bad++; console.log('MISMATCH', JSON.stringify({ want: wb, got: gb, notPlayed: a.notPlayed, log: H.ev('HL_SPLOG') })); } }
console.log('decisions with mismatch', bad, 'games', tot); process.exit(0);
