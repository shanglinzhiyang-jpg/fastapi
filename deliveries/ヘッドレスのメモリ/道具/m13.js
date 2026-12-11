// M13：releaseMemory。node [--expose-gc] m13.js <HD> <save> <gc|nogc> <out.json>
const path = require('path'), fs = require('fs'), crypto = require('crypto'); const [HD, SAVE, MODE, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const MB = b => +(b / 1048576).toFixed(1); const st = H => ({ state: hash(H._saveJson(() => JSON.stringify(H.G.state))), rng: H._rngState() });
(async () => { const o = { HD: path.basename(HD), mode: MODE, gcExposed: typeof global.gc === 'function' };
  try {
    const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); await H.run({ command: 'loadSave', args: { path: SAVE } });
    if (MODE === 'nogc') { const b = st(H); const r = await H.run({ command: 'releaseMemory' }); const a = st(H); o.b = { ok: r.ok, code: r.error && r.error.code, msg: r.error && r.error.message, same: b.state === a.state && b.rng === a.rng, stateUnchanged: r.stateUnchanged }; o.pass = r.ok === false && o.b.code === 'NO_GC' && o.b.same; }
    else {
      await H.run({ command: 'trialBegin' }); for (let i = 0; i < 10; i++) { const r = await H.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); if (!r.ok) throw new Error(JSON.stringify(r.error)); } await H.run({ command: 'trialEnd' });
      const b = st(H), rss0 = MB(process.memoryUsage().rss); const r = await H.run({ command: 'releaseMemory' }); const a = st(H), rss1 = MB(process.memoryUsage().rss);
      o.a = { ok: r.ok, res: r.ok ? { flavor: r.flavor, ms: r.ms, before: r.before, after: r.after } : r.error, rss0, rss1, drop: +(1 - rss1 / rss0).toFixed(3), same: b.state === a.state && b.rng === a.rng };
      const c1 = await H.run({ command: 'advanceExactGames', args: { n: 3 } }); const s1 = st(H);
      const H2 = new DotHeadless({ seed: 501, logs: false, quiet: true }); await H2.run({ command: 'loadSave', args: { path: SAVE } }); await H2.run({ command: 'trialBegin' }); for (let i = 0; i < 10; i++) await H2.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); await H2.run({ command: 'trialEnd' });
      const c2 = await H2.run({ command: 'advanceExactGames', args: { n: 3 } }); const s2 = st(H2);
      o.c = { withRelease: s1, without: s2, games1: (c1.games || []).map(g => g.score).join(' '), games2: (c2.games || []).map(g => g.score).join(' '), same: s1.state === s2.state && s1.rng === s2.rng };
      o.pass = r.ok && o.a.drop >= 0.3 && o.a.same && o.c.same;
    }
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 800); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); console.log(JSON.stringify(o)); process.exit(0); })();
