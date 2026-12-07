// CI4 第2段.1：深い事実性の検査（判断のときの事実）の試験（ヘッドレス）。計画 work/ci4e/CI4_S2_PLAN.md §1.3 の D-T2(c)・D-T4・D-T5・D-T6・D-T7。
// 基準は試験の前に計画で決めた（試験のあとで変えない）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_deep.js <headlessDir> <out.json> [--games 6] [--seed 31] [--team G] [--tmp <一時ファイル>]
//   D-T2(c) 同じ種・同じ入力で自分の球団の試合を進めた結果（セーブの文字・乱数・時計・試合の記録）が、深い検査の切りかえ（ci4DeepCtl({off:true})）の有り無しで同じ
//   D-T4    判断のときの値が付いた理由の数＞0。「記録で決まらない」（どちらでも決まらない）の数が、切った検査（O57zd4 と同じ数え方）より減る。条件の通らない数をそのまま報告
//   D-T5    {finishPitch} の文面の理由で、判断のときの値で照らせた数＞0。通らない数を報告
//   D-T6    作り物の例：判断のときの値を書きかえた理由（条件が偽・決め球がちがう・記録で決まる条件を逆に）を検査が数える。元に戻すと元の値
//   D-T7    セーブして読み込みなおすと判断のときの値は消え（理由はすべて「値が無い」）、記録で決まる検査は前と同じ
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const R = { hd: path.basename(hd), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); put(); };
const games = +(opt('games') || 6), seed = +(opt('seed') || 31), team = opt('team') || 'G', tmp = opt('tmp') || (outF + '.save.json');
async function play(off) {
  const H = new DotHeadless({ seed, quiet: true });
  const has = (() => { try { return typeof H.ev('ci4DeepCtl') === 'function'; } catch (e) { return false; } })();
  const r0 = await H.run({ command: 'newSeason', args: { team } }); if (r0.ok === false) throw new Error('newSeason ' + JSON.stringify(r0.error));
  if (has && off) H.ev('ci4DeepCtl')({ off: true });
  const t0 = process.hrtime.bigint(); const r = await H.run({ command: 'advanceGames', args: { n: games } }); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  if (r.ok === false) throw new Error('advanceGames ' + JSON.stringify(r.error));
  const N = H._need(), rec = (N.S.ai1035 && N.S.ai1035.recent) || [];
  const fp = { save: hh(H.saveText()), rng: String(H._rngState()), clk: String(H.w.__detGet ? H.w.__detGet() : null), recent: hh(rec), plog: hh(N.plog || null), games: rec.length, rows: rec.reduce((s, g) => s + (g.rows || []).length, 0) };
  return { H, has, ms, fp };
}
const strip = A => { // 記録で決まる部分だけ（足した欄と、判断のときの事実で変わる数を除く）
  const o = JSON.parse(JSON.stringify(A)); delete o.v; delete o.deep; delete o.scope;
  o.checks = o.checks.filter(c => c.id !== 'cond.deep' && c.id !== 'cond.recon').map(c => c.id === 'cond' ? { ...c, skip: undefined } : c);
  o.conds = o.conds.map(c => ({ cond: c.cond, n: c.n, fail: c.fail, ex: (c.ex || []).filter(e => !e.deep) })).sort((x, y) => x.cond < y.cond ? -1 : 1);
  o.flagged = o.flagged.map(f => ({ ...f, checks: f.checks.filter(k => k !== 'cond.deep' && k !== 'cond.recon') })).filter(f => f.checks.length);
  return o; };
