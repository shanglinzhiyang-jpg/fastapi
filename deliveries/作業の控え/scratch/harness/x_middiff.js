const fs = require('fs'), path = require('path');
const [hdir, save] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const diff = (a, b, p, out) => { if (out.length > 14) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); } else out.push([p, String(JSON.stringify(a)).slice(0, 100), String(JSON.stringify(b)).slice(0, 100)]); };
(async () => {
  const A = new DotHeadless({ seed: 11, quiet: true }); await A.run({ command: 'loadSave', args: { path: save } });
  for (let i = 0; i < 60; i++) { const pend = Number(A.ev('kmPending')(A.G, A._N())); A._stepGame(); if (pend >= 2) break; }
  const t1 = A.saveText(); const f = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/middiff.json'; fs.writeFileSync(f, t1);
  const B = new DotHeadless({ seed: 11, quiet: true }); await B.run({ command: 'loadSave', args: { path: f } });
  const ja = JSON.parse(t1), jb = JSON.parse(B.saveText()); const d = []; diff(ja, jb, '', d); console.log(JSON.stringify(d, null, 0));
  console.log('rng', A._rngState(), B._rngState(), 'clock', A.w.__detGet && A.w.__detGet(), B.w.__detGet && B.w.__detGet());
  process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
