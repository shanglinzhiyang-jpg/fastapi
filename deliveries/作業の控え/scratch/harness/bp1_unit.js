// BASEBALL PHYSICS 1.0 — P1 の単体試験（純粋な計算だけ。試合にはつながっていないことも確かめる）
// node bp1_unit.js <headlessDir> <out.json>
// 仕様書の BP-001〜008・049〜064 のうち P1 の範囲のもの。P1 で作っていないもの（打球の生成・守備など）は「対象外」と書き、合格にしない
const path = require('path'), fs = require('fs');
const [hdir, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const R = [];
const T = (id, d, st, v) => { const s = st === true ? 'PASS' : st === false ? 'FAIL' : st; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 500)}`); };
const near = (a, b, e) => Math.abs(a - b) <= e;
(async () => {
  const H = new DotHeadless({ seed: 11, quiet: true });
  await H.run({ command: 'newSeason', args: { team: 'G' } });
  const BP = H.ev('BP'); if (!BP) { T('BP-LOAD', 'エンジンの中に BP がある', false); throw new Error('no BP'); }
  const D = BP.U.deg2rad, C0 = BP.CFG0, V0 = C0.values;
  const cfgOf = o => ({ hash: 'test', values: Object.assign({}, V0, o) }); // 試験用（検査を通さずに作る：抵抗なし など範囲外の値も使う）
  const noAir = cfgOf({ cd: 0, clMax: 0 });
  const STD = BP.PARK_STD;
  const rng0 = H._rngState();
  // ---- BP-001 座標 ----
  { const B = BP.BASE, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); const s = [d(B.H, B.B1), d(B.B1, B.B2), d(B.B2, B.B3), d(B.B3, B.H)];
    T('BP-001', '座標：4つの塁間が同じ長さ（27.432m）。二塁は本塁から d√2', s.every(x => near(x, 27.432, 1e-9)) && near(d(B.H, B.B2), 27.432 * Math.SQRT2, 1e-9) && B.B1[0] > 0 && B.B3[0] < 0, { s, h2: d(B.H, B.B2) }); }
  // ---- BP-002・BP-051 単位 ----
  { const U = BP.U; let mx = 0; for (const v of [0, 1, 36, 100, 155.5, 180, -12.3, 1e-6]) { mx = Math.max(mx, Math.abs(U.ms2kmh(U.kmh2ms(v)) - v), Math.abs(U.rad2deg(U.deg2rad(v)) - v)); }
    T('BP-002', '単位：km/h⇔m/s・度⇔ラジアンを行って戻ると同じ（誤差 1e-12 以下）。36km/h＝10m/s、180度＝π', mx < 1e-12 && near(U.kmh2ms(36), 10, 1e-12) && near(U.deg2rad(180), Math.PI, 1e-15), { mx });
    let m2 = 0; for (const r of [0, 1, 1500, 2400, 3000, -800]) m2 = Math.max(m2, Math.abs(U.rads2rpm(U.rpm2rads(r)) - r));
    T('BP-051', '単位：回転数 rpm⇔rad/s を行って戻ると同じ。60rpm＝2π rad/s', m2 < 1e-9 && near(U.rpm2rads(60), 2 * Math.PI, 1e-12), { m2 }); }
  // ---- BP-003 解析解 ----
  { const cases = [[30, 45], [20, 30], [40, 15], [35, 60]], g = V0.gravity, out = [];
    for (const [v, th] of cases) { const r = BP.fly(BP.launch(v, D(th), 0, null, 0), STD, { cfg: noAir, noWall: true }); const R0 = v * v * Math.sin(2 * D(th)) / g, T0 = 2 * v * Math.sin(D(th)) / g; out.push({ v, th, carry: r.summary.carry, R0: +R0.toFixed(3), t: r.summary.firstLand.t, T0: +T0.toFixed(4) }); }
    T('BP-003', '空気抵抗・回転・風なし、高さ0から：飛んだ距離が v²sin2θ/g、滞空が 2v sinθ/g と同じ（差 0.02m・0.002秒以内）。30m/s・45°は約91.8m・約4.33秒', out.every(o => near(o.carry, o.R0, 0.02) && near(o.t, o.T0, 0.002)), out); }
  // ---- BP-004 刻み幅 ----
  { const st = BP.launch(44, D(27), D(-8), { back: 2200, side: 300 }); const res = [0.02, 0.01, 0.005].map(dt => BP.fly(st, STD, { dtAir: dt, noWall: true }).summary); const a = res.map(s => s.carry), t = res.map(s => s.firstLand.t);
    T('BP-004', '空気抵抗と回転あり：時間刻み 0.02→0.01→0.005秒で、飛んだ距離の差が 0.05m 以内・滞空の差が 0.005秒以内（収束）', near(a[0], a[2], 0.05) && near(a[1], a[2], 0.05) && near(t[0], t[2], 0.005), { carry: a, t }); }
  // ---- BP-005 風 ----
  { const mk = w => BP.parkFrom({ lf: 100, lc: 113, cf: 122, rc: 113, rf: 100, fh: 3.5, roof: 'open', turf: 'art', foul: 'std' }, { id: 'wind', wind: w });
    const st = BP.launch(42, D(28), 0, { back: 2000 }); const c = w => BP.fly(st, mk(w), { noWall: true }).summary.carry; const n = c([0, 0, 0]), tail = c([0, 5, 0]), head = c([0, -5, 0]);
    T('BP-005', '風：センター方向への追い風5m/sで遠く、向かい風5m/sで近くなる', tail > n && n > head, { tail, none: n, head }); }
  // ---- BP-006 地面とバウンド ----
  { const cases = [[25, 8, 5], [35, 2, -15], [15, 35, 30], [45, -3, 0]], out = []; let ok = true;
    for (const [v, th, ph] of cases) { const r = BP.fly(BP.launch(v, D(th), D(ph), { back: 1200 }), STD); const ts = r.events.map(e => e.t); const mono = ts.every((x, i) => i === 0 || x >= ts[i - 1]);
      const iStop = r.events.findIndex(e => e.k === 'stop'), afterStop = iStop >= 0 ? r.events.slice(iStop + 1).filter(e => e.sp > 0).length : 0;
      const g = r.events.find(e => e.k === 'ground'); const fin = ['stop', 'foul', 'over', 'over_bounce', 'dead'].includes(r.summary.end);
      ok = ok && mono && afterStop === 0 && fin && r.summary.bounces <= V0.maxBounce && (!g || Math.abs(g.z) < 1e-9);
      out.push({ v, th, ph, end: r.summary.end, bounces: r.summary.bounces, mono, afterStop, gz: g && g.z }); }
    T('BP-006', '地面：落ちた所は高さ0（補間）、バウンドは上限以下の有限回、時刻はいつも増える、止まったあとに速くならない', ok, out); }
  // ---- BP-007 フェンスの直上・直下・はね返り ----
  { const st = BP.launch(40, D(24), 0, { back: 1800 }); const base = { lf: 85, lc: 88, cf: 90, rc: 88, rf: 85, roof: 'open', turf: 'art', foul: 'std' }; // 空中でフェンスを横切る距離にする
    const probe = BP.fly(st, BP.parkFrom(Object.assign({}, base, { fh: 0 }), { id: 'p' })).summary.over; const z = probe ? probe.z : null;
    const hi = z != null ? BP.fly(st, BP.parkFrom(Object.assign({}, base, { fh: Math.max(0, z - 0.05) }), { id: 'a' })) : null;
    const lo = z != null ? BP.fly(st, BP.parkFrom(Object.assign({}, base, { fh: z + 0.05 }), { id: 'b' })) : null;
    const wEv = lo && lo.events.find(e => e.k === 'wall'), after = lo ? lo.events.filter(e => wEv && e.t > wEv.t && ['ground', 'bounce', 'stop'].includes(e.k)) : [];
    const back = after.length > 0 && after.every(e => Math.hypot(e.x, e.y) < 90);
    T('BP-007', 'フェンス：越える所の高さより 5cm 低いフェンスは越える（over）、5cm 高いフェンスには当たってはね返り、そのあとは場内（フェンスより手前）に落ちる', !!(hi && lo && hi.summary.end === 'over' && wEv && back), { z, hiEnd: hi && hi.summary.end, loEnd: lo && lo.summary.end, wall: wEv, after: after.slice(0, 3) }); }
  // ---- BP-008 フェア／ファウル ----
  { const f = (v, th, ph) => { const r = BP.fly(BP.launch(v, D(th), D(ph), { back: 1000 }), STD); return { end: r.summary.end, fair: r.summary.fair, land: r.summary.firstLand }; };
    const a = f(30, 25, 44.5), b = f(30, 25, 45.5), c = f(30, 25, -44.5), d = f(30, 25, -45.5), e = f(9, -2, 46), g = f(9, -2, 43.5), h = f(48, 28, 20);
    T('BP-008', 'フェア／ファウル：塁より先に落ちた打球は落ちた所で決まる（44.5°フェア・45.5°ファウル、左右とも）。塁の手前で止まったゴロは止まった所で決まる。フェンスを越えた打球はフェア', a.fair === true && b.fair === false && c.fair === true && d.fair === false && e.fair === false && g.fair === true && h.fair === true && h.end === 'over', { a, b, c, d, slowFoul: e, slowFair: g, over: h }); }
  T('BP-009', '左右の打者で方向の傾向が反対になる', '対象外（P1）', '打球の生成（打者の左右・引っぱり）は P3 で作る。P1 では作っていない');
  // ---- BP-049 極端な速さ ----
  { const out = []; let ok = true; for (const v of [0, 0.3, 3, 80, 200]) { let r = null, err = null; try { r = BP.fly(BP.launch(v, D(30), D(10), { back: 2500 }), STD); } catch (e) { err = String(e.message || e); }
      const fin = r && r.events.every(e => [e.t, e.x, e.y, e.z, e.sp].every(Number.isFinite)); ok = ok && !err && fin && r.summary.end !== 'cap'; out.push({ v, end: r && r.summary.end, n: r && r.events.length, err }); }
    let neg = null; try { BP.launch(-1, 0, 0); } catch (e) { neg = String(e.message || e).slice(0, 40); }
    T('BP-049', '初速 0・0.3・3・80・200m/s でも有限の値で最後まで進む（異常の打ち切りなし）。負の初速は受けつけない', ok && !!neg, { out, neg }); }
  // ---- BP-050 左右対称 ----
  { const P = BP.fly(BP.launch(38, D(22), D(20), { back: 0, side: 0 }), STD), M = BP.fly(BP.launch(38, D(22), D(-20), { back: 0, side: 0 }), STD);
    const same = P.events.length === M.events.length && P.events.every((e, i) => { const m = M.events[i]; return e.k === m.k && near(e.t, m.t, 1e-9) && near(e.x, -m.x, 1e-3) && near(e.y, m.y, 1e-3) && near(e.z, m.z, 1e-3); });
    T('BP-050', '左右対称の球場・無風・回転なし：+20°と−20°の打球は、左右を入れかえた同じ軌道になる', same, { p: P.summary.end, m: M.summary.end, n: P.events.length }); }
  // ---- BP-052 回転ゼロで揚力ゼロ ----
  { const v = [3, 35, 12], z = [0, 0, 0], a0 = BP.acc(V0, v, [0, 0, 0], z), aNo = BP.acc(Object.assign({}, V0, { clMax: 0 }), v, [100, -50, 20], z);
    const vl = Math.hypot(...v), ax = [v[0] / vl * 200, v[1] / vl * 200, v[2] / vl * 200], aG = BP.acc(V0, v, ax, z);
    T('BP-052', '回転なしなら揚力なし（揚力を0にしたときと同じ加速）。回転の軸が進む向きと同じ（ジャイロ回転）でも揚力なし', a0.every((x, i) => near(x, aNo[i], 1e-12)) && aG.every((x, i) => near(x, a0[i], 1e-9)), { a0, aNo, aG }); }
  // ---- BP-053・BP-054 空気抵抗 ----
  { let worst = -Infinity, worstRel = -Infinity; const C = Object.assign({}, V0, { clMax: 0, gravity: 0 });
    for (let i = 0; i < 400; i++) { const v = [Math.sin(i * 1.3) * 40, Math.cos(i * 0.7) * 50, Math.sin(i * 2.1) * 30], w = [Math.sin(i) * 8, Math.cos(i * 1.9) * 8, 0];
      const a = BP.acc(C, v, [0, 0, 0], [0, 0, 0]); worst = Math.max(worst, a[0] * v[0] + a[1] * v[1] + a[2] * v[2]);
      const b = BP.acc(C, v, [0, 0, 0], w), u = [v[0] - w[0], v[1] - w[1], v[2] - w[2]]; worstRel = Math.max(worstRel, b[0] * u[0] + b[1] * u[1] + b[2] * u[2]); }
    T('BP-053', '空気抵抗だけ（重力・揚力なし・無風）の加速は、いつも速さを減らす向き（加速と速度の内積が0以下。400通り）', worst <= 1e-12, { worst });
    const C2 = Object.assign({}, V0, { clMax: 0, gravity: 0 }), same = BP.acc(C2, [5, 0, 0], [0, 0, 0], [5, 0, 0]), slow = BP.acc(C2, [2, 0, 0], [0, 0, 0], [6, 0, 0]);
    T('BP-054', '空気抵抗は「球の速度−風」で決まる：風と同じ速さの球には抵抗なし、追い風より遅い球は前へ押される（向きが逆にならない）。400通りで相対速度との内積が0以下', worstRel <= 1e-12 && same.every(x => Math.abs(x) < 1e-15) && slow[0] > 0, { worstRel, same, slow }); }
  // ---- BP-055 屋内 ----
  { const g = BP.parkFrom({ lf: 100, lc: 113, cf: 122, rc: 113, rf: 100, fh: 3.5, roof: 'dome', turf: 'art', foul: 'std' }, { id: 'dome', wind: [5, 5, 0] });
    T('BP-055', '屋内（ドーム）は外の風が0（風を渡しても0にする）。ドームの空調の効果', g.wind.every(x => x === 0) ? '一部' : 'FAIL', { wind: g.wind, note: '屋内の風0は確かめた。空調の効果は P1 では物理に入れていない（いまのゲームの本塁打の倍率のまま）＝未実装。P4 で二重にならないように決める' }); }
  // ---- BP-056 左右非対称 ----
  { const g = BP.parkFrom({ lf: 95, lc: 110, cf: 122, rc: 118, rf: 105, fh: 3.0, roof: 'open', turf: 'art', foul: 'std' }, { id: 'asym' });
    const L = BP.fly(BP.launch(41, D(26), D(-40), { back: 1800 }), g).summary, Rr = BP.fly(BP.launch(41, D(26), D(40), { back: 1800 }), g).summary;
    const dl = (L.over || L.wall || {}).dist, dr = (Rr.over || Rr.wall || {}).dist;
    T('BP-056', '左右非対称のフェンス（左翼95m・右翼105m）：左右に同じ打球を打つと、フェンスを横切る距離と結果が左右でちがう', dl != null && dr != null && dl < dr && (L.end !== Rr.end || !near(dl, dr, 1)), { left: { end: L.end, d: dl, z: (L.over || L.wall || {}).z }, right: { end: Rr.end, d: dr, z: (Rr.over || Rr.wall || {}).z } }); }
  T('BP-057', 'ラッキーゾーンの切りかえで、効くフェンスが1つだけ', '未実装', 'ゲームにあるのはラッキーゾーンの本塁打の倍率（1.32）と表示用の「99m」だけで、形のデータがない。形を作らずに未実装とした');
  // ---- BP-058 越え方のちがい ----
  { const g = BP.parkFrom({ lf: 65, lc: 65, cf: 65, rc: 65, rf: 65, fh: 0.4, roof: 'open', turf: 'art', foul: 'std' }, { id: 'low' }); // 低い・近いフェンス（試験用）
    const fly = BP.fly(BP.launch(42, D(28), 0, { back: 2000 }), g).summary, hop = BP.fly(BP.launch(40, D(9), 0, { back: 800 }), g).summary;
    T('BP-058', 'フェンスの上を直接越えた打球（over）と、地面で跳ねてから越えた打球（over_bounce）を区別する', fly.end === 'over' && hop.end === 'over_bounce' && hop.firstLand && hop.firstLand.dist < 65, { fly: fly.end, hop: hop.end, hopLand: hop.firstLand }); }
  // ---- BP-059 通り抜けない ----
  { const out = []; let ok = true; for (const v of [80, 120, 150]) { const r = BP.fly(BP.launch(v, D(6), D(5), { back: 0 }), STD, { dtAir: 0.05 }); const crossed = r.events.some(e => ['wall', 'over', 'over_bounce'].includes(e.k));
      const beyond = r.events.some(e => !['over', 'over_bounce'].includes(e.k) && Math.hypot(e.x, e.y) > 123); ok = ok && crossed && !beyond; out.push({ v, end: r.summary.end, crossed, beyond }); }
    T('BP-059', 'とても速い低い打球（80〜150m/s）を大きな刻み（0.05秒）で進めても、フェンスを通り抜けない（必ず「当たる」か「越える」）', ok, out); }
  // ---- BP-060 芝と土 ----
  { const nat = BP.parkFrom({ lf: 100, lc: 113, cf: 122, rc: 113, rf: 100, fh: 3.5, roof: 'open', turf: 'nat', foul: 'std' }, { id: 'nat' });
    const s1 = BP.surface(nat, 0, 40, V0).k, s2 = BP.surface(nat, 0, 60, V0).k, s3 = BP.surface(nat, 8, 14, V0).k, s4 = BP.surface(STD, 0, 60, V0).k;
    const r = BP.fly(BP.launch(28, D(-4), D(-12), { back: 0 }), nat); const sw = r.events.filter(e => e.k === 'surface');
    const rA = BP.fly(BP.launch(28, D(-4), D(-12), { back: 0 }), STD);
    T('BP-060', '天然芝の球場：内野の走路は土・外野は芝・塁間の内側は芝。ゴロが土から芝へ入ると材質が変わり（できごと surface）、人工芝の球場とは止まる所がちがう', s1 === 'dirt' && s2 === 'grass' && s3 === 'grass' && s4 === 'art' && sw.length > 0 && rA.summary.stop && r.summary.stop && !near(r.summary.stop.dist, rA.summary.stop.dist, 0.5), { s: [s1, s2, s3, s4], sw: sw.slice(0, 3), natStop: r.summary.stop, artStop: rA.summary.stop }); }
  // ---- BP-061 設定の検査 ----
  { const a = BP.cfgCheck({ eDirt: 1.5 }), b = BP.cfgCheck({ wallE: NaN }), c = BP.cfgCheck({ eGrass: -0.1 }), d = BP.cfgCheck({ cd: 'x' }), e = BP.cfgCheck({ zzz: 1 }); let thrown = false; try { BP.config({ wallE: 2 }); } catch (x) { thrown = true; }
    T('BP-061', '反発の係数が範囲外（1.5・−0.1）・NaN・数でない・知らない名前の設定は受けつけない（直さずに理由を返す。config は例外）', !a.ok && !b.ok && !c.ok && !d.ok && !e.ok && thrown && BP.cfgCheck({ eDirt: 0.5 }).ok, { a: a.errs, b: b.errs, c: c.errs, d: d.errs, e: e.errs }); }
  // ---- BP-062 遅いバウンド ----
  { const out = []; let ok = true; for (const [v, th] of [[3, 60], [1, 80], [6, 70], [0.5, 10]]) { const r = BP.fly(BP.launch(v, D(th), 0, null), STD); ok = ok && r.summary.end === 'stop' && r.summary.steps < 20000 && r.summary.bounces <= V0.maxBounce; out.push({ v, th, end: r.summary.end, steps: r.summary.steps, b: r.summary.bounces }); }
    T('BP-062', '遅いバウンドは有限の回数・有限の刻みで止まる', ok, out); }
  // ---- BP-063 球場の版 ----
  { const gA = BP.parkFrom({ lf: 100, lc: 113, cf: 122, rc: 113, rf: 100, fh: 3.5, roof: 'open', turf: 'art', foul: 'std' }, { id: 'A' }); const st = BP.launch(43, D(27), D(5), { back: 2000 });
    const r1 = BP.fly(st, gA), j1 = JSON.stringify(r1); const gB = BP.parkFrom({ lf: 100, lc: 113, cf: 118, rc: 113, rf: 100, fh: 3.5, roof: 'open', turf: 'art', foul: 'std' }, { id: 'A' }); const r2 = BP.fly(st, gB);
    let frozen = false; try { gA.wall[0].h = 99; } catch (e) { frozen = true; } frozen = frozen || gA.wall[0].h !== 99 ? true : Object.isFrozen(gA);
    T('BP-063', '球場の寸法を変えると版（rev）が変わる。前に計算した結果（とその球場の版）は変わらない。打球の入力も変わらない', gA.rev !== gB.rev && JSON.stringify(r1) === j1 && r1.park.rev === gA.rev && r2.park.rev === gB.rev && st.vel.length === 3, { revA: gA.rev, revB: gB.rev, endA: r1.summary.end, endB: r2.summary.end }); }
  { const ks = r => r.events.map(e => e.k); const all = []; for (let i = 0; i < 60; i++) { const r = BP.fly(BP.launch(20 + i % 30, D(-5 + (i * 7) % 45), D(-50 + (i * 13) % 100), { back: 1500 }), STD); all.push(...ks(r)); }
    T('BP-064', 'まだ扱わない球場のルール（屋根・天井、ポールの太さ、フェンスの上部・はさまり、観客の妨害、ラッキーゾーン、ファウルゾーンの実際の形）は対応表に書き、本塁打とは決めない（P1 の結果は over＝越えた、までで、本塁打の判定はしない）', !all.includes('HR') && Array.isArray(BP.COVERAGE) && BP.COVERAGE.length >= 6 ? '一部' : 'FAIL', { coverage: BP.COVERAGE, kinds: [...new Set(all)] }); }
  // ---- 乱数・設定・つながっていないこと ----
  { const a = BP.rng([123, 4, 5], 'contact'), b = BP.rng([123, 4, 5], 'contact'), c = BP.rng([123, 4, 5], 'catch'); const sa = [a(), a(), a()], sb = [b(), b(), b()], sc = [c(), c(), c()]; let bad = false; try { BP.rng([1], 'zzz'); } catch (e) { bad = true; }
    T('BP1-RNG', '物理の乱数：同じ材料・同じ流れなら同じ並び、流れがちがえばちがう並び。知らない流れは受けつけない。値は 0 以上 1 未満', JSON.stringify(sa) === JSON.stringify(sb) && JSON.stringify(sa) !== JSON.stringify(sc) && bad && sa.concat(sc).every(x => x >= 0 && x < 1), { sa, sc }); }
  { const h1 = BP.config().hash, h2 = BP.config().hash, h3 = BP.config({ cd: 0.36 }).hash; T('BP1-CFGHASH', '設定のハッシュ：同じ設定なら同じ、係数を1つ変えるとちがう', h1 === h2 && h1 !== h3, { h1, h3 }); }
  { const rng1 = H._rngState(); T('BP1-NORNG', 'ここまでの物理の計算（数百の打球・乱数・設定）で、ゲームの乱数の状態が1つも進んでいない', rng1 === rng0, { rng0, rng1 }); }
  // ---- 球場の形のもと（2004年・2011年の12球団）----
  { const out = {}; for (const ly of [2004, 2011]) { const H2 = new DotHeadless({ seed: 5, quiet: true }); const a = { team: 'G' }; if (ly !== 2004) a.leagueYear = ly; await H2.run({ command: 'newSeason', args: a }); const N = H2._N(), B2 = H2.ev('BP');
      const S2 = N.S || { y: ly }, tids = Object.keys((N.S && N.S.st) || (N.L && N.L.teams) || {}); out[ly] = tids.map(tid => { const r = B2.parkOf(N, tid, S2); return { tid, park: r.parkName, q: r.quality, src: r.geo.src, era: r.eraNote || '', note: r.dataNote || '' }; }); }
    const all = out[2004].concat(out[2011]); const qs = all.reduce((m, x) => (m[x.q] = (m[x.q] || 0) + 1, m), {});
    T('BP1-PARK', '12球団の球場の形：ゲームにある寸法（PK_REAL）を使えた球団、年が合わない球団、寸法がなく標準の球場（仮）にした球団を、それぞれはっきり出す（作った寸法はない）', all.length >= 24 && all.every(x => x.q && x.src) ? '記録' : 'FAIL', { count: qs, list: all }); }
  // ---- 試合につながっていない ----
  { const eng = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8'); const i0 = eng.indexOf('const BP_VER = Object.freeze'); const uses = ['bpFly(', 'bpLaunch(', 'bpRng(', 'bpParkOf('].map(k => { let n = 0, i = -1, before = 0; while ((i = eng.indexOf(k, i + 1)) >= 0) { n++; if (i < i0) before++; } return { k, n, before }; });
    T('BP1-NOHOOK', 'P1 の物理の関数は、試合のコード（物理のモジュールより前）から1回も呼ばれていない', i0 > 0 && uses.every(u => u.before === 0), uses); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${R.length} PASS（不合格 ${fail}・ほかは 一部／未実装／対象外／記録）`); process.exit(0);
})().catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
