const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2008, leagueYear: 2008 });
console.log(JSON.stringify(h.ev(`(function(){ const N = window.__game.state.npb; return { mgr: N.mgr ? Object.keys(N.mgr) : null, team: N.mgr && N.mgr.team, hist: N.mgr && N.mgr.hist, km: kmOn(N), H: N.H.length, cpu: Object.entries(N.L.mgr||{}).slice(0,3), md: N.S && N.S.curMd, y: N.S && N.S.y, IH: (N.IH||[]).length, me: !!N.me }; })()`)));
const t0=Date.now(); h.finishSeason && 0;
process.exit(0);
