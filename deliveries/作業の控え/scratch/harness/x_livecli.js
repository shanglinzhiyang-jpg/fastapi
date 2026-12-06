const fs = require('fs'), path = require('path'), cp = require('child_process');
const [hdir, apr, wdir] = process.argv.slice(2), CLI = path.join(path.resolve(hdir), 'ai-manager.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true }); const A = path.join(wdir, 'cur.json'); fs.copyFileSync(apr, A);
const run = (...args) => { const r = cp.spawnSync(process.execPath, [CLI, ...args, '--save', A], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, stderr: r.stderr.slice(-500) }; } };
let r = run('game', '--start', '--notify', 'tired:85,need-pitcher,late-close,pitcher-spot'); console.log('start', r.ok, r.error, r.live && r.live.decision && { pa: r.live.decision.pa, why: r.live.decision.why, side: r.live.decision.side, inn: r.live.decision.inning });
const g = run('advance', '--games', '1'); console.log('advance while live ->', g.ok, g.error && g.error.code);
let n = 0, pit = null, ph = null;
while (r.ok && r.live && !r.live.done && n < 40) { const d = r.live.decision; let args = ['--continue'];
  if ((d.side === 'fielding' && d.why.some(w => w.startsWith('tired')) && !pit) || d.mustChoosePitcher) { const b = d.bullpen.find(p => !p.used && !p.current); if (b) { args = ['--pit', b.id]; pit = b.id; } }
  else if (d.why.includes('pitcher-spot') && !ph) { const b = d.bench.find(p => !p.injured); if (b) { args = ['--ph', b.id]; ph = b.id; } }
  r = run('game', ...args); n++; console.log(n, args.join(' '), r.ok ? (r.live.done ? 'DONE' : `pa${r.live.decision.pa} ${r.live.decision.why} ${r.live.decision.inning}${r.live.decision.half[0]} ${r.live.decision.score.my}-${r.live.decision.score.opp} file:${r.live.resumedFromFile}`) : JSON.stringify(r.error)); }
if (r.ok && r.live.done) console.log('RESULT', JSON.stringify(r.live.game), 'revision', r.revision, 'pit used', pit ? r.live.game.used.pitchers.includes(pit) : null, 'ph used', ph ? r.live.game.used.batters.includes(ph) : null, 'sidecar left', fs.existsSync(A + '.live.json'));
process.exit(0);
