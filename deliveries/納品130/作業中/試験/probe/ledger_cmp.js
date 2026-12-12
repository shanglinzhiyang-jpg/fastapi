// 2つの区切りのフォルダの台帳（種・選んだ試行・試した回数・結果の要約 sig・日付）と条件の結果を比べる（試験の道具）
const fs = require('fs'), path = require('path'); const [A, B] = process.argv.slice(2);
const rd = d => JSON.parse(fs.readFileSync(path.join(d, 'campaign.json'), 'utf8'));
const a = rd(A), b = rd(B); const k = g => JSON.stringify([g.g, g.seed, g.try, g.tried, g.sig, g.how, g.date, g.res, g.rs, g.ra]);
const la = a.ledger.map(k), lb = b.ledger.map(k); const diff = []; for (let i = 0; i < Math.max(la.length, lb.length); i++) if (la[i] !== lb[i]) diff.push(i + 1);
const st = x => JSON.stringify((x.st || []).map(s => [s.sum, s.best, s.occ]));
process.stdout.write(JSON.stringify({ A, B, games: [la.length, lb.length], ledgerSame: diff.length === 0, diffGames: diff.slice(0, 10), triesA: a.used && a.used.tries, triesB: b.used && b.used.tries, statusA: a.status, statusB: b.status, condSame: st(a) === st(b) }) + '\n');
