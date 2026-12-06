// 修正25：二軍だけの選手の選手カード「年度別」の試験
// node off_fyr.js <headlessDir（新）> <headlessDir（前）> <save.json（シーズンの終わり・二軍の成績あり）> <out.json>
const fs = require('fs'), path = require('path');
const [hd, hdOld, save, outF] = process.argv.slice(2);
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 2500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const mk = d => { const { DotHeadless } = require(path.resolve(d) + '/headless-api.js'); const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(save); return H; };
try {
  const H = mk(hd), N = H._N(), S = N.S, yr = H.ev('yearRows'), fr = H.ev('fsYearRows'), fv = H.ev('fsViews'), B = H.ev('B'), Pp = H.ev('Pp');
  const Ho = mk(hdOld), No = Ho._N(), fvo = Ho.ev('fsViews');
  const all = Object.values(N.L.players).filter(p => p && p.team && p.id !== 'ME');
  const farmOnly = all.filter(p => !yr(N, p).length && fr(N, p).length), both = all.filter(p => yr(N, p).length && fr(N, p).length);
  const fb = farmOnly.find(p => p.pos !== 'P'), fp = farmOnly.find(p => p.pos === 'P'), bb = both.find(p => p.pos !== 'P'), bp = both.find(p => p.pos === 'P');
  // 1. 見方：二軍で数えている記録の見方＋二軍用の「率」。投手の1打席ごとの記録の見方（被打率など）は出さない
  const vB = fv(N, fb).map(v => v.n), vP = fv(N, fp).map(v => v.n), vBo = fvo(No, No.L.players[fb.id]).map(v => v.n), vPo = fvo(No, No.L.players[fp.id]).map(v => v.n), vBoth = fv(N, bb).map(v => v.n);
  rec('FY-VIEWS', JSON.stringify(vB) === JSON.stringify(['基本', '打撃', '選球・走塁', '率']) && JSON.stringify(vP) === JSON.stringify(['基本', '投球', '内容', '率']) && JSON.stringify(vBoth) === JSON.stringify(vB),
    { note: '二軍の年度別の切りかえ。打者：基本・打撃・選球・走塁・率／投手：基本・投球・内容・率。一軍の選手の「二軍」の切りかえも同じ。修正前は打者3つ、投手は「被打率」「左右・場面」「被打の内訳」（二軍では数えていないので－だけ）が入っていた', farmOnly: farmOnly.length, batter: [fb.n, vB], pitcher: [fp.n, vP], old: { batter: vBo, pitcher: vPo }, firstTeamPlayer: [bb.n, vBoth] });
  // 2. 「率」の数：二軍の成績から手で計算した数と同じ・すべての見方で「－」以外の数が出る（打席・投球回があれば）
  const chk = (p, isP) => { const V = fv(N, p), rows = fr(N, p), bad = []; for (const r of rows) for (const v of V) for (const q of v.c) { let x; try { x = q[1](r.a, {}); } catch (e) { x = 'ERR'; } if (x === 'ERR' || x === undefined || (typeof x === 'number' && !Number.isFinite(x)) || /NaN|Infinity/.test(String(x))) bad.push([r.y, v.n, q[0], x]); } return bad; };
  const r0 = fr(N, fb).slice(-1)[0].a, rate = fv(N, fb).find(v => v.n === '率'), obp = (r0[B.H] + r0[B.BB] + r0[B.HBP]) / (r0[B.AB] + r0[B.BB] + r0[B.HBP] + r0[B.SF]), slg = (r0[B.H] + r0[B.D] + 2 * r0[B.T] + 3 * r0[B.HR]) / r0[B.AB];
  const fmt = H.ev('fmtAvg'), rc = rate.c.map(q => q[1](r0, {}));
  const p0 = fr(N, fp).slice(-1)[0].a, rateP = fv(N, fp).find(v => v.n === '率'), whip = ((p0[Pp.H] + p0[Pp.BB]) * 3 / p0[Pp.OUT]).toFixed(2), k9 = (p0[Pp.K] * 27 / p0[Pp.OUT]).toFixed(1), pc = rateP.c.map(q => q[1](p0, {}));
  const badAll = farmOnly.slice(0, 60).flatMap(p => chk(p, p.pos === 'P').map(b => [p.n, ...b]));
  rec('FY-RATE', rc[0] === fmt(obp) && rc[1] === fmt(slg) && rc[2] === fmt(obp + slg) && pc[0] === whip && pc[1] === k9 && !badAll.length,
    { note: '二軍用の「率」：出塁率・長打率・OPS（打者）、WHIP・K/9（投手）が二軍の成績から手で計算した数と同じ。二軍だけの選手60人のすべての年・見方・列で、計算できない数（NaN など）が出ない（打数・投球回が0の年は「-」）', batter: { n: fb.n, cols: rate.c.map(q => q[0]), vals: rc, hand: [fmt(obp), fmt(slg), fmt(obp + slg)] }, pitcher: { n: fp.n, cols: rateP.c.map(q => q[0]), vals: pc, hand: [whip, k9] }, bad: badAll.slice(0, 5) });
  // 3. 「成績をくわしく見る」の年度別：二軍だけの選手は二軍の表（通算＝年の合計）。一軍の選手は修正前と同じ
  const pb = H.ev('psYearBlocks'), pbo = Ho.ev('psYearBlocks');
  const blB = pb(N, fb, false), blP = pb(N, fp, true), tb = blB.filter(b => b.t === 'table'), tp = blP.filter(b => b.t === 'table');
  const rowsB = fr(N, fb), sumG = rowsB.reduce((s, r) => s + r.a[B.G], 0), sumPA = rowsB.reduce((s, r) => s + r.a[B.PA], 0);
  const totB = tb[0].rows.find(r => r.c[0] && r.c[0].s === '通算'), totB2 = tb[1].rows.find(r => r.c[0] && r.c[0].s === '通算');
  const sameFirst = [bb, bp].every(p => JSON.stringify(pb(N, p, p.pos === 'P')) === JSON.stringify(pbo(No, No.L.players[p.id], p.pos === 'P')));
  const oldB = pbo(No, No.L.players[fb.id], false);
  rec('FY-RICH', tb.length === 2 && tp.length === 2 && tb[0].rows.length === rowsB.length + (rowsB.length > 1 ? 1 : 0) && (rowsB.length < 2 || (totB.c[2] === sumG && totB2.c[2] === sumPA)) && sameFirst && oldB.length === 1 && oldB[0].t === 'empty',
    { note: '「成績をくわしく見る」の年度別タブ：一軍の成績がない選手は、二軍の年度別成績（基本と内訳の2つの表・通算の行＝年の合計）。修正前は「まだ一軍の成績がない」だけだった。一軍の成績がある選手は修正前と同じ', batter: fb.n, heads: tb.map(t => t.head), rows: tb[0].rows.map(r => r.c.map(x => x && x.s || x)), sumG, sumPA, pitcherHeads: tp.map(t => t.head), firstTeamSame: sameFirst, old: oldB });
  // 4. カードの上の今季の行・「まだ一軍の成績がない」の文
  const nt = H.ev('fyNoneText'), et = H.ev('fyEmptyText'), noFarm = all.find(p => !yr(N, p).length && !fr(N, p).length && !(S.farm && S.farm[p.id]));
  const fF = S.farm[fb.id], tB = nt(N, fb, false, '今季の出場なし'), tP = nt(N, fp, true, '今季の登板なし');
  rec('FY-HEAD', /^二軍 \d+試合 打率/.test(tB) && tB.includes(`${fF.b[0]}試合`) && /^二軍 \d+登板 \d+勝\d+敗/.test(tP) && nt(N, noFarm || { id: 'none' }, false, '今季の出場なし') === '今季の出場なし' && et(N, fb) === 'まだ一軍の成績がない（二軍の成績は下）' && (!noFarm || et(N, noFarm) === 'まだ一軍の成績がない'),
    { note: '選手カードの上の今季の行：一軍に出ていなくて二軍に出ていれば「二軍 ○試合 打率…」（投手は「二軍 ○登板 ○勝○敗 防御率…」）。二軍にも出ていなければこれまでどおり「今季の出場なし」。年度別の「まだ一軍の成績がない」に「（二軍の成績は下）」', batter: tB, pitcher: tP, noFarm: noFarm && noFarm.n, empty: et(N, fb) });
} catch (e) { rec('FY-ERROR', false, { err: String(e && e.stack || e) }); }
process.exit(0);
