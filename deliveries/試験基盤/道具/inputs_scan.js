// 試験の入力の洗い出し：回帰試験の台本（run.sh・p61.sh など）と、その台本が呼ぶ試験の道具の中に書いてある、入力のファイル・前の版を集める
// node inputs_scan.js <out.json> <script.sh...>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad', HA = S + '/harness';
const [outF, ...shs] = process.argv.slice(2);
const found = new Map(); // abs -> {refs:Set}
const add = (p, ref) => { if (!p) return; let a = p.replace(/^\$S\//, S + '/').replace(/^\$\{S\}\//, S + '/'); if (!path.isAbsolute(a)) a = path.resolve(HA, a); a = path.normalize(a);
  if (!a.startsWith(S + '/')) return; if (/\/out\/r1\d\d\b|\/out\/r99\b/.test(a)) return; // 回帰試験の出力（入力ではない）
  if (!found.has(a)) found.set(a, new Set()); found.get(a).add(ref); };
const scripts = new Set();
const PATHRE = /(?:\$S\/|\.\.\/)(?:cache|work|out|headless[0-9a-z]*|orig|build)[A-Za-z0-9_.\/\-]*/g;
for (const sh of shs) { const t = fs.readFileSync(sh, 'utf8');
  for (const line of t.split('\n')) { if (/^\s*#/.test(line)) continue;
    const m = line.match(/node\s+(?:--[^\s]+\s+)*([A-Za-z0-9_]+\.js)/g); if (m) for (const x of m) scripts.add(x.split(/\s+/).pop());
    for (const p of (line.match(PATHRE) || [])) add(p.replace(/[;)'"]+$/, ''), path.basename(sh) + ': ' + line.trim().slice(0, 60)); } }
// 変数 $H・$HD（台本の頭で決める）も入力
for (const sh of shs) { const t = fs.readFileSync(sh, 'utf8'); for (const m of t.matchAll(/\b(H|HD)=(\S+)/g)) add(m[2], path.basename(sh) + ': ' + m[1]); }
for (const sc of scripts) { const f = path.join(HA, sc); if (!fs.existsSync(f)) continue; const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(/['"`]((?:\.\.\/|\$\{S\}\/)(?:cache|work|out|headless[0-9a-z]*|orig)[^'"`$]*?)['"`]/g)) add(m[1], sc); }
const rows = [];
for (const [a, refs] of found) { let st = null; try { st = fs.statSync(a); } catch (e) { }
  const r = { path: a.slice(S.length + 1), exists: !!st, kind: !st ? null : st.isDirectory() ? 'dir' : 'file', size: st && st.isFile() ? st.size : null, refs: [...refs].slice(0, 6) };
  if (st && st.isFile() && st.size < 200e6) r.sha256 = crypto.createHash('sha256').update(fs.readFileSync(a)).digest('hex');
  rows.push(r); }
rows.sort((a, b) => a.path.localeCompare(b.path));
fs.writeFileSync(outF, JSON.stringify({ scripts: [...scripts].sort(), rows }, null, 1));
console.log('scripts', scripts.size, 'paths', rows.length, 'missing', rows.filter(r => !r.exists).length);
for (const r of rows.filter(r => !r.exists)) console.log('MISSING', r.path, '←', r.refs[0]);
