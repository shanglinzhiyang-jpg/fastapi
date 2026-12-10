// same_hl.js（dot-npb-design/scripts）の写し。敬遠の記録（打者の配列の 43・44 を足した）のために、変えたのは次の 2 つだけ（試験の前に決めた）：
//  ・hash の S.bs は、各配列の 0〜42（前の版の長さ BL＝43）だけにする（足した 43・44 を除く）。ほかの項目（S.st・S.ps・S.done・選手・乱数の状態）は同じ。
//  ・新しい版の打者の 43 の合計＝投手の Pp.IBB の合計、44＝B.G（全員）も出す。
// node same_hl_ibb.js <headless(new)> <headless(old)>
const path = require('path'), crypto = require('crypto');
const { DotHeadless: DN } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(process.argv[3]) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const cut = bs => Object.fromEntries(Object.entries(bs || {}).map(([k, a]) => [k, Array.isArray(a) ? a.slice(0, 43) : a]));
const st = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, cut(S.bs), S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()])); };
const ibb = H => { const S = H._N().S; let b = 0, p = 0, gBad = 0, n = 0; for (const a of Object.values(S.bs || {})) { n++; b += +(a[43] || 0); if (+(a[44] || 0) !== +(a[0] || 0)) gBad++; } for (const a of Object.values(S.ps || {})) p += +(a[43] || 0); return { bIbb: b, pIbb: p, gBad, n }; };
(async () => { const out = [];
  for (const [lbl, cfg, seed] of [['2004年 巨人 1シーズン', { team: 'G' }, 21], ['2011年 日本ハム 1シーズン', { team: 'F', leagueYear: 2011 }, 22]]) {
    const h = []; let ib = null; for (const [i, C] of [DN, DO].entries()) { const H = new C({ seed, quiet: true }); await H.run({ command: 'newSeason', args: cfg }); await H.run({ command: 'finishSeason' }); h.push([st(H), H._N().S.done]); if (i === 0) ib = ibb(H); }
    out.push({ lbl, new: h[0], old: h[1], same: h[0][0] === h[1][0], ibbNew: ib, ibbOk: ib.bIbb === ib.pIbb && ib.gBad === 0 }); console.log(JSON.stringify(out[out.length - 1])); }
  console.log(out.every(x => x.same) ? 'SAME-ALL PASS' : 'SAME-ALL FAIL'); console.log(out.every(x => x.ibbOk) ? 'IBB-SUM PASS' : 'IBB-SUM FAIL'); process.exit(0); })();
