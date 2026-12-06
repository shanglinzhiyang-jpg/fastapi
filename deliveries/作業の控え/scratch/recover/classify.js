const ops = require('./ops.json'), fs = require('fs');
const W = /cat\s*>+\s*\S+\s*<<|tee\s+\S+\s*<<|python3\s+-\s|python3\s+-c|sed\s+-i|(^|[;&|\s(])(cp|mv|mkdir|rm|ln|chmod|touch)\s|build_variant|build\.py|build_mod\.sh|rb\.sh|rbc\.sh|>\s*\$?[A-Za-z_\/.${}]+\.(js|sh|md|json|tsv|txt|py)\b/;
const SKIP = /heavy\.sh|setsid|nohup|\bkill\b|\bgit\s|pkill/;
const nodeRuns = c => [...c.matchAll(/(?:^|[;&|\s(])node\s+((?:--[\w-]+(?:=\S+)?\s+)*)(\S+)/g)].map(m => m[2]).filter(x => x !== '-e' && x !== '-p' && !x.startsWith('--check') && x !== '-');
const ALLOW = /^(patch_[\w]+\.js|build_[\w]+\.js|inputs_scan\.js|s3_tables\.js|\S*patch\S*\.js)$/;
const rows = [];
for (const o of ops) { if (o.ts < '2026-12-06T11:00') continue;
  if (o.name === 'Write' || o.name === 'Edit') { rows.push({ i: o.i, ts: o.ts, k: /home\/user\/fastapi/.test(o.input.file_path) ? 'REPO' : o.name, path: o.input.file_path, err: o.isError }); continue; }
  if (o.name !== 'Bash') continue; const c = o.input.command; if (!W.test(c)) continue;
  let k = 'RUN'; const nr = nodeRuns(c).filter(x => !ALLOW.test(x.split('/').pop()));
  if (SKIP.test(c)) k = 'SKIP?'; else if (nr.length) k = 'MIXED'; if (/home\/user\/fastapi\/deliveries|cd \/home\/user\/fastapi/.test(c) && k === 'RUN') k = 'REPO?';
  rows.push({ i: o.i, ts: o.ts, k, nr, err: o.isError, head: c.replace(/^S=[^;]*;\s*/, '').replace(/\n/g, ' ⏎ ').slice(0, 200) }); }
fs.writeFileSync('rows.json', JSON.stringify(rows, null, 1));
const cnt = {}; for (const r of rows) cnt[r.k] = (cnt[r.k] || 0) + 1; console.log(cnt);
