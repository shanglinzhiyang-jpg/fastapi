// 直しを入れたうえで、ゲーム全体の乱数（RND）の使い方が最初にずれる所を探す
const path = require('path');
const [hdir, save, d0 = '2', fixes = 'tpace'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const FIX = require('./x_memfixes.js');
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memdiv6_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp); for (const f of fixes.split(',').filter(Boolean)) { B._act(); FIX[f](B); }
const tap = H => { const f = H.w.__rng, log = []; f.tr = () => { if (log.length < 600000) { const st = String(new Error().stack).split('\n').slice(3, 9).map(s => s.trim().replace(/\(.*[\/\\]/, '(').replace(/^at /, '')).join(' < '); log.push(st); } }; H._act(); return log; };
const la = tap(A); A._day(); const lb = tap(B); B._day();
let i = 0; while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
console.log(JSON.stringify({ callsA: la.length, callsB: lb.length, firstDiff: i, a: la.slice(Math.max(0, i - 2), i + 3), b: lb.slice(Math.max(0, i - 2), i + 3) }, null, 1));
process.exit(0);
