// M12 (b)(c)：「読みこみ → 写し → 2試合 → 復元 → 5試合」の状態全体のハッシュと乱数。復元の直後に CUR_N が復元した状態を指すか。
// node --max-old-space-size=2096 m12.js <HD> <save> <legacy|shadow>
const path = require('path'), crypto = require('crypto'); const [HD, SAVE, MODE] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => { const o = { HD: path.basename(HD), mode: MODE };
  try { const H = new DotHeadless({ seed: 501, logs: true, quiet: true }); await H.run({ command: 'loadSave', args: { path: SAVE } });
    if (MODE === 'shadow') { await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); await H.run({ command: 'setCi4Mode', args: { mode: 'shadow' } }); }
    const s = H._snapAll(); const a = await H.run({ command: 'advanceExactGames', args: { n: 2 } }); o.g2 = (a.games || []).map(g => g.score).join(' ');
    H._restoreAll(s); o.curIsRestored = H.ev('CUR_N') === H._N();
    const b = await H.run({ command: 'advanceExactGames', args: { n: 5 } }); o.ok = a.ok && b.ok; o.g5 = (b.games || []).map(g => g.score).join(' ');
    o.state = hash(H._saveJson(() => JSON.stringify(H.G.state))); o.rng = H._rngState(); o.errors = H.errors.length;
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 800); }
  console.log(JSON.stringify(o)); process.exit(0); })();
