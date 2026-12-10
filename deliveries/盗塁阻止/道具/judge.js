const fs = require('fs'), R = process.argv[2];
const rows = [['11', '2004 G', 'c_11_base', 'f_11_on', '合わせ'], ['23', '2010 G', 'c_23_base', 'f_23_on', '合わせ'], ['41', '2004 G', 'f_41_base', 'f_41_on', '確かめ'], ['42', '2010 G', 'f_42_base', 'f_42_on', '確かめ'], ['43', '2004 T', 'f_43_base', 'f_43_on', '確かめ'], ['44', '2004 G 物理', 'f_44_base', 'f_44_on', '確かめ']];
const out = [];
for (const [sd, lab, b, o, kind] of rows) {
  const B = JSON.parse(fs.readFileSync(`${R}/${b}.json`)), O = JSON.parse(fs.readFileSync(`${R}/${o}.json`));
  const st = r => { const t = Object.entries(r.team).filter(([k, v]) => v[1] >= 30 && k !== r.my); return { oth: r.others, min: Math.min(...t.map(([, v]) => v[2])), minT: t.sort((a, b) => a[1][2] - b[1][2])[0][0], regMax: r.regMax, sb: r.bat.sb, mine: r.team[r.my], err: r.nErr, teams: Object.fromEntries(Object.entries(r.team).filter(([, v]) => v[1] >= 30).map(([k, v]) => [k, v[2]])) }; };
  const sb = st(B), so = st(O), dsb = (so.sb - sb.sb) / sb.sb;
  const j = { C1: so.oth >= .30 && so.oth <= .37, C2: so.min >= .22, C3: so.regMax <= .52, C4: Math.abs(dsb) <= .10, C6: so.err === 0 && sb.err === 0 };
  out.push({ sd, lab, kind, base: sb, on: so, dsb: +dsb.toFixed(3), j, skipMine: O.cnt && O.cnt.skipMine, apply: O.cnt && O.cnt.apply });
  console.log(sd, lab, kind, `CPU ${sb.oth}→${so.oth}`, `min ${sb.min}→${so.min}(${so.minT})`, `regMax ${sb.regMax}→${so.regMax}`, `SB ${sb.sb}→${so.sb} (${(dsb * 100).toFixed(1)}%)`, `mine ${JSON.stringify(sb.mine)}→${JSON.stringify(so.mine)}`, Object.entries(j).map(([k, v]) => k + (v ? '○' : '×')).join(' '));
}
fs.writeFileSync(`${R}/judge.json`, JSON.stringify(out, null, 1)); process.exit(0);
