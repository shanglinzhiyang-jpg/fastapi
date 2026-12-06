const path = require('path');
const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const H = new DotHeadless({ seed: 5, quiet: true }); const D = H.ev('kmParse')();
let nOld = 0, tot = 0; const out = [];
for (const [k, e] of Object.entries(D)) { const all = [...e.b, ...e.p]; const m = {}; for (const x of all) if (x.num != null) (m[x.num] = m[x.num] || []).push(x.n + (x.farm ? '(2)' : '')); const d = Object.entries(m).filter(([, v]) => v.length > 1); if (d.length) { tot++; if (process.argv[3] && process.argv[3].split(',').includes(k)) out.push([k, d]); else nOld++; if (out.length < 3 && !process.argv[3]) out.push([k, d]); } }
console.log('teams with dup numbers', tot, 'old', nOld, 'of', Object.keys(D).length); console.log(JSON.stringify(out));
process.exit(0);
