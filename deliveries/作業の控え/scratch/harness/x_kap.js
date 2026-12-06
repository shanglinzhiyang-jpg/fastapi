const path = require('path'), crypto = require('crypto');
const [hdir, save, upto = '4'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const tmp = path.join(path.dirname(path.resolve(save)), 'kap_mid.json');
const A = mk(); A.loadSave(save); let B = mk(); B.loadSave(save);
for (let d = 1; d < +upto; d++) { A._day(); B._day(); B.exportSave(tmp); B = mk(); B.loadSave(tmp); }
const h = s => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 8);
const inst = H => { H.w.__kap = []; H.w.__kapTr = (a, c, v) => { if (H.w.__kap.length < 200000) H.w.__kap.push([h(JSON.stringify(a)), c.length, String(v).slice(0, 30), String(new Error().stack).split('\n').slice(3, 7).map(s => s.trim().replace(/\(.*/, '').replace(/^at /, '')).join('<')]); }; };
inst(A); inst(B); A._day(); B._day();
const a = A.w.__kap, b = B.w.__kap; let i = 0; while (i < a.length && i < b.length && JSON.stringify(a[i]) === JSON.stringify(b[i])) i++;
console.log(JSON.stringify({ na: a.length, nb: b.length, firstDiff: i, a: a.slice(Math.max(0, i - 1), i + 2), b: b.slice(Math.max(0, i - 1), i + 2) }, null, 1));
process.exit(0);
