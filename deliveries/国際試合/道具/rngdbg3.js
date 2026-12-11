const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
console.log(h.ev(`(function(){ const R = window.__rng, st = () => JSON.stringify(R.getState()); const log = [];
 const W = (name) => { let f; try { f = eval(name); } catch (er) { return () => {}; } if (typeof f !== 'function') return () => {}; const g = function () { const a = st(); const r = f.apply(this, arguments); const b = st(); if (a !== b) log.push(name); return r; }; try { eval(name + ' = g'); } catch (er) { return () => {}; } return () => eval(name + ' = f'); };
 const names = ['simGame', 'newsPush', 'intlAfter', 'kmLog', 'japanSquad', 'japanTeam', 'intlPick', 'fameGain', 'ensureAb', 'exAdd', 'meNews', 'hist', 'mkSynth', 'ovrOf', 'spvOf', 'rpvOf', 'intlStore', 'meLine'];
 const un = names.map(W); const s0 = st(); let e; try { e = window.__intl2.run('wbc', 2023, 'rng'); } finally { un.forEach(u => u()); }
 return JSON.stringify({ changed: s0 !== st(), by: [...new Set(log)], counts: log.reduce((o, n) => (o[n] = (o[n] || 0) + 1, o), {}) }); })()`));
process.exit(0);
