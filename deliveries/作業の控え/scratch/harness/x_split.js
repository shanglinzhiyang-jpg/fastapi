const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const [hdir, se, wdir, reads] = process.argv.slice(2), CLI = path.join(path.resolve(hdir), 'ai-manager.mjs');
const run = a => { const r = cp.spawnSync(process.execPath, [CLI, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, err: String(r.stderr).slice(-300) }; } };
const sha = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 12);
const st = f => { const raw = JSON.parse(fs.readFileSync(f, 'utf8')); return [raw.state.day, sha(JSON.stringify(raw.state)), sha(JSON.stringify(raw.meta.rng))].join('/'); };
fs.rmSync(wdir, { recursive: true, force: true }); const X1 = path.join(wdir, 'x1', 'cur.json'), X2 = path.join(wdir, 'x2', 'cur.json');
for (const X of [X1, X2]) { fs.mkdirSync(path.dirname(X), { recursive: true }); for (const s of ['', '.manifest.json']) if (fs.existsSync(se + s)) fs.copyFileSync(se + s, X + s); }
const a = run(['offseason', 'advance', '--save', X1, '--until', 'opening']); fs.writeSync(1, `batch ${a.stopReason} ${JSON.stringify(a.range)} ${st(X1)} ${a.error ? JSON.stringify(a.error) : ''}\n`);
let n = 0, b; do { b = run(['offseason', 'advance', '--save', X2, '--days', '7']); if (reads) { run(['offseason', 'status', '--save', X2]); run(['contract', '--save', X2]); run(['fa', '--save', X2]); } fs.writeSync(1, `split${n} ${b.stopReason} ${JSON.stringify(b.range)} ${st(X2)} ${b.error ? JSON.stringify(b.error) : ''}\n`); n++; } while (b.ok && !['opening', 'regular-season'].includes(b.stopReason) && b.range && b.range.days > 0 && n < 40);
process.exit(0);
