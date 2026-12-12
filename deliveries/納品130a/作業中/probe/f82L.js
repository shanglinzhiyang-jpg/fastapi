// 2 つの状態（gz）の L（リーグ）の違いを、道すじつきで出す（試験の道具）
const fs = require('fs'), zlib = require('zlib'); const [A, B, OUT] = process.argv.slice(2);
const ld = p => { let o = JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString()); if (o.state) o = o.state; return o.npb || o; };
const a = ld(A).L, b = ld(B).L; const out = [];
const walk = (x, y, p) => { if (out.length > 400) return; if (JSON.stringify(x) === JSON.stringify(y)) return;
  if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p + '.' + k); return; }
  out.push([p, JSON.stringify(x === undefined ? '(無し)' : x).slice(0, 160), JSON.stringify(y === undefined ? '(無し)' : y).slice(0, 160)]); };
walk(a, b, 'L');
fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.stdout.write('n=' + out.length + '\n' + out.slice(0, 60).map(r => r.join('  |  ')).join('\n') + '\n'); process.exit(0);
