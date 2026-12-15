// O56n（修正34＝縦長の画面の描き方だけ）のエンジンが、O56m とシーズン全体でまったく同じかをくらべる
// node same_hl.js <headless(new)> <headless(old)>
const path = require('path'), crypto = require('crypto');
const { DotHeadless: DN } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(process.argv[3]) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const st = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()])); };
(async () => { const out = [];
  for (const [lbl, cfg, seed] of [['2004年 巨人 1シーズン', { team: 'G' }, 21], ['2011年 日本ハム 1シーズン', { team: 'F', leagueYear: 2011 }, 22]]) {
    const h = []; for (const C of [DN, DO]) { const H = new C({ seed, quiet: true }); await H.run({ command: 'newSeason', args: cfg }); await H.run({ command: 'finishSeason' }); h.push([st(H), H._N().S.done]); }
    out.push({ lbl, new: h[0], old: h[1], same: h[0][0] === h[1][0] }); console.log(JSON.stringify(out[out.length - 1])); }
  console.log(out.every(x => x.same) ? 'SAME-ALL PASS' : 'SAME-ALL FAIL'); process.exit(0); })();
