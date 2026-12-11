const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const mk = () => { const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1); return h; };
const a = mk(), b = mk(); const q = (h, s) => h.ev(`JSON.stringify(${s})`);
a.ev(`window.__intl2.run('wbc', 2023, 'rng'); 1`);
const P = 'window.__game.state.npb';
const out = { bs: q(a, P + '.S.bs') === q(b, P + '.S.bs'), ps: q(a, P + '.S.ps') === q(b, P + '.S.ps'), st: q(a, P + '.S.st') === q(b, P + '.S.st'), rng: q(a, 'window.__rng.getState()') === q(b, 'window.__rng.getState()'),
  inj: a.ev(`JSON.stringify(Object.values(${P}.L.players).filter(p => p.inj > 0).map(p => p.n + ':' + p.inj))`), injB: b.ev(`JSON.stringify(Object.values(${P}.L.players).filter(p => p.inj > 0).map(p => p.n + ':' + p.inj))`), hurt: a.ev(`JSON.stringify((${P}.IH.slice(-1)[0] || {}).hurt)`) };
console.log(JSON.stringify(out)); process.exit(0);
