// 試合の中の乱数（leadGame の4本の流れ）を1回ずつ記録して、続けた場合と読み直した場合の最初の違いを探す
const path = require('path');
const [hdir, save, d0 = '2', maxN = '200000'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memsr_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
const inst = H => { H.w.__sr = []; H.w.__srStack = () => String(new Error().stack).split('\n').slice(3, 9).map(s => s.trim().replace(/\(.*[\/\\]/, '(').replace(/^at /, '')).join(' < ');
  H.ev(`(()=>{ const L = window.__sr, MX = ${+maxN}; let gi = 0; const lg0 = leadGame; leadGame = function (seed) { const g = lg0.apply(this, arguments); const id = gi++; if (id === 0) for (const k of ['rules', 'ai', 'pitch', 'bat']) { const f = g[k]; g[k] = function () { const v = f.apply(this, arguments); if (L.length < MX) L.push(k + ' ' + v.toFixed(6) + ' | ' + window.__srStack()); return v; }; } return g; }; return 1; })()`); };
inst(A); inst(B); A._day(); B._day();
const la = A.w.__sr, lb = B.w.__sr; let i = 0; while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
console.log(JSON.stringify({ na: la.length, nb: lb.length, firstDiff: i, a: la.slice(Math.max(0, i - 3), i + 3), b: lb.slice(Math.max(0, i - 3), i + 3) }, null, 1));
process.exit(0);
