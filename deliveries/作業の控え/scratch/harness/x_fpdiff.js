const path = require('path'), fs = require('fs');
const { AiDirect } = require(path.resolve(process.argv[2]) + '/ai-direct.js');
const save = process.argv[3];
const diff = (a, b, p, out) => { if (out.length > 20) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); } else out.push([p, String(JSON.stringify(a)).slice(0, 80), String(JSON.stringify(b)).slice(0, 80)]); };
(async () => {
  const D = new AiDirect({ save, mode: 'continuous', resident: true, diag: () => {} });
  const r = await D.run('advance', { games: 1, report: 'none' }); console.log('adv', r.ok, r.error);
  const H = D._cache && D._cache.H; const saved = JSON.parse(fs.readFileSync(save, 'utf8')).state;
  const out0 = []; diff(saved, JSON.parse(JSON.stringify(H.G.state)), 'st', out0); console.log('immediately', JSON.stringify(out0));
  await new Promise(r => setTimeout(r, 1500));
  const out1 = []; diff(saved, JSON.parse(JSON.stringify(H.G.state)), 'st', out1); console.log('after 1.5s', JSON.stringify(out1));
  process.exit(0);
})();
