// S1：シーズンの終わりのセーブを作る（AI DIRECT。p7_c.js の C2-3 と同じ手順）。node s1_base.js <headlessDir> <outDir> <mode> <seed>
const fs = require('fs'), path = require('path');
const [hdir, odir, mode, seedA] = process.argv.slice(2), { AiDirect } = require(path.resolve(hdir) + '/ai-direct.js');
(async () => { fs.rmSync(odir, { recursive: true, force: true }); fs.mkdirSync(odir, { recursive: true }); const base = path.join(odir, 'cur.json');
  const D = new AiDirect({ save: base, mode: 'continuous', diag: () => {} }); let r = await D.run('init', { save: base, team: 'G', seed: +seedA }); if (!r.ok) throw new Error('init ' + JSON.stringify(r.error));
  if (mode !== 'legacy') { r = await D.run('physics', { save: base, set: mode }); if (!r.ok) throw new Error('physics ' + JSON.stringify(r.error)); }
  let n = 0; do { r = await D.run('advance', { save: base, mode: 'continuous', until: 'season-end', report: 'none' }); n++; } while (r.ok && r.stopReason !== 'season-end' && n < 30);
  console.log('done', r.ok, r.stopReason, n); process.exit(r.ok ? 0 : 1); })().catch(e => { console.error(e); process.exit(1); });
