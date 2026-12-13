// 納品131：headless178（ダブルヘッダーの直し）で流しなおした結果が、headless177（凍結）の結果と同じかを比べる。使い方: node eq178.js <out.json> <a.json>:<b.json> ...
// 比べるもの：台帳（試合ごとの番号・日・種・sig・試した数・選んだ試行・結果）、E・tries・rebuilds・la、status・final.result・条件ごとの値と状態、verify の合否
const fs = require('fs'); const [OUT, ...pairs] = process.argv.slice(2); const rows = [];
const key = r => ({ E: r.E, tries: r.used && r.used.tries, rebuilds: r.used && r.used.rebuilds, la: (r.used && r.used.la) || 0, laChanged: (r.used && r.used.laChanged) || 0, status: r.start && r.start.status, result: r.start && r.start.final && r.start.final.result,
  conds: r.start && r.start.final ? r.start.final.conditions.map(c => [c.id, c.value, c.status]) : null, ledger: (r.ledger || []).map(g => [g.g, g.date, g.seed, g.sig, g.tried, g.try, g.res, g.how]), verify: !!(r.verify && r.verify.ok), extra: (r.used && r.used.extraGames) || 0 });
for (const p of pairs) { const [a, b] = p.split(':'); let A, B; try { A = JSON.parse(fs.readFileSync(a, 'utf8')); B = JSON.parse(fs.readFileSync(b, 'utf8')); } catch (e) { rows.push({ a, b, missing: true }); continue; }
  const ka = key(A), kb = key(B); const diff = Object.keys(ka).filter(k => JSON.stringify(ka[k]) !== JSON.stringify(kb[k]));
  rows.push({ a, b, same: diff.length === 0, diff, games: ka.ledger.length, E: [ka.E, kb.E], status: [ka.status, kb.status] }); }
const out = { n: rows.length, same: rows.filter(r => r.same).length, rows }; fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
for (const r of rows) console.log(r.missing ? 'MISSING ' + r.a + ' ' + r.b : `${r.same ? 'SAME' : 'DIFF ' + r.diff.join(',')} games ${r.games} E ${r.E} ${r.status} ${r.b}`); console.log(`same ${out.same}/${out.n}`); process.exit(0);
