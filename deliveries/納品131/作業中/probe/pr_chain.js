// 納品131 CMC-10：止めずに流す（full）と、途中で何度も止めて再開する（chain）を、同じ spec で行って比べる。
// 使い方: node pr_chain.js <HD> <save> <spec.json> <workdir> <which: full|chain> [上書きJSON]
// chain の止め方（順に）：試行の数の区切りで PAUSE → 先読みの途中で kill -9 → 先読みの途中で PAUSE → 試行の途中で kill -9 → tries の区切り → 最後まで
// 先読みが来ないときは tries:700 で止まり、同じ止め方をもう一度（3 回まで）。それぞれの結果を記録する。
const path = require('path'), fs = require('fs'), cp = require('child_process'); const [HD, SAVE, SPEC, WD, WHICH, OVR] = process.argv.slice(2);
const PR = path.join(__dirname, 'pr_run.js'); fs.mkdirSync(WD, { recursive: true }); const log = []; const LOG = path.join(WD, WHICH + '.chain.json');
const run = (mode, act, tag) => { const out = path.join(WD, `${WHICH}_${tag}.json`); try { fs.unlinkSync(out + '.kill'); } catch (e) { }
  const t0 = Date.now(); const r = cp.spawnSync('node', ['--expose-gc', '--max-old-space-size=2096', PR, HD, SAVE, SPEC, path.join(WD, WHICH + '_dir'), mode, out, act || '', OVR || ''], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const killed = r.signal === 'SIGKILL'; let res = null, kill = null; try { kill = JSON.parse(fs.readFileSync(out + '.kill', 'utf8')); } catch (e) { } if (!killed) { try { res = JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) { } }
  const row = { tag, mode, act: act || null, exit: r.status, signal: r.signal, killed, kill, sec: Math.round((Date.now() - t0) / 1000), status: res && res.status, stop: res && res.stop && res.stop.reason, tries: res && res.used && res.used.tries, la: res && res.used && res.used.la, games: res && res.games, laPending: res && res.laPending, laK: res && res.laRuns, stdout: (r.stdout || '').slice(-400), stderr: (r.stderr || '').slice(-400) };
  log.push(row); fs.writeFileSync(LOG, JSON.stringify(log, null, 1)); process.stdout.write(JSON.stringify(row) + '\n'); return { row, res }; };
const done = res => res && ['achieved', 'partial', 'unmet', 'cancelled'].includes(res.status);
if (WHICH === 'full') { run('full', '', 'full'); process.exit(0); }
/* chain2（先読みが起きない spec 用。納品131 で足した）：試行の区切りで PAUSE → 試行の途中で kill -9 → tries の区切り → 試行の途中で kill -9 → 試行の区切りで PAUSE → 最後まで（5 回止める） */
if (WHICH === 'chain2') { const T = r => (r.res ? r.res.used.tries : (r.row.kill ? r.row.kill.tries : 0)); let y = run('start', 'pauseAtTry:300', '1_pauseAtTry');
  if (!done(y.res)) y = run('resume', `killAtTry:${T(y) + 250}`, '2_killAtTry'); if (!done(y.res)) y = run('resume', 'tries:300', '3_tries');
  if (!done(y.res)) y = run('resume', `killAtTry:${T(y) + 250}`, '4_killAtTry'); if (!done(y.res)) y = run('resume', `pauseAtTry:${T(y) + 200}`, '5_pauseAtTry');
  for (let k = 0; k < 20 && !done(y.res); k++) y = run('resume', '', `6_end_${k}`); process.exit(0); }
let x = run('start', 'pauseAtTry:300', '1_pauseAtTry'); let n = 1;
for (let k = 0; k < 3 && !done(x.res); k++) { x = run('resume', 'killInLa:1,tries:700', `2_killInLa_${k}`); if (x.row.killed && x.row.kill && x.row.kill.why === 'killInLa') break; }
for (let k = 0; k < 3 && !done(x.res); k++) { x = run('resume', 'pauseInLa:1,tries:700', `3_pauseInLa_${k}`); if (x.res && x.res.laPending) break; }
if (!done(x.res)) { const t = x.res ? x.res.used.tries : (x.row.kill ? x.row.kill.tries : 0); x = run('resume', `killAtTry:${t + 250}`, '4_killAtTry'); }
if (!done(x.res)) x = run('resume', 'tries:400', '5_tries');
for (let k = 0; k < 20 && !done(x.res); k++) x = run('resume', '', `6_end_${k}`);
process.exit(0);
