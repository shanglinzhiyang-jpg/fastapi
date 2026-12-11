// M9 の補い：CI4 の記録の us（1球の判断にかかった実時間・マイクロ秒）が、同じ版を2回走らせても変わるか（測った時間なので）。
// node m9us.js <HD> <save>  → us を含むハッシュ・含まないハッシュ・us の合計
const path = require('path'), crypto = require('crypto');
const [HD, SAVE, DUMP] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => { const H = new DotHeadless({ seed: 501, logs: true, quiet: true }); const o = { HD: path.basename(HD) };
  try { await H.run({ command: 'loadSave', args: { path: SAVE } }); await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); await H.run({ command: 'setCi4Mode', args: { mode: 'shadow' } });
    await H.run({ command: 'advanceExactGames', args: { n: 20 } }); o.state = hash(H._saveJson(() => JSON.stringify(H.G.state))); o.rng = H._rngState();
    const cs = await H.run({ command: 'getCi4Shadow', args: {} }); const c = { ...cs, ms: 0, requestId: 0 }; o.withUs = hash(JSON.stringify(c));
    let usSum = 0, n = 0; o.withoutUs = hash(JSON.stringify(c, (k, v) => { if (k === 'us' && typeof v === 'number') { usSum += v; n++; return undefined; } return v; })); o.usSum = usSum; o.usN = n; if (DUMP) require("fs").writeFileSync(DUMP, JSON.stringify(c, null, 1));
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 800); }
  console.log(JSON.stringify(o)); process.exit(0); })();
