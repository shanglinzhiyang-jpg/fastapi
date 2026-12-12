const path = require('path'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(process.argv[3]); const N = h._N(), T = N.L.teams.T, S = N.S, Pp = h.ev('Pp'), P = N.L.players || N.P;
  const pl = id => (h.ev('PL') || {})[id];
  const K = N.mgr && N.mgr.T || {}; process.stdout.write('mgr ' + JSON.stringify({ rot: K.rot, cl: K.cl }).slice(0, 300) + '\n');
  for (const id of T.pit) { const ps = S.ps[id] || []; const p = h._pl ? h._pl(id) : null; process.stdout.write([id, p && p.n, p && p.role, 'G', ps[Pp.G], 'GS', ps[Pp.GS], 'SV', ps[Pp.SV], 'OUT', ps[Pp.OUT], 'ER', ps[Pp.ER]].join(' ') + '\n'); }
  process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
