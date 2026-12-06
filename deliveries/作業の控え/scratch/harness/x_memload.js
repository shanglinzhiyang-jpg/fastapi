// 読みこむだけで状態が変わるか（A を書き出す → B が読む → B をすぐ書き出す → 比べる）
const path = require('path'), fs = require('fs');
const [hdir, save, d0 = '2'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const fa = path.join(path.dirname(path.resolve(save)), 'ml_a.json'), fb = path.join(path.dirname(path.resolve(save)), 'ml_b.json');
A.exportSave(fa); const ja = JSON.parse(fs.readFileSync(fa)).state;
const B = mk(); B.loadSave(fa); B.exportSave(fb); const jb = JSON.parse(fs.readFileSync(fb)).state;
const A2 = JSON.parse(JSON.stringify(A.G.state));
const diffs = []; (function cmp(a, b, p) { if (diffs.length > 40) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) cmp(a[k], b[k], p + '.' + k); return; } diffs.push([p, JSON.stringify(a) === undefined ? 'undef' : JSON.stringify(a).slice(0, 100), JSON.stringify(b) === undefined ? 'undef' : JSON.stringify(b).slice(0, 100)]); })(ja, jb, 'state');
const d2 = []; (function cmp(a, b, p) { if (d2.length > 20) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) cmp(a[k], b[k], p + '.' + k); return; } d2.push([p, String(JSON.stringify(a)).slice(0, 100), String(JSON.stringify(b)).slice(0, 100)]); })(ja, A2, 'state');
console.log(JSON.stringify({ loadChanges: diffs, exportVsMemoryA: d2, rngA: A._rngState(), rngB: B._rngState(), clockA: A.w.__detGet(), clockB: B.w.__detGet() }, null, 1).slice(0, 9000));
process.exit(0);
