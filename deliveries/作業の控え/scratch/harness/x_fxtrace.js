// 演出の乱数を引いた場所を1回ずつ記録して、続けた場合と毎日読みこみ直した場合で最初に違う所を探す
const path = require('path');
const [hdir, save, upto = '4'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const tmp = path.join(path.dirname(path.resolve(save)), 'fxt_mid.json');
const A = mk(); A.loadSave(save); let B = mk(); B.loadSave(save);
for (let d = 1; d < +upto; d++) { A._day(); B._day(); B.exportSave(tmp); B = mk(); B.loadSave(tmp); }
const inst = H => { H.w.__fx = []; H.w.__fxs = () => String(new Error().stack).split('\n').slice(3, 10).map(s => s.trim().replace(/\(.*[\/\\]/, '(').replace(/^at /, '')).join(' < ');
  H.ev(`(()=>{ const o = fxRand; fxRand = function (N) { const f = o(N); return () => { const v = f(); if (window.__fx.length < 300000) window.__fx.push(v.toFixed(6) + ' | ' + window.__fxs()); return v; }; }; return 1; })()`); };
console.log('fx at start of day', upto, A._N().fxr === B._N().fxr, 'state', JSON.stringify(A.G.state) === JSON.stringify(B.G.state));
inst(A); inst(B); A._day(); B._day();
const a = A.w.__fx, b = B.w.__fx; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
console.log(JSON.stringify({ na: a.length, nb: b.length, firstDiff: i, a: a.slice(Math.max(0, i - 1), i + 2), b: b.slice(Math.max(0, i - 1), i + 2) }, null, 1));
process.exit(0);
