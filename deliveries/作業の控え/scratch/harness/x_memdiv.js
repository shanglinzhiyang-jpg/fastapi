// 「続けて進めた」と「セーブから読み直して進めた」で、乱数の使い方が最初にずれる所を探す（区切り7の調査）
// node x_memdiv.js <headlessDir> <saveAtStart.json> [days0] [maxCalls]
const path = require('path'), fs = require('fs');
const [hdir, save, d0 = '2', maxC = '400000'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memdiv_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
const tap = (H, tag) => { const f = H.w.__rng, log = []; f.tr = () => { if (log.length < +maxC) { const st = String(new Error().stack).split('\n').slice(3, 8).map(s => s.trim().replace(/\(.*[\/\\]/, '(').replace(/^at /, '')).join(' < '); log.push(st); } }; H._act(); return log; };
const la = tap(A, 'A'); A._day(); const lb = tap(B, 'B'); B._day();
let i = 0; while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
const rs = H => JSON.stringify(H._rngState());
console.log(JSON.stringify({ callsA: la.length, callsB: lb.length, firstDiff: i, same: i === la.length && la.length === lb.length, rngSame: rs(A) === rs(B), a: la.slice(Math.max(0, i - 3), i + 4), b: lb.slice(Math.max(0, i - 3), i + 4) }, null, 1));
process.exit(0);
