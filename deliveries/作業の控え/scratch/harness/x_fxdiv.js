const path = require('path');
const [hdir, save, d0 = '3'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const A = new DotHeadless({ seed: 7, quiet: true }); A.loadSave(save); const B = new DotHeadless({ seed: 7, quiet: true }); B.loadSave(save);
B._N().fxr = 123456789; A._N().fxr = 987654321;
for (let d = 0; d < +d0; d++) { A._day(); B._day(); }
const tap = H => { const f = H.w.__rng, log = []; f.tr = () => { if (log.length < 400000) log.push(String(new Error().stack).split('\n').slice(3, 11).map(s => s.trim().replace(/\(.*[\/\\]/, '(').replace(/^at /, '')).join(' < ')); }; H._act(); return log; };
const la = tap(A); A._day(); const lb = tap(B); B._day();
let i = 0; while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
console.log(JSON.stringify({ na: la.length, nb: lb.length, firstDiff: i, a: la.slice(Math.max(0, i - 1), i + 2), b: lb.slice(Math.max(0, i - 1), i + 2) }, null, 1));
process.exit(0);
