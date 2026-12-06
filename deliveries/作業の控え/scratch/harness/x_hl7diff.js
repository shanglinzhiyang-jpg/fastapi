const path = require('path');
const [hdir, save] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const diff = (a, b, p, out) => { if (out.length > 10) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); } else out.push([p, String(JSON.stringify(a)).slice(0, 60), String(JSON.stringify(b)).slice(0, 60)]); };
(async () => { const H = new DotHeadless({ seed: 11, quiet: true }); await H.run({ command: 'loadSave', args: { path: save } }); await H.run({ command: 'advanceGames', args: { n: 3 } });
  const raw0 = JSON.parse(JSON.stringify(H.G.state)), img0 = JSON.parse(H.saveText()).state;
  const _d = H._day.bind(H); let c = 0; H._day = function () { if (++c === 2) throw new Error('x'); return _d(); }; const r = await H.run({ command: 'advanceGames', args: { n: 5 } }); H._day = _d;
  const raw1 = JSON.parse(JSON.stringify(H.G.state)), img1 = JSON.parse(H.saveText()).state; const d1 = [], d2 = []; diff(raw0, raw1, 'raw', d1); diff(img0, img1, 'img', d2);
  console.log(r.ok, JSON.stringify(d1), 'IMG', JSON.stringify(d2)); process.exit(0); })();
