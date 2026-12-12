// 使い方: node cmp_ledger.js <dirA> <dirB>  … 2 つのキャンペーンの台帳（試合ごとの決定）が同じかを比べる
const fs = require('fs'), path = require('path');
const rd = d => JSON.parse(fs.readFileSync(path.join(d, 'campaign.json'), 'utf8'));
const A = rd(process.argv[2]), B = rd(process.argv[3]);
const K = ['g', 'date', 'round', 'opp', 'rs', 'ra', 'res', 'seed', 'try', 'tried', 'rebuilt', 'how', 'sig', 'rng', 'phi', 'ei'];
const diffs = [];
const n = Math.max(A.ledger.length, B.ledger.length);
for (let i = 0; i < n; i++) {
  const a = A.ledger[i] || {}, b = B.ledger[i] || {};
  for (const k of K) { const x = JSON.stringify(a[k]), y = JSON.stringify(b[k]); if (x !== y) diffs.push({ i, k, a: x && x.slice(0, 80), b: y && y.slice(0, 80) }); }
}
const top = ['status'].map(k => [k, A[k], B[k]]).concat([['tries', A.used.tries, B.used.tries], ['rebuilds', A.used.rebuilds, B.used.rebuilds], ['sv', (A.spec || {}).searchVersion, (B.spec || {}).searchVersion]]);
const topD = top.filter(([k, x, y]) => JSON.stringify(x) !== JSON.stringify(y));
console.log(JSON.stringify({ games: [A.ledger.length, B.ledger.length], same: diffs.length === 0 && topD.length === 0, nDiff: diffs.length, topDiff: topD, first: diffs.slice(0, 6) }));
process.exit(0);
