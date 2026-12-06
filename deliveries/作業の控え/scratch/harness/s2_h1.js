// 修正版 S2 H-1：physics-v1 の版のちがいのセーブ（bpModeVer を bp-9.9）を AI DIRECT で1日進める。直す前（headless141）と直した版（headless142）
// node s2_h1.js <workDir> <out.json> <hd1,hd2,...> [seed=41]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [wdir, outF, hdsA, seedA] = process.argv.slice(2), SEED = +(seedA || 41);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const h = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16); const R = [];
(async () => {
  const hds = hdsA.split(','); const { DotHeadless } = require(path.resolve(hds[0]) + '/headless-api.js');
  const base = path.join(wdir, 'base.json'); { const B = new DotHeadless({ seed: SEED, quiet: true }); await B.run({ command: 'newSeason', args: { team: 'G' } }); await B.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); await B.run({ command: 'advanceGames', args: { n: 2 } }); await B.run({ command: 'exportSave', args: { path: base } }); }
  const j = JSON.parse(fs.readFileSync(base, 'utf8')); j.state.npb.bpModeVer = 'bp-9.9'; const bad = path.join(wdir, 'bad.json'); fs.writeFileSync(bad, JSON.stringify(j));
  for (const hd of hds) {
    const { AiDirect } = require(path.resolve(hd) + '/ai-direct.js'); const f = path.join(wdir, path.basename(hd), 'cur.json'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.copyFileSync(bad, f); const b0 = fs.readFileSync(f);
    const x = await new AiDirect({ save: f, mode: 'continuous', diag: () => {} }).run('advance', { save: f, mode: 'continuous', days: 1, report: 'none' }); const b1 = fs.readFileSync(f);
    const j0 = JSON.parse(b0), j1 = JSON.parse(b1);
    const row = { hd: path.basename(hd), ok: x.ok, code: x.error && x.error.code, msg: x.error && String(x.error.message).slice(0, 220), fileSame: h(b0) === h(b1), done: [j0.state.npb.S.done, j1.state.npb.S.done], lastDay: [j0.state.npb.lastDay, j1.state.npb.lastDay], gamesPlayed: x.gamesPlayed };
    row.pass = !!(x.ok === false && x.error && x.error.code && /版/.test(String(x.error.message)) && row.fileSame);
    R.push(row); console.log((row.pass ? 'PASS' : 'FAIL') + ' H-1[' + row.hd + '] ' + JSON.stringify(row)); fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
