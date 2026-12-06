// P6：結果をくらべる表。node bp7_cmp.js <legacy の json をカンマで> <結果の json ...>
const fs = require('fs');
const [legs, ...files] = process.argv.slice(2);
const K = ['AVG', 'BABIP', 'HRPA', 'D2PA', 'D3PA', 'EperG', 'GDPperG', 'SFperG', 'RperG', 'KPA', 'BBPA'];
const ex = s => ({ ...Object.fromEntries(K.map(k => [k, s[k]])), GB: +(s.GB / (s.GB + s.FB + s.LD)).toFixed(3), LD: +(s.LD / (s.GB + s.FB + s.LD)).toFixed(3), IFHH: +(s.IFH / s.H).toFixed(3), SB: +(s.SB / s.games).toFixed(3) });
const avg = a => { const o = {}; for (const k of Object.keys(a[0])) o[k] = +(a.reduce((s, x) => s + x[k], 0) / a.length).toFixed(4); return o; };
const L = avg(legs.split(',').map(f => ex(JSON.parse(fs.readFileSync(f, 'utf8')).stats)));
const cols = Object.keys(L);
const pad = (s, n) => String(s).padStart(n);
console.log(pad('', 14) + cols.map(c => pad(c, 8)).join(''));
console.log(pad('legacy', 14) + cols.map(c => pad(L[c], 8)).join(''));
for (const f of files) {
  let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log(f, '読めない'); continue; }
  if (!j.stats) { console.log(f, 'ERR', String(j.err).slice(0, 200)); continue; }
  const s = ex(j.stats); const lbl = (j.label || f).slice(0, 13);
  console.log(pad(lbl, 14) + cols.map(c => pad(s[c], 8)).join(''));
  console.log(pad('  差', 14) + cols.map(c => { const d = s[c] - L[c], r = L[c] ? d / L[c] : 0; return pad((d >= 0 ? '+' : '') + (Math.abs(L[c]) < 0.5 ? d.toFixed(3) : (r * 100).toFixed(0) + '%'), 8); }).join(''));
  if (j.balls && j.balls.byType) { const b = j.balls, t = Object.entries(b.byType).map(([k, T]) => { const H = ['1B', '1Bi', '2B', '3B'].reduce((s, c) => s + (T.phys[c] || 0), 0); return `${k} ${(T.n / b.n).toFixed(2)} H${(H / T.n).toFixed(3)} HR${((T.phys.HR || 0) / T.n).toFixed(3)}`; }).join(' | '); console.log('      ' + t + `  ${j.sec}s`); }
}
