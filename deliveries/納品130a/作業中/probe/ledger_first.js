// 2 つの区切りのフォルダの台帳を、両方にある試合まで比べ、最初に違う試合と違う項目を出す（途中でも使える。試験の道具）
const fs = require('fs'), path = require('path'); const [A, B] = process.argv.slice(2);
const rd = d => { try { return JSON.parse(fs.readFileSync(path.join(d, 'campaign.json'), 'utf8')); } catch (e) { return null; } };
const a = rd(A), b = rd(B); if (!a || !b) { process.stdout.write(JSON.stringify({ wait: true }) + '\n'); process.exit(0); }
const F = ['g', 'date', 'seed', 'try', 'tried', 'sig', 'how', 'res', 'rs', 'ra', 'rng', 'lineup', 'sp'];
const n = Math.min(a.ledger.length, b.ledger.length); let first = null, fields = [];
for (let i = 0; i < n; i++) { const x = a.ledger[i], y = b.ledger[i]; const f = F.filter(k => JSON.stringify(x[k]) !== JSON.stringify(y[k])); if (f.length) { first = i + 1; fields = f.map(k => [k, JSON.stringify(x[k]).slice(0, 120), JSON.stringify(y[k]).slice(0, 120)]); break; } }
process.stdout.write(JSON.stringify({ lenA: a.ledger.length, lenB: b.ledger.length, compared: n, first, fields }) + '\n'); process.exit(0);
