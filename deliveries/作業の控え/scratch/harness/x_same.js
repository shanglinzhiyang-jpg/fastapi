// 2つのエンジンで、同じセーブ・同じ種から N 日進めた状態が同じか（設定なし）
const path = require('path'), crypto = require('crypto'); const [h1, h2, file, nd = '6'] = process.argv.slice(2);
const st = hd => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file); for (let i = 0; i < +nd; i++) H._day(); const N = H._N(), S = N.S; return crypto.createHash('sha256').update(JSON.stringify([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.s, e.ls]), S.tm, H._rngState()])).digest('hex').slice(0, 16); };
const a = st(h1); const b = st(h2); require('fs').writeSync(1, JSON.stringify({ a, b, same: a === b }) + '\n'); process.exit(0);
