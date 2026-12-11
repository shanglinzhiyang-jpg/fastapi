// 診断（M4）：復元の前の状態（N）が、復元とイベントループのあとも生きているか。生きていればヒープのスナップショットを書く。
// node --expose-gc snapdiag.js <HD> <save> <load|game|shadow|trial> <out.heapsnapshot>  （shadow＝物理・CI4 shadow・ログをメモリで1試合／trial＝新しい命令で3回試して中止）
const path = require('path'), fs = require('fs'), v8 = require('v8'); const [HD, SAVE, MODE, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const y = () => new Promise(r => setImmediate(r));
class ProbeMarkerOldN { constructor() { this.tag = 'old-N'; } }
class ProbeMarkerOldPlayers { constructor() { this.tag = 'old-players'; } }
function mark(H) { const N0 = H._N(); N0.__pm = new ProbeMarkerOldN(); const PL = N0.L && N0.L.players; if (PL && typeof PL === 'object') PL.__pm = new ProbeMarkerOldPlayers(); return [new WeakRef(N0.__pm), PL && PL.__pm ? new WeakRef(PL.__pm) : null]; }
(async () => { const H = new DotHeadless({ seed: 501, logs: MODE === 'shadow', quiet: true }); H.loadSave(SAVE); if (MODE === 'shadow') { await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); await H.run({ command: 'setCi4Mode', args: { mode: 'shadow' } }); } if (MODE === 'game' || MODE === 'shadow') H.advanceExactGames(1); await y();
  let wN, wP; if (MODE === 'trial') { await H.run({ command: 'trialBegin' }); [wN, wP] = mark(H); for (let i = 0; i < 3; i++) await H.run({ command: 'trialRun', args: { games: 1, rng: 'fresh' } }); await H.run({ command: 'trialEnd' }); } else { let s = H._snapAll(); [wN, wP] = mark(H); H._restoreAll(s); s = null; } await y(); await y(); global.gc(); global.gc(); await y(); global.gc();
  const r = { nAlive: !!wN.deref(), playersAlive: !!(wP && wP.deref()), heap: +(process.memoryUsage().heapUsed / 1048576).toFixed(1) }; await y(); global.gc();
  console.log(JSON.stringify(r)); if (r.nAlive || r.playersAlive) { v8.writeHeapSnapshot(OUT); console.log('wrote', OUT, (fs.statSync(OUT).size / 1048576).toFixed(0) + 'MB'); } process.exit(0); })();
