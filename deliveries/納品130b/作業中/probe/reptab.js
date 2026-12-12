// 納品130b 報告の表：組ごとの結果（Markdown）。
// 使い方：node probe/reptab.js <最終の版の結果のフォルダ> [<比べる版のフォルダ> <その名前>]...
// 例：node probe/reptab.js res14 res13 176h
// 列：組・単純探索・smart（最終の版）・比べる版の smart・HARD（n/s）・HARD と HIGH（n/s）・確かめ（n/s）
const fs = require('fs');
const load = dir => { const o = {}; for (const f of fs.readdirSync(dir)) { const m = f.match(/^main_(\w+?)_(\d+)_(X|Y)_(\d+)_(naive|smart)\.json$/); if (!m) continue; const k = `${m[1][0]} ${m[3]}${m[4]}`; (o[k] = o[k] || { seed: +m[4] })[m[5]] = JSON.parse(fs.readFileSync(dir + '/' + f)); } return o; };
const a = process.argv.slice(2); const R = load(a[0]); const cmp = []; for (let i = 1; i + 1 < a.length; i += 2) cmp.push({ R: load(a[i]), name: a[i + 1] });
const met = (r, tiers) => !!(r && r.conds && r.conds.filter(c => tiers.includes(c[1])).every(c => c[2] === 'met'));
const ach = r => r && r.result === 'achieved';
const ab = r => !r ? '-' : (ach(r) ? 'A' : r.result === 'achievedHardHigh' ? 'HH' : r.result === 'achievedHard' ? 'H' : String(r.result)) + ':' + r.tries;
const out = [];
out.push(`| 組 | 単純探索 | smart（最終の版） | ${cmp.map(c => 'smart ' + c.name + ' | ').join('')}HARD（n/s） | HARD と HIGH（n/s） | 確かめ（n/s） |`);
out.push('|' + ' --- |'.repeat(6 + cmp.length));
for (const k of Object.keys(R).sort((x, y) => R[x].seed - R[y].seed || x.localeCompare(y))) {
  const g = R[k];
  out.push(`| ${k} | ${ab(g.naive)} | ${ab(g.smart)} | ${cmp.map(c => ab(c.R[k] && c.R[k].smart) + ' | ').join('')}${met(g.naive, ['HARD']) ? 1 : 0}/${met(g.smart, ['HARD']) ? 1 : 0} | ${met(g.naive, ['HARD', 'HIGH']) ? 1 : 0}/${met(g.smart, ['HARD', 'HIGH']) ? 1 : 0} | ${g.naive ? g.naive.verify : '-'}/${g.smart ? g.smart.verify : '-'} |`);
}
process.stdout.write(out.join('\n') + '\n'); process.exit(0);
