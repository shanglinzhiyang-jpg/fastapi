const path = require('path');
const [hdir, save, d0 = '2', bid = 'p211', pid = 'p41'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memmodel_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
for (const H of [A, B]) { H.w.__MDBG = [bid, pid]; H.w.__MDBG_L = []; }
A._day(); B._day();
const a = A.w.__MDBG_L[0], b = B.w.__MDBG_L[0]; const oa = JSON.parse(a || '{}'), ob = JSON.parse(b || '{}');
const ks = [...new Set([...Object.keys(oa), ...Object.keys(ob)])].filter(k => JSON.stringify(oa[k]) !== JSON.stringify(ob[k]));
console.log(JSON.stringify({ na: A.w.__MDBG_L.length, nb: B.w.__MDBG_L.length, diff: ks.map(k => [k, JSON.stringify(oa[k]).slice(0, 300), JSON.stringify(ob[k]).slice(0, 300)]) }, null, 1));
process.exit(0);
