// 納品131：組の台帳を方法ごとに並べる（試合ごとの試行の数・先読み・sig の頭）。node led4.js <dir> <set> <m1,m2,...>
const fs = require('fs'); const [D, SET, MS] = process.argv.slice(2); const ms = MS.split(',');
const ls = ms.map(m => JSON.parse(fs.readFileSync(`${D}/${SET}_${m}.json`)).ledger); const n = Math.max(...ls.map(l => l.length));
console.log('  g ' + ms.map(m => m.padStart(20)).join(' '));
for (let i = 0; i < n; i++) console.log(String(i + 1).padStart(3), ms.map((m, j) => { const g = ls[j][i]; if (!g) return '-'.padStart(20); const la = g.la ? '/la' + (g.la.E != null ? g.la.E : g.la.games != null ? g.la.games : '?') + (g.la.changed ? '*' : '') : ''; return (String(g.tried) + la + ' ' + String(g.sig).slice(0, 6)).padStart(20); }).join(' '));
process.exit(0);
