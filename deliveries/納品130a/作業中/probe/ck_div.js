// 2 つの区切りのファイルの列（ck7 と ck9 の <名前>_state-NNNN）を比べ、最初に違う区切りと、違う所（npb の上の階層・S の中）を出す（試験の道具）
const zlib = require('zlib'), fs = require('fs'), crypto = require('crypto');
const [DA, DB, NAME, OUT] = process.argv.slice(2);
const ld = p => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString());
const h = o => crypto.createHash('sha256').update(JSON.stringify(o) || 'u').digest('hex').slice(0, 12);
const g = o => { let s = o; if (s.state) s = s.state; if (s.npb) s = s.npb; return s; };
const files = fs.readdirSync(DA).filter(f => f.startsWith(NAME + '_state-')).sort();
const rows = []; let first = null;
for (const f of files) {
  if (!fs.existsSync(DB + '/' + f)) continue;
  const A = g(ld(DA + '/' + f)), B = g(ld(DB + '/' + f));
  const top = [], sk = [];
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (k !== 'S' && h(A[k]) !== h(B[k])) top.push(k);
  if (A.S && B.S) for (const k of new Set([...Object.keys(A.S), ...Object.keys(B.S)])) if (h(A.S[k]) !== h(B.S[k])) sk.push(k);
  const same = !top.length && !sk.length; rows.push({ f, same, top, S: sk });
  if (!same && !first) first = f;
}
const out = { DA, DB, NAME, first, rows }; if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
process.stdout.write(JSON.stringify({ first, n: rows.length, diffs: rows.filter(r => !r.same).map(r => r.f.slice(-12, -8) + ':' + [...r.top, ...r.S.map(x => 'S.' + x)].join('|')).slice(0, 25) }) + '\n'); process.exit(0);