const ck = (A, id) => A.checks.find(c => c.id === id) || {};
const skipSum = A => A.conds.reduce((s, c) => s + c.skip, 0);
(async () => {
  // ---- D-T2(c)：切りかえの有り無しで同じ ----
  const P1 = await play(false), P0 = await play(true);
  R.data.time = { onMs: +P1.ms.toFixed(0), offMs: +P0.ms.toFixed(0) }; R.data.fp = { on: P1.fp, off: P0.fp };
  if (!P1.has) { C('D-T2c', 'この版に深い検査が無い（比べる元の版）', null, { fp: P1.fp }); }
  else C('D-T2c', `同じ種（${seed}）・新しい年（${team}）で ${games}試合進めた結果（セーブ・乱数・時計・記録）が、深い検査の切りかえの有り無しで同じ`,
    ['save', 'rng', 'clk', 'recent', 'plog', 'games', 'rows'].every(k => P1.fp[k] === P0.fp[k]) && P1.fp.games > 0, { on: P1.fp, off: P0.fp });
  const H = P1.H, ev = s => H.ev(s), N = () => H._need(), memo = o => ev('ci4MemoCtl')(o);
  const audit = o => { memo({ purge: true }); return JSON.parse(JSON.stringify(ev('ci4Audit')(N(), o || {}))); };
  const A0 = audit();
  R.data.audit = { games: A0.games, rows: A0.rows, reasons: A0.reasons, deep: A0.deep || null, checks: A0.checks.map(c => ({ id: c.id, n: c.n, fail: c.fail, skip: c.skip })) };
  if (!P1.has) { R.data.audit.conds = A0.conds.map(c => ({ cond: c.cond, n: c.n, fail: c.fail, skip: c.skip })); C('BASE', '元の版の検査の数（比べる用）', null, { reasons: A0.reasons, condSkip: ck(A0, 'cond').skip, skipSum: skipSum(A0) }); put(); process.exit(0); }
  const ctl = o => ev('ci4DeepCtl')(o);
  ctl({ off: true }); const Aoff = audit(); ctl({ off: false });
  R.data.auditOff = { deep: Aoff.deep, checks: Aoff.checks.map(c => ({ id: c.id, n: c.n, fail: c.fail, skip: c.skip })) };
  R.data.condsOnOff = A0.conds.map(c => { const o = Aoff.conds.find(x => x.cond === c.cond) || {}; return { cond: c.cond, n: c.n, fail: c.fail, deep: c.deep, deepFail: c.deepFail, diff: c.diff, skip: c.skip, offSkip: o.skip }; });
  // ---- D-T4 ----
  const dp = A0.deep, cd = ck(A0, 'cond.deep'), cr = ck(A0, 'cond.recon');
  const sameRec = hh(strip(A0)) === hh(strip(Aoff));
  C('D-T4', '判断のときの値が付いた理由＞0、どちらでも決まらない数が切った検査より減る（条件の通らない数はそのまま報告）。記録で決まる部分は切った検査と同じ',
    dp.reasons > 0 && ck(A0, 'cond').skip < ck(Aoff, 'cond').skip && skipSum(A0) < skipSum(Aoff) && sameRec,
    { deep: dp, ctl: ctl({}), condSkip: [ck(Aoff, 'cond').skip, ck(A0, 'cond').skip], skipSum: [skipSum(Aoff), skipSum(A0)], sameRecordPart: sameRec,
      condDeep: { n: cd.n, fail: cd.fail, skip: cd.skip, ex: (cd.ex || []).slice(0, 8) }, condRecon: { n: cr.n, fail: cr.fail, skip: cr.skip, ex: (cr.ex || []).slice(0, 8) },
      deepFailConds: A0.conds.filter(c => c.deepFail).map(c => [c.cond, c.deepFail]), diffConds: A0.conds.filter(c => c.diff).map(c => [c.cond, c.diff]) });
  // ---- D-T5 ----
  const ts = ck(A0, 'text.slots');
  C('D-T5', '{finishPitch} の文面の理由で、判断のときの値で照らせた数＞0（通らない数を報告）', dp.fin > 0, { fin: dp.fin, finFail: dp.finFail, textSlots: { n: ts.n, fail: ts.fail, ex: (ts.ex || []).filter(e => /決め球/.test(e.why || '')).slice(0, 5) } });
  // ---- D-T6：作り物の例 ----
  const DEEP = ev('CI4_DEEP'), TI = ev('ci4TplIndex')(), RULES = ev('FINAL_RULES'), PT_N = ev('PT_N');
  const rows = []; for (const g of N().S.ai1035.recent) for (const x of g.rows || []) for (const r of x.reason || []) { const d = DEEP.get(r); if (d) rows.push({ x, r, d }); }
  const base = { cd: cd.fail, ts: ts.fail, cr: cr.fail, fin: dp.finFail, h: hh(A0) };
  const T = [];
  // (a) 条件が偽：判断のときの値がすべて真の理由の、1つ目の条件を偽にする
  const ta = rows.find(o => o.d.c.length && o.d.c.every(e => e[1] === true));
  if (ta) { const keep = ta.d.c; ta.d.c = keep.map((e, i) => i === 0 ? [e[0], false] : e); const A = audit(); ta.d.c = keep;
    const f = A.flagged.find(z => z.row === ta.x.id); T.push({ k: 'a 条件を偽に', cond: keep[0][0], ok: ck(A, 'cond.deep').fail === base.cd + 1 && !!f && f.checks.includes('cond.deep'), condDeep: [base.cd, ck(A, 'cond.deep').fail], ex: (ck(A, 'cond.deep').ex || []).find(e => e.row === ta.x.id) || null }); }
  else T.push({ k: 'a 条件を偽に', ok: false, why: '判断のときの値がすべて真の理由が無い' });
  // (b) 決め球がちがう：{finishPitch} の文面の理由の決め球を、別の球種にする
  const tb = rows.find(o => { const t = TI.get(o.r.template); return t && /\{finishPitch\}/.test(t.text) && o.d.fin != null; });
  if (tb) { const keep = tb.d.fin, other = Object.keys(PT_N).find(k => k !== keep && !String(tb.r.text).includes(PT_N[k])); tb.d.fin = other; const A = audit(); tb.d.fin = keep;
    T.push({ k: 'b 決め球を別の球種に', from: PT_N[keep], to: PT_N[other], ok: ck(A, 'text.slots').fail === base.ts + 1 && A.deep.finFail === base.fin + 1, textSlots: [base.ts, ck(A, 'text.slots').fail], finFail: [base.fin, A.deep.finFail] }); }
  else T.push({ k: 'b 決め球を別の球種に', ok: false, why: '{finishPitch} の文面の理由が無い' });
  // (c) 記録で決まる条件を逆に：記録で決まる条件（例：カウント）の判断のときの値を逆にすると、作りなおしの検査が数える
  const recOnly = new Set(['first', 'two', 'three', 'full', 'ahead', 'ballsAhead', 'c00', 'c01', 'c02', 'c10', 'c11', 'c12', 'c22', 'c30', 'c32', 'empty', 'runner', 'scoring', 'noneOut', 'oneOut', 'twoOut', 'beforeTwo']);
  const tc = rows.find(o => o.d.c.some(e => recOnly.has(e[0]) && e[1] === true));
  if (tc) { const keep = tc.d.c, i = keep.findIndex(e => recOnly.has(e[0]) && e[1] === true); tc.d.c = keep.map((e, j) => j === i ? [e[0], false] : e); const A = audit(); tc.d.c = keep;
    T.push({ k: 'c 記録で決まる条件を逆に', cond: keep[i][0], ok: ck(A, 'cond.recon').fail === base.cr + 1 && ck(A, 'cond.deep').fail === base.cd + 1, condRecon: [base.cr, ck(A, 'cond.recon').fail], condDeep: [base.cd, ck(A, 'cond.deep').fail] }); }
  else T.push({ k: 'c 記録で決まる条件を逆に', ok: false, why: '記録で決まる条件の付いた理由が無い' });
  const back = audit(); const restored = hh(back) === base.h;
  C('D-T6', '作り物の例：書きかえた理由（条件が偽・決め球がちがう・記録で決まる条件を逆に）を検査が「通らない」と数え、元に戻すと元の値（書きかえない理由は前のまま）', T.every(t => t.ok) && restored, { base, tests: T, restored, deepRows: rows.length });
  // ---- D-T7：セーブして読み込みなおす ----
  fs.writeFileSync(tmp, H.saveText());
  const rl = await H.run({ command: 'loadSave', args: { path: path.resolve(tmp) } });
  const A2 = audit();
  const recSame = hh(strip(A2)) === hh(strip(A0)), offSame = hh({ ...A2, deep: { ...A2.deep, on: null } }) === hh({ ...Aoff, deep: { ...Aoff.deep, on: null } });
  C('D-T7', '読み込みなおすと判断のときの値は消え（値が付いた理由 0・値が無い理由＝理由の数）、記録で決まる検査は前と同じ（切った検査とも同じ）',
    rl.ok !== false && A2.deep.reasons === 0 && A2.deep.missing === A2.reasons && A2.reasons === A0.reasons && recSame && offSame,
    { load: rl.ok !== false ? 'ok' : rl.error, deep: A2.deep, reasons: [A0.reasons, A2.reasons], recordPartSame: recSame, sameAsOff: offSame, condDeep: ck(A2, 'cond.deep') && { n: ck(A2, 'cond.deep').n, skip: ck(A2, 'cond.deep').skip } });
  try { fs.unlinkSync(tmp); } catch (e) { }
  const f = R.checks.filter(x => x.st === 'FAIL').length, p = R.checks.filter(x => x.st === 'PASS').length; console.log(`SUMMARY pass ${p} fail ${f}`); put(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
