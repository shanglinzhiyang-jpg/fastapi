// 強さの釣り合い：同じ年の大会を種を変えて n 回。node bal.js <HD> <MODS> <leagueYear> <kind> <y> <n>
const path = require('path'), fs = require('fs'); const [HD, MODS, LY, KIND, Y, NN] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
for (const f of fs.readdirSync(MODS).filter(f => /^tm_.*\.js$/.test(f)).sort()) h.ev(fs.readFileSync(path.join(MODS, f), 'utf8'));
h.newSeason({ team: 'G', year: +LY, leagueYear: +LY }); h.advanceExactGames(1); if (process.env.OFF) h.ev('window.__intl2.setOff(' + process.env.OFF + ',' + (process.env.K || 1) + ')');
const t0 = process.hrtime.bigint(); const R = { champ: 0, w: 0, l: 0, rs: 0, ra: 0, res: {}, big: 0, oppRs: 0, oppG: 0 };
for (let i = 0; i < +NN; i++) {
  const r = JSON.parse(h.ev(`JSON.stringify((function(){ const x = window.__intl2.run(${JSON.stringify(KIND)}, ${+Y}, (process.env.SP || 's') + '${i}'); const e = x.e; return { res: e.result, champ: e.champ, g: e.games.map(g => [g.win ? 1 : 0, g.hs, g.as]), og: e.stages.flatMap(s => s.g).filter(r => r[0] !== '日本' && r[1] !== '日本').map(r => r[2] + r[3]) }; })())`));
  R.res[r.res] = (R.res[r.res] || 0) + 1; if (r.champ) R.champ++; for (const g of r.g) { R.w += g[0]; R.l += 1 - g[0]; R.rs += g[1]; R.ra += g[2]; if (g[1] >= 15) R.big++; } for (const x of r.og) { R.oppRs += x; R.oppG++; }
}
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
console.log(JSON.stringify({ n: +NN, champPct: R.champ / NN, winPct: R.w / (R.w + R.l), rsG: R.rs / (R.w + R.l), raG: R.ra / (R.w + R.l), big15: R.big, otherRunsPerGame: R.oppRs / Math.max(1, R.oppG), res: R.res, msPerTourney: Math.round(ms / NN), errors: (h.errors || []).slice(0, 3) }));
process.exit(0);
