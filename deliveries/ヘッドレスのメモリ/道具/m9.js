// M9：再試行の命令を使わないとき、版の間で 20試合のあとの状態全体のハッシュ・乱数・配球理由・CI4 の記録が同じか（1つの版を1回）。
// node m9.js <HD> <save> <legacy|shadow>
const path = require('path'), crypto = require('crypto');
const [HD, SAVE, MODE] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => { const H = new DotHeadless({ seed: 501, logs: true, quiet: true }); const o = { HD: path.basename(HD), mode: MODE };
  try { await H.run({ command: 'loadSave', args: { path: SAVE } });
    if (MODE === 'shadow') { o.phys = (await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } })).ok; o.ci4 = (await H.run({ command: 'setCi4Mode', args: { mode: 'shadow' } })).ok; }
    const r = await H.run({ command: 'advanceExactGames', args: { n: 20 } }); o.ok = r.ok; o.games = (r.games || []).map(g => g.score).join(' ');
    o.state = hash(H._saveJson(() => JSON.stringify(H.G.state))); o.rng = H._rngState();
    const pr = await H.run({ command: 'getPitchReasons', args: {} }); o.reasons = pr.ok ? hash(JSON.stringify({ ...pr, ms: 0, requestId: 0 })) : 'ERR ' + JSON.stringify(pr.error);
    const cs = await H.run({ command: 'getCi4Shadow', args: {} }); o.ci4sh = cs.ok ? hash(JSON.stringify({ ...cs, ms: 0, requestId: 0 })) : 'ERR ' + (cs.error && cs.error.code);
    o.ci4n = cs.ok ? (cs.records != null ? cs.records : (cs.rows || []).length) : null; o.errors = H.errors.length;
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 800); }
  console.log(JSON.stringify(o)); process.exit(0); })();
