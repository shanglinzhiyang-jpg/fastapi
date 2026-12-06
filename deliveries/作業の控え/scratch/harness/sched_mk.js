// 回帰試験（r88 の dbl_ui）で見つけた前からの不具合：日程の画面（scList）の振替試合の日付
// node sched_mk.js <headless(直した版)> <headless(直す前の版)> <out.json>
// 実際のシーズンの記録で「ある節の自分の試合が雨で流れ、同じ節に同じ相手との振替試合を予備日に行った」形を作る（その節のふつうの試合の記録を、
// 振替の記録＝予備日の日付つき に置きかえる。ゲームが振替の記録につけるのと同じ項目 rd・rdD・mkp）。画面の並べ方だけを見る（試合は進めない）
const path = require('path'), fs = require('fs');
const [newDir, oldDir, outF] = process.argv.slice(2);
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); process.stdout.write(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1500)}\n`); };
const probe = async dir => {
  const { DotHeadless } = require(path.resolve(dir) + '/headless-api.js');
  const H = new DotHeadless({ seed: 41, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'T' } }); await H.run({ command: 'advanceGames', args: { n: 12 } });
  return H.ev(`(function(){
    const N = window.__game.state.npb, S = N.S, tid = N.mgr.team;
    const before = scList(N, S, tid), mine = before.filter(g => g.e && !g.e.rd && g.r >= 3 && g.r < S.done - 1);
    const g = mine[0]; if (!g) return { err: '使える節がない' };
    const e = g.e, D0 = g.D, md = num(D0.md) || 0;
    // 振替の日：節の日の前の日（同じ3日の区切りの空いた日の代わり。画面の並べ方を見るだけなので、日付が節の日とちがえばよい）
    const rdD = { m: D0.m, d: D0.d > 1 ? D0.d - 1 : D0.d + 1, md };
    const keep = { rd: e.rd, rdD: e.rdD, mkp: e.mkp };
    e.rd = rdD.m + '/' + rdD.d; e.rdD = rdD; e.mkp = 1;
    const rdS = e.rd; let res;
    try { const after = scList(N, S, tid);
    const slot = after.filter(x => x.r === g.r && x.o === g.o && !x.rsv && !x.fq);
    const mk = after.filter(x => x.e === e);
    const R2 = after.filter(x => x.e && x.e.rd === rdS);
    const key = x => num(x.D.m) * 100 + num(x.D.d); let chrono = true; for (let i = 1; i < after.length; i++) if (key(after[i]) < key(after[i - 1])) chrono = false;
    res = { round: g.r, opp: g.o, roundDate: D0.m + '/' + D0.d, rd: rdS, n: [before.length, after.length], played: [before.filter(x => x.e).length, after.filter(x => x.e).length],
      ppd: [before.filter(x => x.ppd).length, after.filter(x => x.ppd).length],
      slot: slot.map(x => ({ D: x.D.m + '/' + x.D.d, hasE: !!x.e, eRd: x.e ? x.e.rd || null : null, ppd: !!x.ppd })),
      mkRows: mk.map(x => ({ D: x.D.m + '/' + x.D.d, mk: x.mk || 0, rsv: x.rsv || 0 })),
      dateOk: R2.length > 0 && R2.every(x => (x.D.m + '/' + x.D.d) === x.e.rd), chrono };
    } finally { if (keep.rd === undefined) delete e.rd; else e.rd = keep.rd; if (keep.rdD === undefined) delete e.rdD; else e.rdD = keep.rdD; if (keep.mkp === undefined) delete e.mkp; else e.mkp = keep.mkp; }
    res.restored = !('rd' in e) || e.rd === keep.rd; return res;
  })()`);
};
(async () => {
  try {
    const a = await probe(newDir), b = await probe(oldDir);
    const okNew = !a.err && a.slot.length === 1 && a.slot[0].hasE === false && a.slot[0].ppd === true && a.mkRows.length === 1 && a.mkRows[0].D === a.rd && a.mkRows[0].mk === 1 && a.dateOk && a.chrono && a.played[0] === a.played[1] && a.n[1] === a.n[0] + 1 && a.ppd[1] === a.ppd[0] + 1 && a.restored;
    const bugOld = !b.err && b.slot.length === 1 && b.slot[0].hasE === true && b.slot[0].eRd === b.rd && b.slot[0].D !== b.rd && !b.dateOk;
    T('SCH-MK-01', '日程の画面：ある節の自分の試合が雨で流れ、同じ節に同じ相手との振替試合を予備日に行ったとき、その節のふつうの試合の欄は「雨で中止」（結果なし）で、振替試合は別の行に振替の日付（予備日）で「振替」の印つきで出る。行は日付の順。試合の数（結果のある行）は変わらない。直す前の版では、振替の記録がふつうの試合の欄に入り、日付が節の日になる（この不具合を再現できる）',
      okNew && bugOld, { fixed: a, before: b });
  } catch (e) { T('SCH-MK-01', '例外', false, String(e && e.stack || e)); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); process.stdout.write(`${pass}/${pass + fail} PASS\n`); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
