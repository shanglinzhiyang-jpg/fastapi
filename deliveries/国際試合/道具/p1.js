const path = require('path'), fs = require('fs'); const [HD, MODS, Y, KIND, TEAM] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
for (const f of fs.readdirSync(MODS).filter(f => /^tm_.*\.js$/.test(f)).sort()) h.ev(fs.readFileSync(path.join(MODS, f), 'utf8'));
h.newSeason({ team: TEAM || 'G', year: +Y, leagueYear: +Y });
h.advanceExactGames(1); const t0 = Date.now();
const r = h.ev(`(function(){ const st0 = window.__rng && window.__rng.getState ? JSON.stringify(window.__rng.getState()) : ''; const x = window.__intl2.run(${JSON.stringify(KIND)}); const st1 = window.__rng && window.__rng.getState ? JSON.stringify(window.__rng.getState()) : ''; const e = x.e; return { rngSame: st0 === st1, res: e.result, n: e.games.length, games: e.games.map(g => g.lab + ' ' + (g.win ? '○' : '●') + g.hs + '-' + g.as + ' ' + g.opp + (g.tb ? 'TB' : '')), stages: e.stages.map(s => s.lab + ':' + s.type + ':' + s.g.length + (s.st ? ' [' + s.st.map(r => r[0] + r[1] + '-' + r[2]).join(',') + ']' : '') + (s.ord ? ' {' + s.ord.join(',') + '}' : '')), mgr: e.mgr, aw: e.aw && e.aw.mvp, bn: e.aw && e.aw.bn.length, size: JSON.stringify(e).length, gd0: { ls: e.gd[0].ls, r: e.gd[0].r, h: e.gd[0].h, e: e.gd[0].e, inn: e.gd[0].inn, jb: e.gd[0].jb.length, jp: e.gd[0].jp.length } }; })()`);
r.ms = Date.now() - t0; r.errors = (h.errors || []).slice(0, 5);
console.log(JSON.stringify(r, null, 1).slice(0, 6000)); process.exit(0);
