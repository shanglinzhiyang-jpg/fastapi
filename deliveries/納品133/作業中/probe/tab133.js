// 納品133：cmdf133.js の出力から、区分ごとの表・組ごとの表・時間の合計を出す。使い方: node tab133.js <cmdf133.json>
const o = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const M = ['C', 'D', 'G4', 'G5'], F = ['FS', 'FD', 'FC', 'FE', 'FL', 'FF'];
const tot = {}; for (const m of M) tot[m] = { n: 0, hard: 0, hh: 0, all: 0, E: 0, sec: 0, la: 0, laChanged: 0 };
for (const f of F) { const r = o.byFam[f]; const cells = M.map(m => { const a = r[m]; if (!a) return '−'; for (const k in tot[m]) tot[m][k] += a[k] || 0; return `${a.hard}・${a.hh}・${a.all}／${a.E.toLocaleString()}`; }); console.log(`| ${f} | ${r.C.n} | ${cells.join(' | ')} |`); }
console.log('| 合計 | ' + tot.C.n + ' | ' + M.map(m => `${tot[m].hard}・${tot[m].hh}・${tot[m].all}／${tot[m].E.toLocaleString()}`).join(' | ') + ' |');
console.log('| 時間の合計（秒） | ' + tot.C.n + ' | ' + M.map(m => tot[m].sec.toLocaleString()).join(' | ') + ' |');
console.log('| 先読み（試合／決定を変えた） | ' + tot.C.n + ' | ' + M.map(m => `${tot[m].la}／${tot[m].laChanged}`).join(' | ') + ' |');
process.exit(0);
