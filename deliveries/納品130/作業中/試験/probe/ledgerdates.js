// 使い方: node ledgerdates.js <HD> <save> <campaignDir>... … 台帳の節（round）から実際の日付を出す
const path = require('path'), fs = require('fs'); const { DotHeadless } = require(path.join(process.argv[2], 'headless-api.js'));
const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(process.argv[3]); const S = h._N().S, rd = h.ev('rdMD');
for (const d of process.argv.slice(4)) { const C = JSON.parse(fs.readFileSync(path.join(d, 'campaign.json'), 'utf8'));
  const ds = C.ledger.map(g => { const m = rd(S, g.round); return `${String(m.m).padStart(2, '0')}-${String(m.d).padStart(2, '0')}`; });
  process.stdout.write(`${d} ${C.spec.period ? JSON.stringify(C.spec.period) : ''} G=${C.G} out=${ds.filter(x => x > '05-31').length} last=${ds[ds.length - 1]} ${ds.join(' ')}\n`); }
process.exit(0);
