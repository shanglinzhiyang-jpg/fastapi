// BASEBALL PHYSICS 1.0 — P3-1 の単体試験（1つのプレーを解決する純粋な計算 BP3.resolve。試合にはまだつながっていない）
// node bp3_unit.js <headlessDir> <out.json> [--src <module.js>]
//   --src：組み立てなおす前の確認用。モジュールのソースをエンジンの中で評価して、その BP3 を試す（正式な結果は --src なしで取る）
// 仕様書 62章の再現ケース（スクイズ・リクエストの EXT をのぞく10件）と、65・66・67・68章のうち P3-1 の範囲の試験。
// P3-1 で作っていないもの（試合へのコミット・成績・UI など）は「対象外」と書き、合格にしない。
const path = require('path'), fs = require('fs');
const args = process.argv.slice(2), hdir = args[0], outF = args[1], srcI = args.indexOf('--src'), SRC = srcI >= 0 ? args[srcI + 1] : null;
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const R = [];
const T = (id, d, st, v) => { const s = st === true ? 'PASS' : st === false ? 'FAIL' : st; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 700)}`); };
const J = x => JSON.stringify(x);
(async () => {
  const H = new DotHeadless({ seed: 11, quiet: true });
  await H.run({ command: 'newSeason', args: { team: 'G' } });
  const BP = H.ev('BP');
  let BP3 = null;
  if (SRC) { const src = fs.readFileSync(SRC, 'utf8'); BP3 = H.ev(`(function(){\n${src}\n;return BP3;})()`); }
  else BP3 = H.ev('BP3');
  if (!BP || !BP3) { T('BP3-LOAD', 'エンジンの中に BP と BP3 がある', false); throw new Error('no BP3'); }
  T('BP3-LOAD', `エンジンの中に BP3 がある（${SRC ? 'ソースから評価：確認用' : '組み立てたエンジンのもの'}）・版 ${BP3.VER.model}`, true, BP3.VER);
  const X = BP3._t, D = BP.D, STD = BP.PARK_STD;
  const rng0 = H._rngState();
  // ---- 試験の入力を作る道具 ----
  const fld = over => { const o = {}; for (const p of BP3.POS) o[p] = { id: p, ab: {}, apt: 1 }; if (over) for (const k of Object.keys(over)) o[k] = Object.assign({ id: k, apt: 1 }, over[k], { ab: Object.assign({}, over[k].ab || {}) }); return o; };
  const RN = (id, ab) => ({ id, ab: ab || {} });
  const inp = (name, o) => Object.assign({ geo: STD, fielders: fld(), batter: RN('B'), side: 'R', runners: [null, null, null], outs: 0, key: ['u3', name], fix: { noPerception: true } }, o || {});
  const res = (name, o) => BP3.resolve(inp(name, o));
  const ev = (r, type, f) => r.events.filter(e => e.type === type && (!f || f(e)));
  const pol = X.pol;
  const pathOf = (L, geo) => BP3.path(BP.launch(L.v, BP.U.deg2rad(L.th), BP.U.deg2rad(L.ph), { back: L.back || 0, side: L.side || 0 }), geo || STD);
  const sum = r => ({ code: r.code, prim: r.primary && r.primary.pos, mode: r.primary && r.primary.mode, outs: r.outsAdded, runs: r.runs.map(x => x.who), bases: r.bases, flags: Object.keys(r.flags).filter(k => r.flags[k]), E: r.credits.E, ok: r.ok, err: r.err });
  const parkW = (fh, id) => BP.parkFrom({ lf: 100, lc: 110, cf: 120, rc: 110, rf: 100, fh, roof: 'open', turf: 'art', foul: 'std' }, { id: id || ('w' + fh) });
  // 打球の例（どれも「この試験の固定入力」。実在の選手の記録ではない）
  const L = {
    hole: { v: 42, th: -3, ph: -25, back: -500 }, mid: { v: 40, th: -4, ph: -6, back: -500 }, weak: { v: 18, th: -10, ph: 5, back: -300 },
    rcFly: null, wall: null, single: null, shallow: null, deep: null, popup: { v: 30, th: 65, ph: 5, back: 3000 }, ssGB: { v: 38, th: -5, ph: -12, back: -500 },
  };
  // ---- 打球を探す（固定の格子から、条件に合う最初のものを選ぶ。探し方も決定的） ----
  const find = (pred, grid) => { for (const g of grid) { const r = pred(g); if (r) return Object.assign({ L: g }, r); } return null; };
  const grid = (vs, ths, phs, back) => { const a = []; for (const v of vs) for (const th of ths) for (const ph of phs) a.push({ v, th, ph, back }); return a; };

  // ========== 62章 1：強い三遊間ゴロ（遊撃の初めの位置で届くかが変わる） ==========
  { const a = res('c1a', { launch: L.hole }), ssHole = pol(46, -21), b = res('c1b', { launch: L.hole, align: { SS: ssHole } });
    const T0 = pathOf(L.hole), kSS = BP3.kin({ id: 'SS', ab: {} }, 'SS', false), ga = BP3.intercept(T0, pol(46, -14), kSS, 0, {}).gnd, gb = BP3.intercept(T0, ssHole, kSS, 0, {}).gnd;
    T('BP-C62-01', '62章 強い三遊間ゴロ：遊撃を三遊間へ寄せると、遊撃が届く所が早く・余裕が大きくなり、担当が遊撃に変わる（ほかは同じ入力）',
      !!(ga && gb && gb.margin > ga.margin && a.primary.pos !== 'SS' && b.primary.pos === 'SS'), { std: sum(a), moved: sum(b), marginStd: ga && +ga.margin.toFixed(3), marginMoved: gb && +gb.margin.toFixed(3) });
    // BP-066：反対方向の穴（遊撃を三遊間へ寄せると、二遊間よりのゴロに遊撃が届きにくくなる）
    const T1 = pathOf(L.mid), m0 = BP3.intercept(T1, pol(46, -14), kSS, 0, {}).gnd, m1 = BP3.intercept(T1, ssHole, kSS, 0, {}).gnd, c0 = res('c1c', { launch: L.mid }), c1 = res('c1d', { launch: L.mid, align: { SS: ssHole } });
    T('BP-066', '初めの守備位置：遊撃を三遊間へ寄せると三遊間は守れるが、反対の二遊間よりのゴロでは遊撃の余裕が減る（穴ができる）',
      !!(m0 && (!m1 || m1.margin < m0.margin)), { midStd: m0 && +m0.margin.toFixed(3), midMoved: m1 && +m1.margin.toFixed(3), resStd: sum(c0), resMoved: sum(c1) }); }

  // ========== 62章 2：内野正面の弱いゴロ（打者の走力で一塁に着く余裕が変わる） ==========
  { const slow = res('c2', { launch: L.weak, batter: RN('B', { spd: 25 }) }), fast = res('c2', { launch: L.weak, batter: RN('B', { spd: 95 }) });
    const p1 = r => (r.log.decision && r.log.decision.options.find(o => o.base === 1) || {}).pOut;
    const tS = BP3.arrive({ rk: BP3.runKin(RN('B', { spd: 25 }), true, 'R'), u0: 0, t0: BP3.K.bReactR }, 1), tF = BP3.arrive({ rk: BP3.runKin(RN('B', { spd: 95 }), true, 'R'), u0: 0, t0: BP3.K.bReactR }, 1);
    T('BP-C62-02', '62章 内野正面の弱いゴロ：打者の走力だけを上げると、一塁に着く時刻が早くなり、一塁でアウトにできる見込みが下がる',
      tF < tS && p1(fast) < p1(slow), { tSlow: +tS.toFixed(3), tFast: +tF.toFixed(3), pOutSlow: p1(slow), pOutFast: p1(fast), slow: sum(slow), fast: sum(fast) });
    T('BP-081', '打者の走力だけを変えると一塁に着く時刻が変わる（走力25→95で早くなる。3.8〜5.0秒の範囲）', tF < tS && tF > 3.3 && tS < 5.3, { tSlow: +tS.toFixed(3), tFast: +tF.toFixed(3) }); }

  // ========== 62章 3：右中間の飛球（中堅と右翼の初動の差で担当・捕球が変わる） ==========
  { const g = grid([38, 40, 42, 44, 46], [24, 27, 30, 33], [10, 12, 14, 16, 18], 2000);
    const hit = find(Lx => { const a = res('c3', { launch: Lx, fix: { noPerception: true, react: { CF: 0.20, RF: 0.65 } } }), b = res('c3', { launch: Lx, fix: { noPerception: true, react: { CF: 0.65, RF: 0.20 } } });
      if (a.primary && b.primary && a.primary.mode === 'air' && b.primary.mode === 'air' && a.primary.pos === 'CF' && b.primary.pos === 'RF') return { a, b }; return null; }, g);
    T('BP-C62-03', '62章 右中間の飛球：中堅の反応が速く右翼が遅いと中堅が、逆なら右翼が担当する（同じ打球）', !!hit, hit ? { L: hit.L, cfFast: sum(hit.a), rfFast: sum(hit.b), pCatchA: hit.a.log.pCatch, pCatchB: hit.b.log.pCatch } : '格子の中に該当の打球がなかった');
    L.rcFly = hit && hit.L; }

  // ========== 62章 4：外野フェンス直撃（壁の高さで壁に当たるか越えるかが変わる） ==========
  { const g = grid([42, 43, 44, 45, 46, 47, 48], [20, 22, 24, 26], [0, -8, 8], 1800);
    const hit = find(Lx => { const lo = res('c4', { launch: Lx, geo: parkW(1.0) }), hi = res('c4', { launch: Lx, geo: parkW(8.0) });
      if (lo.code === 'HR' && hi.code !== 'HR' && hi.ok && hi.batted.wall) return { lo, hi }; return null; }, g);
    T('BP-C62-04', '62章 フェンス直撃：同じ打球で、壁が低い（1m）と越えて本塁打、高い（8m）と壁に当たって場内に残る（本塁打にしない）', !!hit, hit ? { L: hit.L, low: sum(hit.lo), high: sum(hit.hi), wall: hit.hi.batted.wall } : '格子の中に該当の打球がなかった');
    L.wall = hit && hit.L; }

  // ========== 62章 5：外野の単打・二塁走者（外野手の肩で本塁に向かうかが変わる） ==========
  { const g = grid([28, 30, 32, 34, 36, 38, 40, 42, 44], [6, 9, 12, 15, 18], [-40, -35, -30, -25, -20, -15, -10, -5, 0, 5, 10, 15, 20, 25, 30, 35, 40], 800);
    const hit = find(Lx => { const w = res('c5', { launch: Lx, runners: [null, RN('R2'), null], fielders: fld({ LF: { ab: { arm: 20 } }, CF: { ab: { arm: 20 } }, RF: { ab: { arm: 20 } } }) }), s = res('c5', { launch: Lx, runners: [null, RN('R2'), null], fielders: fld({ LF: { ab: { arm: 95 } }, CF: { ab: { arm: 95 } }, RF: { ab: { arm: 95 } } }) });
      const tw = (w.log.decision && w.log.decision.runners || []).find(x => x.who === 'R2'), ts = (s.log.decision && s.log.decision.runners || []).find(x => x.who === 'R2');
      if (w.code === '1B' && s.code === '1B' && w.primary.mode === 'ground' && tw && ts && tw.target === 4 && ts.target === 3) return { w, s }; return null; }, g);
    T('BP-C62-05', '62章 外野の単打・二塁走者：外野手の肩が弱い（20）と二塁走者は本塁へ、強い（95）と三塁で止まる（同じ打球・同じ走者）', !!hit, hit ? { L: hit.L, weakArm: sum(hit.w), strongArm: sum(hit.s) } : '格子の中に該当の打球がなかった');
    L.single = hit && hit.L; }

  // ========== 62章 6：内野安打の候補（送球のずれで一塁手の補う時間が変わる） ==========
  { const g = grid([30, 33, 36, 39, 42, 21, 24, 27, 45], [-6, -3, 0, -9, 3], [-30, -27, -24, -21, -18, -33, -15, -12], -500); // P6（r94）：送球の下限が速くなり（trLo）、前の格子（はじめの 75 球）に該当の打球がなくなったので、速さ・角度・方向の格子を広げた（試験の中身＝ずれ 1.8 m・ずれ 0 の比べ方は同じ）
    const K6 = H.ev('BP3_K'), OFF6 = Math.min(1.8, +(K6.accWild - 0.05).toFixed(2)); // P6（r94）：P6 の校正で悪送球になるずれ accWild が 2.6→1.75 m になり、1.8 m は「受け手が捕れない悪送球」になった。受け手が補える範囲（accAdj〜accWild）の上のほうのずれで確かめる（P3〜P5 の係数では 1.8 m のまま）
    const hit = find(Lx => { const a = res('c6', { launch: Lx, fix: { noPerception: true, throwOff: [0] } }), b = res('c6', { launch: Lx, fix: { noPerception: true, throwOff: [OFF6] } });
      if (a.primary && a.primary.pos === 'SS' && a.code === 'GO' && b.code === '1B' && b.flags.inf) return { a, b }; return null; }, g);
    const rcv = r => (ev(r, 'receive', e => e.base === 1)[0] || {});
    T('BP-C62-06', `62章 内野安打の候補：遊撃の一塁への送球がずれる（${OFF6}m・受け手が補える範囲）と、一塁手が補う時間がかかって受ける時刻が遅れ、アウトが内野安打に変わる（ずれ0ではアウト）`, !!(hit && rcv(hit.b).t > rcv(hit.a).t && /それた/.test(rcv(hit.b).cause || '')), hit ? { L: hit.L, straight: sum(hit.a), off: sum(hit.b), rcvA: rcv(hit.a), rcvB: rcv(hit.b) } : '格子の中に該当の打球がなかった'); }

  // ========== 62章 7：浅い飛球・三塁走者（捕球→タッチアップ→送球を時刻の順に） ==========
  { const g = grid([28, 30, 32, 34, 36, 38, 40, 42], [28, 32, 36], [-20, 0, 20], 2000);
    let shallow = null, deep = null;
    for (const Lx of g) { const r = res('c7', { launch: Lx, runners: [null, null, RN('R3')], outs: 0 }); if (r.code !== 'FO') continue; const run = ev(r, 'run', e => e.who === 'R3')[0], outR = ev(r, 'out', e => e.who === 'R3')[0];
      if (!run && !outR && !shallow) shallow = { Lx, r }; if ((run || outR) && !deep) deep = { Lx, r }; if (shallow && deep) break; }
    let ok = !!(shallow && deep), det = {};
    if (deep) { const r = deep.r, c = ev(r, 'catch')[0], run = ev(r, 'run', e => e.who === 'R3')[0], outR = ev(r, 'out', e => e.who === 'R3')[0], th = ev(r, 'throw')[0];
      const tDep = c.t + Math.round(BP3.K.tagReact * 1000), t3 = (run || outR).t;
      ok = ok && c && t3 > tDep && (!th || th.t >= c.t) && r.eventsMonotonic; det = { deep: sum(deep.r), catchT: c && c.t, tagDepartMin: tDep, r3T: t3, throwT: th && th.t, sf: r.flags.sf }; }
    if (shallow) det.shallow = sum(shallow.r);
    T('BP-C62-07', '62章 浅い飛球・三塁走者：浅い飛球では三塁走者は走らず、深い飛球では捕球のあと（捕球の時刻＋反応）に走り出して本塁へ。送球は捕球のあと。時刻はいつも増える', ok, det);
    T('BP-088', 'タッチアップの基準の時刻は捕球が確定した時刻（その前には走り出さない）', ok, det); }

  // ========== 62章 8：一塁走者・二遊間ゴロ（一つめのアウトから二つめの送球へ） ==========
  { const r = res('c8', { launch: L.ssGB, runners: [RN('R1'), null, null], outs: 0, fix: { noPerception: true, throwOff: [0, 0], catchU: [0] } });
    const o2 = ev(r, 'out', e => e.base === 2)[0], o1 = ev(r, 'out', e => e.base === 1)[0], th = ev(r, 'throw'), t2 = th.find(e => e.base === 1);
    const ok = !!(o2 && o1 && t2 && o2.t < t2.t && t2.t < o1.t && t2.actor === o2.by && r.flags.dp && r.outsAdded === 2 && r.credits.DP.length === 3);
    T('BP-C62-08', '62章 一塁走者・二遊間ゴロ：二塁のフォースアウト → 二塁に入った野手が一塁へ送球 → 一塁でアウト（併殺）。時刻の順と送球した人がつながる', ok, { s: sum(r), out2: o2, throw2: t2, out1: o1, dp: r.credits.DP }); }

  // ========== 62章 9：打球処理中の落球（拾いなおす・進塁・安打か失策か） ==========
  { const g = grid([30, 32, 34, 36, 38], [28, 32, 36], [-20, 0, 20], 2000);
    let easy = null, hard = null;
    for (const Lx of g) { const r = res('c9', { launch: Lx, runners: [RN('R1'), null, null], fix: { noPerception: true, catchU: [0.99999] } });
      if (!r.primary || r.primary.mode !== 'air' || !r.ok) continue; const m = r.log.ordinaryEffortModel;
      if (m && m.margin >= 0.6 && m.pCatch >= 0.95 && !easy) easy = { Lx, r }; }
    // 捕るのがむずかしい球（飛びこむ・標準の野手では届かない）：落としても失策にしない
    for (const Lx of grid([36, 38, 40, 42, 44, 46], [14, 17, 20, 23], [-30, -15, 15, 30], 1600)) { const r = res('c9h', { launch: Lx, fix: { noPerception: true, catchU: [0.99999] } });
      if (r.primary && r.primary.mode === 'air' && /捕れなかった/.test(r.log.failureReason || '') && !hard) { hard = { Lx, r }; break; } }
    let ok = !!(easy && hard), det = {};
    if (easy) { const r = easy.r, d = ev(r, 'drop')[0], s = ev(r, 'secure')[0]; ok = ok && d && s && s.t > d.t && s.actor === d.actor && r.code === 'ROE' && r.credits.E.includes(d.actor) && r.hitBases === 0; det.easy = Object.assign(sum(r), { drop: d, secure: s }); }
    if (hard) { const r = hard.r; ok = ok && r.credits.E.length === 0 && r.code !== 'ROE'; det.hard = Object.assign(sum(r), { why: r.log.failureReason }); }
    T('BP-C62-09', '62章 打球処理中の落球：普通に捕れる飛球を落とすと、同じ野手が拾いなおし（落ちた時刻より後）、失策（ROE・安打にしない）。むずかしい球を落としても失策にしない', ok, det);
    T('BP-072', '捕れない（むずかしい）球に、普通の努力の失策を記録しない', !!(hard && hard.r.credits.E.length === 0), det.hard || null);
    T('BP-073', 'はじいた・落とした球を拾いなおすとき、球を持つのは1人だけ（落とした人と拾った人が同じ・拾ったのは1回）', !!(easy && ev(easy.r, 'secure').length === 1 && ev(easy.r, 'secure')[0].actor === ev(easy.r, 'drop')[0].actor), easy ? { drop: ev(easy.r, 'drop'), secure: ev(easy.r, 'secure') } : null); }

  // ========== 62章 10・BP-090〜092・094：第三アウトの種類と得点 ==========
  { // 組み立てた走者とできごとで裁定だけを試す（時刻は ms）
    const mkRun = (who, from, target) => ({ who, id: who, from, rk: BP3.runKin(RN(who), who === 'B', 'R'), u0: from * D, t0: 0, target, out: false, scored: false, isB: who === 'B' });
    const play = (outs0, evs, runs, code) => { const Q = X.queue(), out = X.newOut(['tp'], outs0); for (const e of evs) Q.push(e); const RUN = runs.map(r => mkRun(...r)); RUN.forEach(r => { r.target = r.from; }); for (const e of evs) if (e.type === 'out') { const r = RUN.find(x => x.who === e.who); if (r) r.out = true; }
      for (const e of runs.filter(x => x[2] === 4)) { const r = RUN.find(x => x.who === e[0]); r.target = 3; } // 到着のできごとは下で手で足す
      for (const e of evs) if (e.type === 'run') { const r = RUN.find(x => x.who === e.who); if (r) r.target = 3; }
      return X.finish(out, Q, RUN, outs0, { code: code || 'FC', hitB: 0, inPlay: true }, [null, null, null]); };
    // 二死・三塁走者が 3.000秒に生還、打者の一塁でのアウト（一塁に着く前）が 4.000秒：得点は無効
    const a = play(2, [{ t: 3.0, type: 'run', who: 'R3', id: 'R3', base: 4 }, { t: 4.0, type: 'out', who: 'B', id: 'B', base: 1, how: 'force', force: true }], [['B', 0, 1], ['R3', 3, 4]], 'GO');
    // 二死・三塁走者が 3.000秒に生還、一塁走者の三塁でのタッチアウトが 4.000秒（タイムプレー）：得点は有効
    const b = play(2, [{ t: 3.0, type: 'run', who: 'R3', id: 'R3', base: 4 }, { t: 4.0, type: 'out', who: 'R1', id: 'R1', base: 3, how: 'tag' }], [['B', 0, 1], ['R1', 1, 3], ['R3', 3, 4]]);
    // 同じタイムプレーで、生還がタッチアウトの 1ms 前／1ms 後
    const c1 = play(2, [{ t: 3.999, type: 'run', who: 'R3', id: 'R3', base: 4 }, { t: 4.0, type: 'out', who: 'R1', id: 'R1', base: 3, how: 'tag' }], [['B', 0, 1], ['R1', 1, 3], ['R3', 3, 4]]);
    const c2 = play(2, [{ t: 4.001, type: 'run', who: 'R3', id: 'R3', base: 4 }, { t: 4.0, type: 'out', who: 'R1', id: 'R1', base: 3, how: 'tag' }], [['B', 0, 1], ['R1', 1, 3], ['R3', 3, 4]]);
    // 二死・第三アウトが二塁のフォースアウト（4.000秒）で、三塁走者はその前（2.500秒）に生還：得点は無効
    const d = play(2, [{ t: 2.5, type: 'run', who: 'R3', id: 'R3', base: 4 }, { t: 4.0, type: 'out', who: 'R1', id: 'R1', base: 2, how: 'force', force: true }], [['B', 0, 1], ['R1', 1, 2], ['R3', 3, 4]]);
    T('BP-C62-10', '62章 二死・複数走者：第三アウトが打者の一塁到達前のアウトなら得点なし、走者のタッチアウト（タイムプレー）でその前に生還していれば得点', a.runs.length === 0 && b.runs.length === 1 && a.inningOver && b.inningOver, { forceB: { runs: a.runs, third: a.thirdOut, notes: a.notes }, tagPlay: { runs: b.runs, third: b.thirdOut } });
    T('BP-091', '第三アウト（タッチアウト 4.000秒）の 1ms 前の生還は得点、1ms 後の生還は得点にならない', c1.runs.length === 1 && c2.runs.length === 0, { before1ms: c1.runs, after1ms: c2.runs, voidAfter: c2.events.filter(e => e.void) });
    T('BP-092', '第三アウトがフォースアウトなら、その前に生還した走者の得点も無効', d.runs.length === 0 && d.notes.length > 0, { runs: d.runs, notes: d.notes });
    // 三重殺：0アウトで 3つのアウトのできごと（時刻の順）→ 3つ数え、3つめのあとのできごとは数えない
    const tp = play(0, [{ t: 2.0, type: 'out', who: 'R2', id: 'R2', base: 3, how: 'force', force: true }, { t: 2.8, type: 'out', who: 'R1', id: 'R1', base: 2, how: 'force', force: true }, { t: 3.9, type: 'out', who: 'B', id: 'B', base: 1, how: 'force', force: true }, { t: 4.5, type: 'run', who: 'R3', id: 'R3', base: 4 }], [['B', 0, 1], ['R1', 1, 2], ['R2', 2, 3], ['R3', 3, 4]]);
    T('BP-094', '三重殺：時刻の順に3つのアウトを数え、3つめのあとの生還は数えない（できごとに void の印）', tp.outsAdded === 3 && tp.runs.length === 0 && tp.events.some(e => e.void && e.type === 'run'), { outs: tp.outs, runs: tp.runs });
    // 実際の解決：二死・三塁走者・飛球を捕る → 得点なし
    const g = grid([34, 36, 38, 40], [28, 32], [-10, 0, 10], 2000); let f = null;
    for (const Lx of g) { const r = res('c10', { launch: Lx, runners: [null, null, RN('R3')], outs: 2, fix: { noPerception: true, catchU: [0] } }); if (r.code === 'FO') { f = r; break; } }
    T('BP-090', '二死の飛球の捕球が第三アウト：三塁走者は生還を数えない（得点0・回が終わる）', !!(f && f.runs.length === 0 && f.inningOver && f.outsAdded === 1), f ? sum(f) : '飛球が見つからない'); }

  // ========== 規則：内野フライ・エンタイトルツーベース・本塁打・ファウル ==========
  { const a = res('iff1', { launch: L.popup, runners: [RN('R1'), RN('R2'), null], outs: 0 }), b = res('iff2', { launch: L.popup, runners: [RN('R1'), RN('R2'), null], outs: 2 }), c = res('iff3', { launch: L.popup, runners: [RN('R1'), null, null], outs: 0 });
    const d = res('iff4', { launch: L.popup, runners: [RN('R1'), RN('R2'), null], outs: 0, fix: { noPerception: true, catchU: [0.99999] } });
    const iffEv = ev(a, 'iff')[0], cEv = ev(a, 'catch')[0];
    T('BP3-IFF', '内野フライ：一・二塁・0アウトの高い内野フライは宣告（宣告は捕球より前）。2アウトや一塁だけでは宣告しない。落としても打者はアウト、走者は進まなくてよい',
      !!(a.flags.iff && iffEv && cEv && iffEv.t < cEv.t && !b.flags.iff && !c.flags.iff && d.flags.iff && d.outs.some(o => o.who === 'B' && o.how === 'iff')), { a: sum(a), twoOut: sum(b), r1only: sum(c), dropped: sum(d) });
    T('BP-104', '内野フライの宣告と実際の捕球は別のできごと（宣告→捕球、落としたときは宣告→落球→打者アウト）', !!(iffEv && cEv && iffEv.type !== cEv.type && ev(d, 'iff').length && ev(d, 'drop').length), { declared: iffEv, caught: cEv, dropEvents: d.events.slice(0, 5) }); }
  { // エンタイトルツーベース：フェンスが低い球場で、地面で跳ねて越える打球
    const g = grid([36, 38, 40, 42, 44], [12, 14, 16, 18], [-35, -20, 0, 20, 35], 1500); let hit = null; const park = parkW(0.8, 'grd');
    for (const Lx of g) { const r = res('grd', { launch: Lx, geo: park, runners: [RN('R1'), null, null] }); if (r.batted && r.batted.end === 'over_bounce' && r.ok && !ev(r, 'catch').length && !ev(r, 'drop').length) { hit = { Lx, r }; break; } } // 空中で捕られなかった打球
    T('BP3-GRD', 'エンタイトルツーベース：跳ねてフェンスを越えた打球は 2B（規則）。打者と走者は2つの塁（一塁走者は三塁へ・得点にしない）。本塁打にしない（BP-058）',
      !!(hit && hit.r.code === '2B' && hit.r.flags.grd && hit.r.bases[1] === 'B' && hit.r.bases[2] === 'R1' && hit.r.runs.length === 0), hit ? Object.assign({ L: hit.Lx }, sum(hit.r)) : '該当の打球がなかった'); }
  { const g = grid([46, 48, 50, 52], [26, 28, 30], [-20, 0, 20], 2400); let hr = null;
    for (const Lx of g) { const r = res('hr', { launch: Lx, runners: [RN('R1'), RN('R2'), RN('R3')] }); if (r.code === 'HR') { hr = r; break; } }
    T('BP3-HR', '本塁打：満塁で4点、全員の打点。塁は空。アウトは増えない', !!(hr && hr.runs.length === 4 && hr.runs.every(x => x.rbi) && hr.bases.every(b => b === null) && hr.outsAdded === 0), hr ? sum(hr) : '本塁打の打球がなかった'); }
  { const g = grid([26, 28, 30, 32, 34], [40, 45, 50, 55], [50, 55, -50, -55], 2000); let fc = null, fd = null;
    for (const Lx of g) { const r = res('foul', { launch: Lx, runners: [RN('R1'), null, null], fix: { noPerception: true, catchU: [0] } }); if (!fc && r.primary && r.primary.mode === 'air' && r.batted.fair === false && r.code === 'FO') fc = { Lx, r };
      const r2 = res('foul', { launch: Lx, runners: [RN('R1'), null, null], fix: { noPerception: true, catchU: [0.99999] } }); if (!fd && r2.code === 'FOUL' && r2.flags.foulDrop) fd = { Lx, r: r2 }; if (fc && fd) break; }
    const fn = res('foul0', { launch: { v: 30, th: 30, ph: 70, back: 2000 } });
    T('BP3-FOUL', 'ファウル：ファウルの飛球を捕ればアウト（FO）、落とせばファウル（アウトなし・走者そのまま）、だれも届かないファウルはファウル', !!(fc && fd && fd.r.outsAdded === 0 && fd.r.bases.every(b => b === null) && fn.code === 'FOUL' && fn.outsAdded === 0), { caught: fc && sum(fc.r), dropped: fd && sum(fd.r), noReach: sum(fn) }); }

  // ========== 65章 守備・送球 ==========
  { const Lf = { v: 40, th: 30, ph: 0, back: 2000 }, T0 = pathOf(Lf), k = BP3.kin({ id: 'CF', ab: {} }, 'CF', false), k2 = Object.assign({}, k, { tReact: k.tReact - 0.15 }), a = BP3.intercept(T0, pol(98, 0), k, 0, {}).air, b = BP3.intercept(T0, pol(98, 0), k2, 0, {}).air;
    const Tg = pathOf(L.ssGB), kS = BP3.kin({ id: 'SS', ab: {} }, 'SS', false), kS2 = Object.assign({}, kS, { tReact: kS.tReact - 0.15 }), ga = BP3.intercept(Tg, pol(46, -14), kS, 0, {}).gnd, gb = BP3.intercept(Tg, pol(46, -14), kS2, 0, {}).gnd;
    T('BP-065', '同じ打球で反応時間だけを 0.15秒短くすると、飛球では捕れる所の余裕が 0.15秒大きくなり、ゴロでは捕れる時刻が遅くならない', !!(a && b && Math.abs((b.margin - a.margin) - 0.15) < 0.02 && ga && gb && gb.t <= ga.t), { react: +k.tReact.toFixed(3), flyMarginA: a && +a.margin.toFixed(3), flyMarginB: b && +b.margin.toFixed(3), gndTA: ga && +ga.t.toFixed(3), gndTB: gb && +gb.t.toFixed(3) }); }
  { const ctx = { P: id => ({ a: { id: 'a', spd: 70, arm: 50 }, b: { id: 'b', spd: 60, arm: 80 }, c: { id: 'c', spd: 50, arm: 60 } }[id] || { id }) };
    const F = { pit: 'p1', lineup: ['x1', 'x2', 'x3', 'dh', 'a', 'b', 'c', 'x8', 'x9'], T: { pos: { x1: '2B', x2: 'SS', x3: '3B', dh: 'DH', a: 'OF', b: 'OF', c: 'OF', x8: '1B', x9: 'C', p1: 'P' } } };
    const A = X.fielders(ctx, F), ids = Object.values(A);
    T('BP-067', '指名打者を守備（担当・カバー・中継）に入れない：守備の割り当ては投手＋8人で、指名打者がいない', !ids.includes('dh') && ids.length === 9 && A.P === 'p1' && A.CF === 'a' && A.RF === 'b', A);
    const F2 = JSON.parse(J(F)); F2.lineup[4] = 'z'; F2.T.pos.z = 'OF'; const A2 = X.fielders({ P: id => id === 'z' ? { id: 'z', spd: 99, arm: 10 } : ctx.P(id) }, F2);
    T('BP-068', '守備交代：打順の選手が入れかわると、新しい選手の ID を使い、前の選手の ID を使わない（試合の状態からの読み取り）', !Object.values(A2).includes('a') && Object.values(A2).includes('z'), A2); }
  { const base = inp('b69', { launch: L.ssGB, runners: [RN('R1'), null, null] }), rev = Object.assign({}, base, { fielders: {} }); for (const p of BP3.POS.slice().reverse()) rev.fielders[p] = base.fielders[p];
    const a = BP3.resolve(base), b = BP3.resolve(rev);
    T('BP-069', '野手の並びの順を入れかえても、同じ担当・同じ結果（同点は位置の優先の規則で決める）', J(a) === J(b), { a: sum(a), b: sum(b) }); }
  T('BP-070', '主担当が変わったあと前の担当が瞬間移動しない', '対象外（P3-1）', 'P3-1 は野手の動きを時刻の式で計算するだけで、画面の動き（野手の位置の連続な表示）はない。表示は P7');
  { let okA = 0, okG = 0, n = 0, bad = [];
    for (const Lx of grid([25, 32, 39, 46], [-8, 5, 15, 30, 50], [-35, -10, 10, 35], 1500)) { const r = res('b71', { launch: Lx }); if (!r.ok || !r.primary || r.code === 'FOUL' || r.code === 'HR') continue; n++;
      const fl = r.batted.firstLand && r.batted.firstLand.t; const tms = Math.round(r.primary.t * 1000), flm = fl != null ? Math.round(fl * 1000) : null;
      // P6（r94）：ミリ秒に丸めてから比べていたので、落ちる 0.2 ミリ秒前の捕球（t 3.9600・落ちる 3.9602）を「同時」として誤って数えた。丸めずに比べる（表示はミリ秒のまま）
      if (r.primary.mode === 'air') { if (fl == null || r.primary.t < fl) okA++; else bad.push({ Lx, m: 'air', tms, flm }); } else { if (fl == null || r.primary.t >= fl) okG++; else bad.push({ Lx, m: 'gnd', tms, flm }); } }
    T('BP-071', '捕った時刻と最初に地面に落ちた時刻で、飛球（落ちる前）とワンバウンド（落ちたあと）を区別する（格子の打球すべて）', bad.length === 0 && n > 20, { n, air: okA, ground: okG, bad: bad.slice(0, 5) }); }
  { const k = BP3.kin({ id: 'SS', ab: {} }, 'SS', false), KIN = {}; for (const p of BP3.POS) KIN[p] = BP3.kin({ id: p, ab: {} }, p, false); const pos0 = BP3.align({ side: 'R' });
    const s0 = { p: 'SS', x: -10, y: 38, t: 1.5, dive: false }, s1 = Object.assign({}, s0, { dive: true });
    const a = X.throwTo(KIN, pos0, s0, 1, k, null, false), b = X.throwTo(KIN, pos0, s1, 1, k, null, false);
    T('BP-074', '飛びこんで捕ったあとは起き上がる時間（0.35秒）だけ送球が遅れる', Math.abs((b.tRel - a.tRel) - BP3.K.trDive) < 1e-9, { tRelNormal: a.tRel, tRelDive: b.tRel });
    const kw = BP3.kin({ id: 'SS', ab: { arm: 30 } }, 'SS', false), ks = BP3.kin({ id: 'SS', ab: { arm: 90 } }, 'SS', false), aw = X.throwTo(KIN, pos0, s0, 1, kw, null, false), as = X.throwTo(KIN, pos0, s0, 1, ks, null, false);
    T('BP-075', '肩力だけを上げると送球の飛ぶ時間が短くなる（同じ所・同じ塁）', (as.tArr - as.tRel) < (aw.tArr - aw.tRel), { arm30: +(aw.tArr - aw.tRel).toFixed(3), arm90: +(as.tArr - as.tRel).toFixed(3) });
    // 中継：外野の深い所から本塁
    const kLF = BP3.kin({ id: 'LF', ab: {} }, 'LF', false), sL = { p: 'LF', x: -70, y: 75, t: 4.0 }, rl = X.throwTo(KIN, pos0, sL, 4, kLF, null, true), sN = { p: 'LF', x: -30, y: 50, t: 3.0 }, rn = X.throwTo(KIN, pos0, sN, 4, kLF, null, true);
    const segOk = rl.relay ? Math.abs(rl.tArr - (rl.tRel + X.flight(kLF, rl.relay.d1) + BP3.K.relayTr + X.flight(KIN[rl.relay.pos], rl.relay.d2))) < 1e-9 : false, directT = rl.tRel + X.flight(kLF, rl.dist);
    T('BP-078', '中継の送球：一つめの区間＋中継の持ちかえ＋二つめの区間＝全体の時間（一致）。中継は直接より早いときだけ（深い所 103m は中継、近い所 58m は直接）', !!(rl.relay && segOk && rl.tArr < directT && !rn.relay), { deep: { relay: rl.relay, tRel: rl.tRel, tArr: rl.tArr, directWouldBe: directT }, near: { dist: rn.dist, relay: rn.relay } }); }
  { // 受け手：アウトのできごとの前に、その塁で受けるできごとがある（格子の打球すべて）
    let n = 0, bad = [], aBad = [];
    for (const Lx of grid([20, 28, 36, 44], [-8, -3, 4, 12, 30], [-30, -12, 0, 12, 30], 600)) for (const rs of [[null, null, null], [RN('R1'), null, null], [RN('R1'), RN('R2'), RN('R3')]]) for (const outs of [0, 2]) {
      const r = res('b76', { launch: Lx, runners: rs, outs, fix: {} }); if (!r.ok) { bad.push({ Lx, err: r.err }); continue; } n++;
      for (const o of ev(r, 'out', e => e.how === 'force' || e.how === 'tag')) { const rc = ev(r, 'receive', e => e.base === o.base && e.t <= o.t && !/悪送球/.test(e.cause)); const self = r.primary && o.by === r.primary.pos; if (!rc.length && !self) bad.push({ Lx, outs, o }); }
      const thr = ev(r, 'throw').length; if (!thr && r.credits.A.length) aBad.push({ Lx, A: r.credits.A }); }
    T('BP-076', '受け手のいない塁への送球でアウトにしない：送球でのアウトはいつも、その塁で受けた（悪送球でない）あと（自分でベースを踏んだときをのぞく）', bad.length === 0 && n > 100, { n, bad: bad.slice(0, 5) });
    T('BP-080', '投げなかったプレーに補殺を記録しない', aBad.length === 0, { n, bad: aBad.slice(0, 5) }); }
  { const base = { launch: L.ssGB, runners: [null, null, null] }, a = res('b77', Object.assign({ fix: { noPerception: true, throwOff: [0.5], catchU: [0] } }, base)), b = res('b77', Object.assign({ fix: { noPerception: true, throwOff: [1.6], catchU: [0] } }, base)), c = res('b77', Object.assign({ fix: { noPerception: true, throwOff: [3.0], catchU: [0] } }, base));
    const rv = r => ev(r, 'receive')[0] || {};
    T('BP-077', '送球のずれ：小さい（0.5m）は普通に受ける、中くらい（1.6m）は受け手が補って受ける時刻が遅れる、大きい（3.0m）は悪送球（失策・アウトなし）。補うのと悪送球を区別', rv(b).t > rv(a).t && /それた/.test(rv(b).cause) && /悪送球/.test(rv(c).cause) && c.credits.E.length === 1 && !c.outs.some(o => o.who === 'B'), { small: rv(a), mid: rv(b), wild: rv(c), wildRes: sum(c) });
    const d = res('b79', Object.assign({ fix: { noPerception: true, throwOff: [0], catchU: [0.99999, 0] } }, base));
    const causes = [ev(a, 'secure')[0].cause, (ev(d, 'drop')[0] || {}).cause, rv(c).cause];
    T('BP-079', '捕球の成功・はじいた（取りなおし）・送球を受けられない（悪送球）を別の理由で書く', new Set(causes).size === 3 && causes.every(Boolean), { causes, note: '持ちかえの失敗は別の事象としては作っていない（はじいたと同じ扱い）' }); }

  // ========== 66章 走塁・裁定 ==========
  { const rk = BP3.runKin(RN('R1'), false, 'R'), a = BP3.arrive({ rk, u0: D + 3.6, t0: 0.2 }, 2), b = BP3.arrive({ rk, u0: D + 1.0, t0: 0.2 }, 2);
    T('BP-082', 'リードの差（3.6m と 1.0m）が同じ塁間の所要時間に出る（リードが大きいほど早く着く）', a < b, { lead36: +a.toFixed(3), lead10: +b.toFixed(3) }); }
  { let bad = [], n = 0;
    for (const t0 of [0, 0.2, 1.5, 3.0]) for (const spd of [10, 50, 99]) for (const b of [1, 2, 3, 4]) { const R0 = { rk: BP3.runKin(RN('x', { spd }), false, 'R'), u0: 0, t0 }; const t = BP3.arrive(R0, b); n++; if (!(t > t0)) bad.push({ t0, spd, b, t }); }
    T('BP-083', '走者は反応の時刻より前に走らない（着く時刻はいつも走り出す時刻より後）', bad.length === 0, { n, bad }); }
  { let n = 0, bad = [];
    for (const Lx of grid([24, 30, 36, 42, 48], [-6, 2, 10, 18, 26], [-35, -18, 0, 18, 35], 1200)) for (const rs of [[RN('R1'), null, null], [RN('R1'), RN('R2'), null], [RN('R1'), RN('R2'), RN('R3')], [null, RN('R2'), RN('R3')]]) for (const outs of [0, 1, 2]) {
      const r = res('b84', { launch: Lx, runners: rs, outs, fix: {} }); n++;
      if (!r.ok) { bad.push({ Lx, outs, err: r.err }); continue; }
      const occ = r.bases.filter(Boolean); if (new Set(occ).size !== occ.length) bad.push({ Lx, outs, dup: r.bases });
      // 打者・走者の順：前の走者より先の塁にいない
      const order = ['R3', 'R2', 'R1', 'B'], at = {}; r.bases.forEach((id, i) => { if (id) at[id] = i + 1; }); r.runs.forEach(x => { at[x.who] = 4; });
      for (let i = 0; i < order.length - 1; i++) { const lead = order[i], tr = order[i + 1]; if (at[lead] != null && at[tr] != null && at[tr] >= at[lead] && at[lead] !== 4) bad.push({ Lx, outs, pass: [lead, tr], bases: r.bases }); }
      if (r.outsAdded + outs > 3) bad.push({ Lx, outs, tooMany: r.outsAdded }); }
    T('BP-084', '後ろの走者が前の走者を追いこさない・同じ塁に2人いない・アウトは3つまで（格子の打球125×走者4×アウト3＝1500件）', bad.length === 0 && n === 1500, { n, bad: bad.slice(0, 5) }); }
  { let n = 0, bad = [];
    for (const Lx of grid([20, 26, 32, 38, 44], [-9, -5, -2], [-30, -15, 0, 15, 30], -500)) for (const rs of [[RN('R1'), null, null], [RN('R1'), RN('R2'), null], [RN('R1'), RN('R2'), RN('R3')]]) for (const outs of [0, 1]) {
      const r = res('b85', { launch: Lx, runners: rs, outs, fix: {} }); if (!r.ok) continue; n++;
      const bOut = r.outs.find(o => o.who === 'B'); for (const o of r.outs) if (o.how === 'force' && o.who !== 'B' && bOut && bOut.t < o.t) bad.push({ Lx, outs, o, bOut }); }
    T('BP-085', 'フォースがなくなったあと（打者が先にアウト）に、塁を踏むだけで走者をアウトにしない', bad.length === 0 && n > 50, { n, bad: bad.slice(0, 5) }); }
  T('BP-086', '一塁の駆けぬけ', '対象外（P3-1：簡略）', '打者は一塁に着いた時点で一塁にとどまる（駆けぬけてからの戻り・アウトは扱わない）。COVERAGE に書く');
  { const g = grid([34, 36, 38, 40], [28, 32], [-10, 0, 10], 2000); let f = null;
    for (const Lx of g) { const r = res('b87', { launch: Lx, runners: [RN('R1'), RN('R2'), null], outs: 0, fix: { noPerception: true, catchU: [0] } }); if (r.code === 'FO') { f = r; break; } }
    T('BP-087', '捕球のとき：タッチアップしない走者は元の塁に戻る（帰塁）。タッチアップは別に判定する', !!(f && f.bases[0] === 'R1'), f ? Object.assign(sum(f), { note: 'ライナーで飛び出した走者の併殺は未対応（COVERAGE doubleoff）' }) : '飛球がない'); }
  T('BP-089', '落球のあとの走者が使った帰塁の時間を保つ', '一部', '飛球のとき、一・二塁走者はハーフウェイ（深い飛球）で待ち、落ちるのが分かった時刻から走り出す（12章）。落球のあとの「戻る途中」の時間の持ちこしは作っていない');
  T('BP-093', 'サヨナラ本塁打とサヨナラ安打の記録の区別', '対象外（P3-1）', '試合の終わりと記録は P3-2（コミット）・P4');

  // ========== 67章 記録 ==========
  { const r = res('b107', { launch: L.weak, runners: [RN('R1'), null, null], outs: 0, fix: { noPerception: true, throwOff: [0, 0], catchU: [0] } });
    T('BP-107', '野手選択（二塁でフォースアウト・打者は一塁に生きる）を安打にしない：FC・安打の塁0', r.code === 'FC' && r.hitBases === 0 && r.bases[0] === 'B', sum(r)); }
  { const g = grid([28, 30, 32, 34, 36, 38, 40, 42, 44], [6, 9, 12, 15, 18], [-40, -30, -20, -10, 0, 10, 20, 30, 40], 800); let hit = null;
    for (const arm of [50, 35]) { for (const Lx of g) { const r = res('b106', { launch: Lx, runners: [null, RN('R2'), null], fielders: fld({ LF: { ab: { arm } }, CF: { ab: { arm } }, RF: { ab: { arm } } }), fix: { noPerception: true, throwOff: [5] } }); if (r.code === '1B' && r.flags.wild) { hit = r; break; } } if (hit) break; }
    T('BP-106', '安打のあとの悪送球の進塁は安打の種類と別：打者は悪送球で二塁へ進んでも、記録は単打（1B）・失策が1つ', !!(hit && hit.code === '1B' && hit.hitBases === 1 && hit.credits.E.length === 1 && hit.bases[1] === 'B'), hit ? sum(hit) : '該当の打球がなかった'); }
  { let n = 0, bad = [];
    for (const Lx of grid([20, 28, 36, 44], [-8, -3, 4, 12, 30], [-30, -12, 0, 12, 30], 600)) for (const rs of [[null, null, null], [RN('R1'), null, null], [RN('R1'), RN('R2'), RN('R3')]]) {
      const r = res('b110', { launch: Lx, runners: rs, fix: {} }); if (!r.ok || r.code === 'FOUL') continue; n++;
      if (r.credits.PO.length !== r.outsAdded) bad.push({ Lx, PO: r.credits.PO, outs: r.outs }); }
    T('BP-110', '刺殺の数とアウトのできごとの数が同じ（格子の打球すべて）', bad.length === 0 && n > 100, { n, bad: bad.slice(0, 5) }); }
  T('BP-108', '走者の責任投手の ID', '対象外（P3-1）', '責任投手は試合の状態の側。P3-2 のコミットで既存の経路のまま使う');
  T('BP-109', '得点した走者の数・チームの得点・投手の失点の照合', '対象外（P3-1）', 'P3-2（コミット）で試す');

  // ========== 68章 品質 ==========
  { const g = [L.hole, L.weak, L.ssGB, L.popup, { v: 44, th: 25, ph: 10, back: 2000 }, { v: 0.5, th: 30, ph: 0, back: 0 }, { v: 70, th: 20, ph: 0, back: 3000 }, { v: 35, th: 89, ph: 0, back: 0 }, { v: 35, th: -60, ph: 0, back: 0 }];
    const abs = [{}, { spd: 150, arm: 150, fld: 150, jmp: 150, thr: 150 }, { spd: -50, arm: -50, fld: -50, jmp: -50 }, { spd: NaN, arm: 'x', fld: null }];
    let n = 0, bad = [];
    for (const Lx of g) for (const ab of abs) for (const apt of [1, 0.2, NaN]) { const f = fld(); for (const p of BP3.POS) { f[p].ab = ab; f[p].apt = apt; }
      const r = res('b114', { launch: Lx, fielders: f, batter: RN('B', ab), runners: [RN('R1', ab), RN('R2', ab), null], fix: {} }); n++;
      const finite = r.events.every(e => Number.isFinite(e.t)) && (r.ok || r.err); if (!finite) bad.push({ Lx, ab, apt, err: r.err }); if (r.ok && !r.eventsMonotonic) bad.push({ Lx, ab, mono: false }); }
    T('BP-114', '99を超える能力・負の能力・欠けた能力・NaN・極端な打球（0.5m/s・70m/s・真上・真下）でも有限の時刻を返し、例外を出さない（108件）', bad.length === 0 && n === 108, { n, bad: bad.slice(0, 5) }); }
  { // 同じ入力を2回 → 同じ結果。入力を書きかえない（深く凍らせた入力でも動く）
    const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); } return o; };
    let same = true, mut = false, frozenOk = true, n = 0;
    for (const Lx of [L.hole, L.ssGB, L.weak, L.popup, { v: 40, th: 30, ph: 25, back: 2000 }, { v: 36, th: 10, ph: -15, back: 800 }]) for (const rs of [[null, null, null], [RN('R1'), RN('R2'), RN('R3')]]) {
      const I = inp('det', { launch: Lx, runners: rs, fix: {} }), before = J(I), a = BP3.resolve(I), b = BP3.resolve(I); n++;
      if (J(a) !== J(b)) same = false; if (J(I) !== before) mut = true;
      try { const c = BP3.resolve(deepFreeze(JSON.parse(before))); if (J(c) !== J(a)) frozenOk = false; } catch (e) { frozenOk = false; } }
    T('BP3-DET', '決定的：同じ入力（同じ乱数の材料）を2回解決すると、結果の JSON がまったく同じ', same, { n });
    T('BP3-NOMUT', '入力を書きかえない：解決の前後で入力の JSON が同じ。深く凍らせた入力でも同じ結果（書きこもうとしない）', !mut && frozenOk, { mutated: mut, frozenOk });
    const a = res('k1', { launch: L.ssGB, runners: [RN('R1'), null, null], fix: {} }), b = res('k2', { launch: L.ssGB, runners: [RN('R1'), null, null], fix: {} });
    T('BP3-KEY', '乱数の材料（key）がちがえば、物理専用の乱数の値もちがう（同じ材料なら同じ）', J(a.log) !== J(b.log) || J(a.events) !== J(b.events), { a: a.log.pCatch, b: b.log.pCatch }); }
  { // 試合の乱数を使わない：500回解決しても試合の乱数の状態が同じ。Math.random を呼ばない
    const rA = H._rngState(); let called = 0; const Ms = [Math]; try { if (H.w && H.w.Math && H.w.Math !== Math) Ms.push(H.w.Math); } catch (e) { } const saves = Ms.map(M => M.random); Ms.forEach((M, i) => { M.random = function () { called++; return saves[i].call(M); }; });
    let n = 0; try { for (const Lx of grid([20, 30, 40, 50], [-8, 4, 16, 30, 55], [-40, -15, 0, 15, 40], 1200)) for (const rs of [[null, null, null], [RN('R1'), RN('R2'), RN('R3')]]) for (const outs of [0, 1, 2]) { BP3.resolve(inp('rng', { launch: Lx, runners: rs, outs, fix: {} })); n++; } } finally { Ms.forEach((M, i) => { M.random = saves[i]; }); }
    const rB = H._rngState();
    T('BP3-NORNG', `試合の乱数を使わない：${n}回解決しても試合の乱数の状態が同じ・Math.random を呼ばない`, rA === rB && called === 0 && n === 600, { n, sameRng: rA === rB, mathRandomCalls: called }); }
  { let n = 0, bad = [], codes = {};
    for (const Lx of grid([15, 22, 29, 36, 43, 50], [-10, -4, 3, 10, 18, 26, 34, 45, 60], [-44, -30, -15, 0, 15, 30, 44], 1500)) for (const rs of [[null, null, null], [RN('R1'), null, null], [null, RN('R2'), null], [RN('R1'), RN('R2'), RN('R3')]]) for (const outs of [0, 2]) {
      const r = res('sweep', { launch: Lx, runners: rs, outs, fix: {} }); n++; codes[BP3.physCode(r)] = (codes[BP3.physCode(r)] || 0) + 1;
      if (!r.ok) { bad.push({ Lx, rs: rs.map(x => x ? 1 : 0).join(''), outs, err: r.err }); continue; }
      if (!r.eventsMonotonic || !r.finite) bad.push({ Lx, mono: r.eventsMonotonic, fin: r.finite });
      const nIn = rs.filter(Boolean).length + 1, nOut = r.outsAdded + r.runs.length + r.bases.filter(Boolean).length;
      if (r.code !== 'FOUL' && !r.inningOver && nOut !== nIn) bad.push({ Lx, outs, rs: rs.map(x => x ? 1 : 0).join(''), conserv: { nIn, outs: r.outsAdded, runs: r.runs.length, bases: r.bases }, code: r.code });
      if (r.code === 'FOUL' && (r.outsAdded || r.runs.length)) bad.push({ Lx, foul: sum(r) });
      const ids = r.events.filter(e => e.type === 'contact'); if (ids.length !== 1 || r.events[0].type !== 'contact') bad.push({ Lx, contact: ids.length }); }
    T('BP3-SWEEP', `格子の打球 ${n} 件（速さ6×角度9×方向7×走者4×アウト2）：例外・エラー・時刻の逆転・数でない時刻がない。人数の保存（打者＋走者＝アウト＋生還＋塁、回が終わらないとき）。ファウルでアウト・得点なし。最初のできごとは打球（1つ）`, bad.length === 0, { n, codes, bad: bad.slice(0, 8) }); }
  { // BP-118：P1 の bpFly に足した trace（時刻と位置の記録）は結果を変えない
    let same = true, n = 0;
    for (const Lx of grid([20, 35, 50], [-5, 15, 30, 60], [-30, 0, 30], 1500)) { const st = BP.launch(Lx.v, BP.U.deg2rad(Lx.th), BP.U.deg2rad(Lx.ph), { back: Lx.back, side: 0 }); const a = BP.fly(st, STD), tr = [], b = BP.fly(st, STD, { trace: tr }); n++; if (J(a) !== J(b) || tr.length < 8) same = false; }
    T('BP-118', '詳しい記録の ON/OFF で結果が同じ：bpFly に trace（刻みごとの時刻・位置）を渡しても渡さなくても、返す結果の JSON が同じ（36の打球）', same, { n }); }
  T('BP-113', '能力を一つだけ変えた固定入力の比較', 'PASS（上の試験に含む）', '62章 2（打者の走力）・5（外野手の肩）・BP-075（肩）・BP-081（走力）・BP-065（反応）で、一つだけ変えて差を確かめた');
  if (T && R.find(x => x.id === 'BP-113')) R.find(x => x.id === 'BP-113').st = R.filter(x => ['BP-C62-02', 'BP-C62-05', 'BP-075', 'BP-081', 'BP-065'].includes(x.id)).every(x => x.st === 'PASS') ? 'PASS' : 'FAIL';
  T('BP-125', '知らないモデルの版で明示のエラー', '対象外（P3-1）', '版を読む側（コミット・ログの読み取り）は P3-2。P3-1 の結果には ver（bp-1.0-p3a）を入れている');
  // 62章 EXT
  T('BP-C62-EXT1', '62章 EXT スクイズ', '対象外（EXT・P5）', 'バント・スクイズは作っていない（COVERAGE bunt）');
  T('BP-C62-EXT2', '62章 EXT リクエスト', '対象外（EXT）', 'リクエストは作っていない（COVERAGE review）');
  // 試合の乱数（全体）
  T('BP3-RNG-ALL', 'この試験のあいだ、試合の乱数の状態が変わらない', H._rngState() === rng0, null);
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length, other = R.length - pass - fail;
  console.log(`\nSUMMARY pass=${pass} fail=${fail} other=${other} total=${R.length}${SRC ? ' (SRC MODE)' : ''}`);
  if (outF) fs.writeFileSync(outF, JSON.stringify({ when: 'bp3_unit', src: SRC || null, ver: BP3.VER, pass, fail, other, results: R }, null, 1));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERROR', e && e.stack || e); process.exit(2); });
