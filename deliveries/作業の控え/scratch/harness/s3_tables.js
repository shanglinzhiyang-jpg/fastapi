// S3 の報告の3章の表を、試験の結果の JSON から作る（判定は各試験の JSON の st をそのまま使う。ここで判定を変えない）。2026-12-06 17:33。
// node s3_tables.js <out.md> <label=file.json> ...   （file が無い・壊れているときは「未確認（結果なし）」と書く）
const fs = require('fs'), path = require('path');
const [outF, ...pairs] = process.argv.slice(2);
const L = [], all = {};
const short = (s, n) => { s = String(s == null ? '' : s).replace(/\|/g, '｜').replace(/\n/g, ' '); return s.length > n ? s.slice(0, n) + '…' : s; };
for (const p of pairs) {
  const i = p.indexOf('='), label = p.slice(0, i), f = p.slice(i + 1);
  let r = null; try { r = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { L.push(`### ${label}（${path.basename(f)}）\n- **未確認（結果なし）**：${short(e.message, 120)}\n`); all[label] = { missing: true }; continue; }
  const cs = Array.isArray(r) ? r : (r.checks || r.R || []); // 22:38：r.R（bp4_* と p7_* の形）も読む
  const cnt = {}, grp = {};
  for (const c of cs) { const st = c.st || '?'; cnt[st] = (cnt[st] || 0) + 1; const k = String(c.id || '').replace(/\[.*$/, '').replace(/ .*/, ''); grp[k] = grp[k] || {}; grp[k][st] = (grp[k][st] || 0) + 1; }
  all[label] = { cnt, n: cs.length, err: r.err || null };
  L.push(`### ${label}（${path.basename(f)}）`);
  L.push(`- 合計 ${cs.length}：` + ['PASS', 'FAIL', 'INFO'].concat(Object.keys(cnt).filter(k => !['PASS', 'FAIL', 'INFO'].includes(k))).filter(k => cnt[k]).map(k => `${k} ${cnt[k]}`).join('・') + (r.err ? `／**道具のエラー**：${short(r.err, 160)}` : ''));
  L.push('', '| 項目 | PASS | FAIL | INFO | ほか |', '|---|---|---|---|---|');
  for (const [k, v] of Object.entries(grp)) L.push(`| ${k} | ${v.PASS || 0} | ${v.FAIL || 0} | ${v.INFO || 0} | ${Object.entries(v).filter(([s]) => !['PASS', 'FAIL', 'INFO'].includes(s)).map(([s, n]) => s + ' ' + n).join(' ') || ''} |`);
  const bad = cs.filter(c => c.st !== 'PASS' && c.st !== 'INFO');
  if (bad.length) { L.push('', '不合格・その他：', '', '| id | 内容 | 値（先頭） |', '|---|---|---|'); for (const c of bad) L.push(`| ${short(c.id, 60)} | ${short(c.d, 110)} | ${short(JSON.stringify(c.v), 220)} |`); }
  L.push('');
}
const head = ['## 3.0 結果の一覧（自動で作った表。判定は各試験の結果のまま）', '', '| 試験 | 合計 | PASS | FAIL | INFO | ほか |', '|---|---|---|---|---|---|'];
for (const [k, v] of Object.entries(all)) head.push(v.missing ? `| ${k} | **未確認（結果なし）** | | | | |` : `| ${k} | ${v.n} | ${v.cnt.PASS || 0} | ${v.cnt.FAIL || 0} | ${v.cnt.INFO || 0} | ${Object.entries(v.cnt).filter(([s]) => !['PASS', 'FAIL', 'INFO'].includes(s)).map(([s, n]) => s + ' ' + n).join(' ')}${v.err ? ' 道具のエラー' : ''} |`);
fs.writeFileSync(outF, head.join('\n') + '\n\n' + L.join('\n') + '\n');
console.log('wrote', outF, Object.keys(all).length); process.exit(0);
