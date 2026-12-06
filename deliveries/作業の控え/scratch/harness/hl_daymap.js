const { DotHeadless } = require('../headless/headless-api.js');
const H = new DotHeadless({ seed: 3 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 });
const rows = []; for (let i = 0; i < 14; i++) { const N = H._N(), S = N.S; const g0 = H._myGames(N), md0 = S ? S.curMd : null, nx = S ? H.ev('kmNextGame')(N) : null; H._day(); const N2 = H._N(), S2 = N2.S; const myNew = (S2.log || []).filter(e => e.k === 'R').slice(g0).map(e => e.md); rows.push({ day: H.G.state.day, date: H._date(), curMd0: md0, curMd: S2.curMd, done: S2.done, nextBefore: nx && { md: nx.md, r: nx.r }, myGamesMd: myNew }); }
console.log(rows.map(r => JSON.stringify(r)).join('\n')); process.exit(0);
