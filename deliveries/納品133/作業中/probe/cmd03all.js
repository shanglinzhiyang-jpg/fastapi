// 納品132：CMD-03 をすべての実行（開発・調整・最終・耐久・再開）で数える（納品131 の cmc02all.js の写し）。使い方: node cmd03all.js <out.json> <dir|file>...
// 結果の JSON（run3.js の出力：start・verify を持つもの）を集め、verify の合否・満たしていない条件を met と書いた数・result と条件の食い違いを数える。
const fs = require('fs'), path = require('path'); const [OUT, ...ins] = process.argv.slice(2);
const metOf = c => { const v = c.value, t = c.target; if (Array.isArray(t)) return (t[0] == null || v >= t[0] - 1e-12) && (t[1] == null || v <= t[1] + 1e-12); if (t && typeof t === 'object' && t.count != null) return (c.occurrences || 0) >= t.count; return null; };
const files = []; const walk = p => { let st; try { st = fs.statSync(p); } catch (e) { return; } if (st.isDirectory()) { for (const f of fs.readdirSync(p).sort()) walk(path.join(p, f)); } else if (p.endsWith('.json')) files.push(p); };
ins.forEach(walk);
const crypto = require('crypto'); const seen = new Map(); const dups = []; const rows = []; let skipped = 0, derived = 0, notStarted = 0; /* 納品133：中身がバイト単位で同じファイル（dupcp.sh で回帰用の結果を調整用の名前に写したもの）は 1 回だけ数える */ /* 納品133：K−x の写し（derivedFrom を持つ。実際には流していない）は実行に数えない */
for (const f of files) { let r; try { const buf = fs.readFileSync(f); const h = crypto.createHash('sha256').update(buf).digest('hex'); if (seen.has(h)) { dups.push(f + ' = ' + seen.get(h)); continue; } seen.set(h, f); r = JSON.parse(buf.toString('utf8')); } catch (e) { skipped++; continue; } if (r && r.derivedFrom) { derived++; continue; } if (r && r.plan && !r.start) { notStarted++; continue; } if (!r || typeof r !== 'object' || !r.start || !('verify' in r)) { skipped++; continue; }
  const fin = r.start.final; const cs = (fin && fin.conditions) || r.start.conditions || [];
  let falseMet = 0, unknown = 0; for (const c of cs) { const m = metOf(c); if (m === null) unknown++; else if (c.status === 'met' && !m) falseMet++; }
  const vOk = !!(r.verify && r.verify.ok && (r.verify.checks || []).every(x => x.ok));
  const cons = fin ? ((fin.result === 'achieved') === cs.every(c => c.status === 'met')) : true;
  rows.push({ f, status: r.start.status, verify: vOk, falseMet, unknown, consistent: cons, eq: r.harnessEq, errors: (r.errors || []).length }); }
const byDir = {}; for (const r of rows) { const d = path.dirname(r.f); const o = byDir[d] || (byDir[d] = { n: 0, verifyBad: 0, falseMet: 0, inconsistent: 0, eqBad: 0, errors: 0 }); o.n++; if (!r.verify) o.verifyBad++; o.falseMet += r.falseMet; if (!r.consistent) o.inconsistent++; if (r.eq === false) o.eqBad++; o.errors += r.errors; }
const out = { n: rows.length, skipped, derived, notStarted, dup: dups.length, dups, verifyBad: rows.filter(r => !r.verify).map(r => r.f), falseMet: rows.reduce((s, r) => s + r.falseMet, 0), unknownCond: rows.reduce((s, r) => s + r.unknown, 0), inconsistent: rows.filter(r => !r.consistent).map(r => r.f), eqBad: rows.filter(r => r.eq === false).map(r => r.f), byDir };
out.pass = out.verifyBad.length === 0 && out.falseMet === 0 && out.inconsistent.length === 0;
if (OUT && OUT !== '-') fs.writeFileSync(OUT, JSON.stringify({ ...out, rows }, null, 1));
console.log(JSON.stringify(out, null, 1)); process.exit(0);
