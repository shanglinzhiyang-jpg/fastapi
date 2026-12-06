// P6：BP-144（リリース判定に、未実装の EXT と既知の制約がすべて書かれているか）
// node bp7_rel.js <P6_REPORT.md> <coverage_open.json> <out.json>
// 報告の「リリース判定」の節に、getPhysicsCoverage の「未対応・一部・簡略・仮・既知の差…」の項目（群と名前 k）が1つずつあるかを照らす
const fs = require('fs');
const [rep, cov, outF] = process.argv.slice(2);
const md = fs.readFileSync(rep, 'utf8'), L = JSON.parse(fs.readFileSync(cov, 'utf8'));
const i = md.indexOf('## リリース判定'); const sec = i >= 0 ? md.slice(i) : '';
const miss = L.filter(x => !sec.includes('`' + x.g + '.' + x.k + '`'));
const ext = ['steal', 'bunt', 'doubleoff'].filter(k => !sec.includes(k));
const R = { section: i >= 0, items: L.length, listed: L.length - miss.length, missing: miss.map(x => x.g + '.' + x.k), extMissing: ext };
R.status = R.section && !miss.length && !ext.length ? 'PASS' : 'FAIL';
fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log(R.status, 'BP-144', JSON.stringify(R));
