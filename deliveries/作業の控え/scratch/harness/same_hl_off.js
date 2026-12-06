// 修正48：故障の判定のつなぎを止めた（window.__BODYINJ_OFF）新しい版が、前の版とシーズン全体でまったく同じかをくらべる
// （same_hl.js と同じくらべ方。ちがいは新しい版で __BODYINJ_OFF を立てることだけ）
// node same_hl_off.js <headless(new)> <headless(old)>
const path = require('path'), crypto = require('crypto');
const { DotHeadless: DN } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(process.argv[3]) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const st = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()])); };
(async () => { const out = [];
  for (const [lbl, cfg, seed] of [['2004年 巨人 1シーズン', { team: 'G' }, 21], ['2011年 日本ハム 1シーズン', { team: 'F', leagueYear: 2011 }, 22]]) {
    const h = []; for (const C of [DN, DO]) { const H = new C({ seed, quiet: true }); if (C === DN) H.w.__BODYINJ_OFF = true; await H.run({ command: 'newSeason', args: cfg }); await H.run({ command: 'finishSeason' }); const B = H._N().bd || {}; h.push([st(H), H._N().S.done, C === DN ? { bdi: !!B.bdi, bdiG: !!B.bdiG } : null]); }
    out.push({ lbl, new: h[0], old: h[1], same: h[0][0] === h[1][0] }); console.log(JSON.stringify(out[out.length - 1])); }
  console.log(out.every(x => x.same) ? 'SAME-OFF-ALL PASS' : 'SAME-OFF-ALL FAIL'); process.exit(0); })().catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
