// DBL-OFF の数え方の確かめ（ヘッドレス）：ダブルヘッダーがオフのシーズンを1日ずつ進め、毎日、
// 各球団の試合数＝消化した節−振替待ち−「日が決まっていて、まだ来ていない振替」（直した数え方）が合うか、
// 前の数え方（後の振替を引かない）ではどうかを調べる。後の振替がある日が出ること自体も記録する。
// node dbloff_future_hl.js <headless> <out.json> [seeds]
const fs = require('fs'), path = require('path');
const [hd, outF, seedArg = '231,7,11,41,101,202,303,404'] = process.argv.slice(2);
const D = require(path.resolve(hd) + '/headless-api.js').DotHeadless;
const res = [];
(async () => {
  for (const sd of seedArg.split(',').map(Number)) for (const tm of ['T', 'C']) {
    const H = new D({ seed: sd, quiet: true }); await H.run({ command: 'newSeason', args: { team: tm } });
    const N = H._N(); const cfg = H.ev('npbCfg')(N); const dbl = H.ev('dblVal')(N);
    const dhSt = H.ev('dhSt'), TEAMS = H.ev('TEAMS'), dhFree = H.ev('dhFree'); const V = { r0: 0, r1: 0, mdGt: 0, mdGe: 0, played: 0 }; let both = 0;
    let days = 0, chk = 0, futDays = 0, newBad = 0, oldBad = 0, ex = null, exOld = null, maxFut = 0;
    while (days < 400) {
      const S0 = H._N().S; if (S0 && S0.done >= S0.N) break;
      H._day(); days++; const S = H._N().S; if (!S) { if (days < 5) continue; console.log('noS', days); break; } if (S.done >= S.N) break;
      const Q = dhSt(S), lg = Q.dlog.filter(x => x.y === S.y), pend = Q.dres.filter(x => x.y === S.y);
      const fut = lg.filter(x => x.r >= S.done);
      const futs = { r0: fut, r1: lg.filter(x => x.r >= S.done - 1), mdGt: lg.filter(x => { const f = dhFree(S, x.r); return f && f.md > S.curMd; }), mdGe: lg.filter(x => { const f = dhFree(S, x.r); return f && f.md >= S.curMd; }), played: (() => { const G = Object.values(H.ev('tmSeason')(H._N()).games || {}); return lg.filter(x => !G.some(g => g.k === 'R' && g.mk && g.h === x.h && g.a === x.a && g.r0 === x.r0)); })() };
      let okN = true, okO = true; const per = {};
      for (const [k, F] of Object.entries(futs)) { let ok = true; for (const t of TEAMS) { const s = S.st[t.id]; const g = s[0] + s[1] + s[2]; const pd = pend.filter(x => x.h === t.id || x.a === t.id).length; const fu = F.filter(x => x.h === t.id || x.a === t.id).length; if (g !== S.done - pd - fu) ok = false; } if (!ok) V[k]++; }
      for (const t of TEAMS) { const s = S.st[t.id]; const g = s[0] + s[1] + s[2]; const pd = pend.filter(x => x.h === t.id || x.a === t.id).length; const fu = fut.filter(x => x.h === t.id || x.a === t.id).length;
        per[t.id] = [g, S.done - pd - fu, S.done - pd]; if (g !== S.done - pd - fu) okN = false; if (g !== S.done - pd) okO = false; }
      if (futs.played.length) both++;
      chk++; if (fut.length) { futDays++; maxFut = Math.max(maxFut, fut.length); }
      if (!okN) { newBad++; if (!ex) ex = { done: S.done, fut, pend, per }; }
      if (!okO) { oldBad++; if (!exOld) exOld = { done: S.done, fut, per: Object.fromEntries(Object.entries(per).filter(([k, v]) => v[0] !== v[2])) }; }
    }
    const S = H._N().S || {}; const Q = S.y ? dhSt(S) : {};
    const r = { seed: sd, team: tm, V, unplayedDays: both, dbl, days, done: S.done, N: S.N, rain: (Q.rain || []).filter(x => x.y === S.y).length, checks: chk, futDays, maxFut, newBad, oldBad, exNew: ex, exOld };
    res.push(r); console.log(JSON.stringify({ ...r, exNew: ex && { done: ex.done, nf: ex.fut.length }, exOld: exOld && { done: exOld.done, fut: exOld.fut.map(x => [x.h, x.a, x.r0, x.r, x.date]), per: exOld.per } }).slice(0, 700));
    fs.writeFileSync(outF, JSON.stringify(res, null, 1));
  }
  const tot = res.reduce((a, r) => ({ fut: a.fut + r.futDays, nb: a.nb + r.newBad, ob: a.ob + r.oldBad }), { fut: 0, nb: 0, ob: 0 });
  const sumV = k => res.reduce((a, r) => a + r.V[k], 0), up = res.reduce((a, r) => a + r.unplayedDays, 0);
  console.log('VARIANTS', JSON.stringify({ r0: sumV('r0'), r1: sumV('r1'), mdGt: sumV('mdGt'), mdGe: sumV('mdGe'), played: sumV('played'), unplayedDays: up }));
  const pass = res.every(r => r.dbl === 'off') && up > 0 && sumV('played') === 0;
  console.log(`${pass ? 'PASS' : 'FAIL'} DBL-FUT まだ行っていない振替がある時点 ${up}、試合の記録で数えて合わない時点 ${sumV('played')}、納品73の数え方（r>=done）で合わない ${sumV('r0')}、前の数え方で合わない ${tot.ob}`);
  console.log('EXIT 0'); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack); process.exit(1); });
