const path = require('path'); const [hdir, save, nd] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 3, quiet: true }); await H.run({ command: 'loadSave', args: { path: save } });
  const C = {}; const o = H.ev('evPush'); H.w.__evw = function (N, id, opt) { C[id] = (C[id] || 0) + 1; return o.apply(this, arguments); }; H.ev('evPush = window.__evw');
  const N = H._N(); console.log('mgr', !!(N.mgr && N.mgr.team), 'solo', !!H.ev('CUR_G') && H.ev('CUR_G').solo, 'evc', JSON.stringify(N.opt && N.opt.evc));
  for (let i = 0; i < Number(nd); i++) H._day();
  const N2 = H._N(); console.log('pushed', JSON.stringify(C), 'evq', (N2.evq || []).length, 'cats', JSON.stringify(Object.fromEntries(Object.keys(C).map(k => [k, H.ev('SOLO_EV_CAT')[k] || 'game'])))); process.exit(0); })();
