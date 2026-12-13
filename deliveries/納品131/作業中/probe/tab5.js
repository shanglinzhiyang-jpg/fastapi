// 納品131：r5 の結果を組×方式の表にする（E／達成）。使い方: node tab5.js <dir> [prefix]
const fs = require('fs'), d = process.argv[2], pre = process.argv[3] || '';
const by = {}; for (const f of fs.readdirSync(d)) { const m = f.match(/^(.*)_(C|B3|D|E|F|S|G|Gnl)\.json$/); if (!m || !f.startsWith(pre)) continue; let r; try { r = JSON.parse(fs.readFileSync(d + '/' + f)); } catch (e) { continue; }
  const fin = r.start && r.start.final; const bt = fin ? fin.byTier : null; const tag = !fin ? '?' : fin.result === 'achieved' ? 'A' : bt[0].met < bt[0].total ? 'h' : bt[1].met < bt[1].total ? 'H' : 'n';
  (by[m[1]] = by[m[1]] || {})[m[2]] = tag + (r.E) + (r.used && r.used.la ? '(' + r.used.la + ')' : ''); }
const ms = ['C', 'B3', 'D', 'E', 'F', 'S', 'G', 'Gnl']; console.log('set'.padEnd(24) + ms.map(m => m.padStart(11)).join(''));
for (const k of Object.keys(by).sort()) console.log(k.padEnd(24) + ms.map(m => (by[k][m] || '-').padStart(11)).join(''));
console.log('A=全部達成 n=HARD・HIGH は達成 H=HIGH 未達 h=HARD 未達、数字=E（括弧=先読み）');
process.exit(0);
