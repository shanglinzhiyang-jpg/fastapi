// 台帳から、同じ日に次の試合がある試合（ダブルヘッダーの1試合目＝振替試合の候補が残る）を確定した直後の試行の数と、探索の途中の点を出す
const c = JSON.parse(require('fs').readFileSync(process.argv[2] + '/campaign.json', 'utf8')); const L = c.ledger; let cum = 0; const out = [];
for (let i = 0; i < L.length; i++) { cum += Number(L[i].tried); if (L[i + 1] && L[i + 1].date === L[i].date) out.push({ kind: 'dh1', g: L[i].g, date: L[i].date, tries: cum }); }
let c2 = 0; for (let i = 0; i < L.length; i++) { if (Number(L[i].tried) >= 20) { out.push({ kind: 'mid', g: L[i].g, date: L[i].date, tries: c2 + Math.floor(Number(L[i].tried) / 2) }); break; } c2 += Number(L[i].tried); }
process.stdout.write(out.map(x => `${x.kind}:${x.g}:${x.date}:${x.tries}`).join(' ') + '\n'); process.exit(0);
