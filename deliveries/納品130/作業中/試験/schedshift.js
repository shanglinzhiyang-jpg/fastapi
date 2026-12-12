// 使い方: node schedshift.js <campaignDir>...  … 予定の日程（sched）と実際に行った試合（ledger）を比べる
const fs = require('fs'), path = require('path');
for (const d of process.argv.slice(2)) {
  let C; try { C = JSON.parse(fs.readFileSync(path.join(d, 'campaign.json'), 'utf8')); } catch (e) { continue; }
  const L = C.ledger || [], sc = C.sched || []; const diff = [];
  L.forEach((g, i) => { const s = sc[i] || {}; if (g.opp !== s.opp || g.home !== s.home || g.round !== s.round) diff.push(`${i + 1}:${s.round}/${s.date}/${s.opp}${s.home ? 'h' : 'a'}→${g.round}/${g.opp}${g.home ? 'h' : 'a'}`); });
  process.stdout.write(`${d} games=${L.length} shifted=${diff.length} ${diff.slice(0, 6).join(' ')}\n`);
}
process.exit(0);
