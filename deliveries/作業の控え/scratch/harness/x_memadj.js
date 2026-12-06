const path = require('path');
const [hdir, save, d0 = '2', bid = 'p211', pid = 'p41'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memadj_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
const inst = H => { H.w.__adj = []; H.ev(`(()=>{ const L = window.__adj, me = (b, p) => b && p && b.id === ${JSON.stringify(bid)} && p.id === ${JSON.stringify(pid)};
  const w = (name) => { const f = eval(name); if (typeof f !== 'function') return; const g = function () { const r = f.apply(this, arguments); try { const a = arguments; if (L.length < 60 && (me(a[0], a[1]) || (name === 'p4Form' && a[0] && (a[0].id === ${JSON.stringify(bid)} || a[0].id === ${JSON.stringify(pid)})))) L.push([name, a[0] && a[0].id, JSON.stringify(r)]); } catch (e) { } return r; }; eval(name + ' = g'); };
  for (const n of ['p4Adj', 'p5Adj', 'p4Form']) { try { w(n); } catch (e) { L.push(['ERR', n, String(e)]); } }
  try { const c0 = p5Ctx; p5Ctx = function (N, S, h, a) { const r = c0.apply(this, arguments); try { if ((h === 'G' && a === 'YB') || (h === 'YB' && a === 'G')) L.push(['p5Ctx', h + '-' + a, JSON.stringify(r)]); } catch (e) { } return r; }; } catch (e) { L.push(['ERR', 'p5Ctx', String(e)]); }
  return 1; })()`); };
inst(A); inst(B); A._day(); B._day();
const la = A.w.__adj, lb = B.w.__adj; let i = 0; while (i < la.length && i < lb.length && JSON.stringify(la[i]) === JSON.stringify(lb[i])) i++;
console.log(JSON.stringify({ na: la.length, nb: lb.length, firstDiff: i, a: la.slice(Math.max(0, i - 2), i + 3), b: lb.slice(Math.max(0, i - 2), i + 3) }, null, 1).slice(0, 6000));
process.exit(0);
