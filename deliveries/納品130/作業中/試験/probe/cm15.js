// CM-15: 途中のチェックポイントにあった試合の記録が、最後の状態でも同じか
// 使い方: node cm15.js <final campaignDir> <out.json> <checkpoint.json.gz>...
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = process.argv[2], out = process.argv[3], cks = process.argv.slice(4);
const rd = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f))).state.npb;
const last = fs.readdirSync(dir).filter(x => /^state-\d+\.json\.gz$/.test(x)).sort().pop();
const Z = rd(path.join(dir, last)), n0 = rd(path.join(dir, 'init.json.gz')).S.log.length;
const res = { dir, last, finalLog: Z.S.log.length, init: n0, checkpoints: [] };
for (const f of cks) {
  const K = rd(f), n = K.S.log.length;
  const a = JSON.stringify(K.S.log), b = JSON.stringify(Z.S.log.slice(0, n));
  // 試合ごとにも比べる（どの試合が変わったかを出す）
  const diff = []; for (let i = n0; i < n; i++) if (JSON.stringify(K.S.log[i]) !== JSON.stringify(Z.S.log[i])) diff.push(i - n0);
  res.checkpoints.push({ file: path.basename(f), gamesInCheckpoint: n - n0, same: a === b, changedGames: diff });
}
res.pass = res.checkpoints.length > 0 && res.checkpoints.every(c => c.same && c.gamesInCheckpoint > 0);
fs.writeFileSync(out, JSON.stringify(res, null, 1));
process.stdout.write(JSON.stringify(res) + '\n');
process.exit(0);
