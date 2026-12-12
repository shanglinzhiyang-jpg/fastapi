const { DotHeadless } = require(process.argv[2] + '/headless-api.js');
const h = new DotHeadless({ seed: 1, quiet: true });
h.loadSave(process.argv[3]);
const N = h._N(), T = N.L.teams['T'];
const o = { keys: Object.keys(T), bat: T.bat && T.bat.length, pit: T.pit && T.pit.length };
for (const k of Object.keys(T)) { const v = T[k]; if (Array.isArray(v)) o['arr_' + k] = v.length + ':' + JSON.stringify(v.slice(0, 3)); }
o.mgrKeys = Object.keys(N.mgr); o.lk = N.mgr.lk; o.cl = N.mgr.cl; o.rot = N.mgr.rot; o.ord = N.mgr.ord && Object.keys(N.mgr.ord);
o.p78 = (({ team, pos, role, inj, susp, farm, f, lv }) => ({ team, pos, role, inj, susp, farm, f, lv }))(N.L.players.p78);
o.farmKeys = Object.keys(N).filter(k => /farm|fm|f2/i.test(k));
o.S_keys = Object.keys(N.S).slice(0, 80);
process.stdout.write(JSON.stringify(o, null, 1) + '\n'); process.exit(0);
