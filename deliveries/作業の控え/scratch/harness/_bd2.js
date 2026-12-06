const path = require('path');
const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: 11, quiet: true }); await H.run({ command: 'loadSave', args: { path: process.argv[3] } });
  const N = H._N(), S = N.S, B = N.bd, BI = H.ev('B'); const out = [];
  for (const t of Object.keys(N.L.teams)) for (const id of N.L.teams[t].bat) { const r = B.P[id], a = S.bs[id]; if (!r || !a) continue; if (r.pa !== a[BI.PA]) out.push([id, N.L.players[id].n, r.g, r.pa, a[BI.PA], a[BI.G], S.tm.load[id] && S.tm.load[id].n]); }
  console.log(out.length, JSON.stringify(out.slice(0, 8)));
  const outP = []; for (const t of Object.keys(N.L.teams)) for (const id of N.L.teams[t].pit) { const r = B.P[id], E = S.tm.pen[id]; if (!r || !E) continue; if (r.np !== E.np) outP.push([id, r.g, r.np, E.np, E.app + E.gs, (S.ps[id] || [])[H.ev('Pp').NP]]); }
  console.log(outP.length, JSON.stringify(outP.slice(0, 8)));
  console.log('Pp keys', Object.keys(H.ev('Pp')).join(','));
  process.exit(0);
})();
