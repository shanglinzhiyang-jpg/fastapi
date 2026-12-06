// 会話の記録（JSONL）から、ファイルを書いた・変えたツールの呼び出しを順に取り出す（復元のため。読むだけ）
const fs = require('fs'), readline = require('readline');
const J = '/root/.claude/projects/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064.jsonl';
const since = process.argv[2] || '2026-12-06T11:00';
const ops = [], pend = new Map(); let n = 0;
const rl = readline.createInterface({ input: fs.createReadStream(J, { encoding: 'utf8' }), crlfDelay: Infinity });
rl.on('line', line => { n++; if (line.length < 20) return; let o; try { o = JSON.parse(line); } catch (e) { return; }
  const ts = o.timestamp || ''; const m = o.message; if (!m || !Array.isArray(m.content)) return;
  if (o.isSidechain) return;
  for (const c of m.content) {
    if (c.type === 'tool_use' && ['Write', 'Edit', 'Bash', 'Read', 'MultiEdit'].includes(c.name)) { if (ts < since) continue; const op = { i: ops.length, ts, name: c.name, id: c.id, input: c.input }; ops.push(op); pend.set(c.id, op); }
    else if (c.type === 'tool_result' && pend.has(c.tool_use_id)) { const op = pend.get(c.tool_use_id); let t = c.content; if (Array.isArray(t)) t = t.map(x => x.text || '').join(''); op.result = typeof t === 'string' ? t : JSON.stringify(t); op.isError = !!c.is_error; }
  } });
rl.on('close', () => { fs.writeFileSync(__dirname + '/ops.json', JSON.stringify(ops)); const cnt = {}; for (const o of ops) cnt[o.name] = (cnt[o.name] || 0) + 1; console.log('lines', n, 'ops', ops.length, JSON.stringify(cnt)); });
