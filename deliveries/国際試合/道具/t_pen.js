// I16 実際のペナント：node t_pen.js <HD> <year> <seed> <out.json>
const path = require('path'), fs = require('fs'); const [HD, Y, SEED, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +SEED }); h.newSeason({ team: 'G', year: +Y, leagueYear: +Y });
const t0 = Date.now(); h.finishSeason();
const r = JSON.parse(h.ev(`(function(){ const N=window.__game.state.npb, S=N.S; const g={}; for (const lg of ['C','P']) for (const r of uStand(S,lg)) g[r.id]=r.w+r.l+(r.t||0); return JSON.stringify({ done:S.done, N:S.N, games:g, ih:(N.IH||[]).filter(e=>e.y===${+Y}).map(e=>[e.kind,e.result,!!e.v2,(e.games||[]).length]) }); })()`));
const per = Object.values(r.games); const R = { year: +Y, seed: +SEED, sec: Math.round((Date.now() - t0) / 1000), ...r, err: h.errors.slice(0, 5), nerr: h.errors.length };
const P = { ok: h.errors.length === 0 && r.done >= r.N && per.length === 12 && per.every(v => v === per[0]) && r.ih.length > 0 && r.ih.every(x => x[2]) };
fs.writeFileSync(OUT, JSON.stringify({ pass: P, R }, null, 1)); console.log(JSON.stringify(P)); process.exit(0);
