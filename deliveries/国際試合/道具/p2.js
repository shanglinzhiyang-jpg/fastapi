const path = require('path'), fs = require('fs'); const [HD, MODS, Y] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
for (const f of fs.readdirSync(MODS).filter(f => /^tm_.*\.js$/.test(f)).sort()) h.ev(fs.readFileSync(path.join(MODS, f), 'utf8'));
h.newSeason({ team: 'G', year: +Y, leagueYear: +Y });
console.log(JSON.stringify(h.getState().date), h.ev(`window.__game.state.npb.S ? window.__game.state.npb.S.y : 'noS'`));
h.advanceExactGames(1);
console.log(JSON.stringify(h.getState().date), h.ev(`(function(){ const N = window.__game.state.npb; return JSON.stringify({ y: N.S.y, md: N.S.curMd, IH: (N.IH||[]).map(e => [e.y, e.kind, e.result, e.v2 || 0]), mg: intlStore(N).mg }); })()`));
process.exit(0);
