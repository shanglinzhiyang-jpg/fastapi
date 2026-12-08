// CI4 本体B-2a-3 単体の試験（U）。b2a2/b2a2_unit.js の写しに、計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §2 の U16〜U18 を足し、U14 の期待の値を版3 の contOn（0・1・2 を返す）に合わせた。
//   U14（版3）：自動＝1、中央の配球サイン・監督の1球・legacy・shadow・1035 の legacy の印・入れ物なし＝0、中央でない配球サイン・ピッチアウト＝2。
// もとの頭書き：CI4 本体B-2a-2 単体の試験（U）。b2a/下書き/b2a_unit.js の写しに、計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 の U13〜U15（次の球の計画から中央を外す写しの候補の一覧）を足した。
// もとの頭書き：CI4 本体B-2a 単体の試験（U）の下書き（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §4 の「単体の試験（U）」）。
// 組み立てたエンジンの CI4G_API._test の関数（選びなおし・資格・監督の指定・試合のモード）を、作った値で確かめる。ゲームを進めない。
// node b2a_unit.js <headlessDir> <out.json>   → 全部通れば UNIT_PASS <数>、1つでも落ちれば UNIT_FAIL（exit 1）。書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const [hd, outF] = process.argv.slice(2);
const res = [], ok = (id, cond, info) => { res.push({ id, st: cond ? 'PASS' : 'FAIL', info: info === undefined ? null : info }); };
const T13 = (types, zs) => { const L = []; types.forEach((t, j) => zs.forEach(z => L.push({ t, j, z }))); return L; };
const clone = o => JSON.parse(JSON.stringify(o));
(async () => {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed: 7, quiet: true });
  const r0 = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r0 || r0.ok === false) throw new Error('newSeason');
  const API = H.ev('typeof CI4G_API === "undefined" ? null : CI4G_API'); if (!API) throw new Error('このエンジンには CI4G_API が無い');
  const T = API._test, rng0 = String(H._rngState()), save0 = H.saveText();
  const Z = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  // U1 中央がいちばん小さい値 → 中央でない最小。上位4つは中央を除いて小さい順、同じ値は番号の小さい方
  { const L = T13(['st'], Z), c = Z.map(z => 10 + z); c[4] = 1; c[7] = 3; c[9] = 3; c[2] = 5;
    const r = T.pickLead({ targets: L, cost: c }); ok('U1', r.best === 7 && JSON.stringify(r.top) === JSON.stringify([7, 9, 2, 0]), r); }
  // U2 数でない値（NaN・Infinity・文字）は比べない（CI-114）
  { const L = T13(['st'], Z), c = Z.map(z => 10 + z); c[0] = NaN; c[1] = Infinity; c[2] = '1'; c[4] = 0;
    const r = T.pickLead({ targets: L, cost: c }); ok('U2', r.best === 3 && !r.top.includes(0) && !r.top.includes(1) && !r.top.includes(2) && !r.top.includes(4), r); }
  // U3 中央でない候補がすべて数でない → best -1、guardLead は中央に戻さずに誤りを投げる
  { const L = T13(['st'], Z), c = Z.map(() => NaN); c[4] = 1; const r = T.pickLead({ targets: L, cost: c });
    let msg = null; const st = { cnt: { b: 0, s: 0 }, read: null, bit: 0, outs: 0 };
    try { T.guardLead(st, {}, { targets: L, cost: c, first: 4, best: [4, 0, 0, 0], picks: [4], intent: 'edge' }); } catch (e) { msg = String(e.message); }
    ok('U3', r.best === -1 && !!msg && msg.includes('中央には戻さない'), { r, msg }); }
  // U4 第1候補も上位4つも中央でない → 何も変えない（0 を返す）
  { const L = T13(['st', 'sl'], Z), c = L.map((a, i) => 20 + i); c[1] = 1; const o = { targets: L, cost: c, first: 1, best: [1, 2, 3, 5], picks: [1, 0, 2, 3], intent: 'edge' }, before = clone(o);
    const k = T.guardLead({ cnt: { b: 0, s: 0 }, read: null, bit: 0, outs: 0 }, {}, o); ok('U4', k === 0 && JSON.stringify(o) === JSON.stringify(before), k); }
  // U5 第1候補が中央 → 中央でない最小に。best[0] も同じ。best[1..3] は変えない。intent を選びなおした球で出しなおす。上位4つに中央があったので 1|2
  { const L = T13(['st', 'sl'], Z), c = L.map((a, i) => 30 + i); c[4] = 1; c[13 + 4] = 2; c[13 + 10] = 3; c[5] = 4;
    const o = { targets: L, cost: c, first: 4, best: [4, 8, 9, 10], picks: [4, 17, 23, 5], intent: 'zone' };
    const st = { cnt: { b: 0, s: 2 }, read: null, bit: 0, outs: 0 };
    const k = T.guardLead(st, {}, o);
    ok('U5', k === 3 && o.first === 23 && o.best[0] === 23 && JSON.stringify(o.best.slice(1)) === JSON.stringify([8, 9, 10]) && JSON.stringify(o.picks) === JSON.stringify([23, 5, 0, 1]) && o.intent === 'chase', { k, first: o.first, picks: o.picks, intent: o.intent }); }
  // U6 第1候補は中央でなく、上位4つだけに中央 → 上位4つだけ作りなおす（2 を返す）
  { const L = T13(['st'], Z), c = Z.map(z => 10 + z); c[6] = 1; c[4] = 2; const o = { targets: L, cost: c, first: 6, best: [6, 4, 0, 1], picks: [6, 4, 0, 1], intent: 'edge' };
    const k = T.guardLead({ cnt: { b: 0, s: 0 }, read: null, bit: 0, outs: 0 }, {}, o); ok('U6', k === 2 && o.first === 6 && JSON.stringify(o.picks) === JSON.stringify([6, 0, 1, 2]) && JSON.stringify(o.best) === JSON.stringify([6, 4, 0, 1]), { k, picks: o.picks }); }
  // U7 持ち球が1つ（CI-113）でも中央以外を選べる
  { const L = T13(['st'], Z), c = Z.map(z => z === 4 ? 0 : 5); const r = T.pickLead({ targets: L, cost: c }); ok('U7', r.best === 0 && !r.top.includes(4), r); }
  // U8 投手の球：中央を除き、大きい順・同じ値は番号の小さい方・数でない値は比べない。中央しか数が無い → -1
  { const s = new Float64Array(26).fill(-1); s[4] = 9; s[13 + 4] = 9; s[3] = 5; s[13 + 2] = 5; s[13 + 6] = NaN;
    const a = T.pickDuel(s, 2); const s2 = new Array(26).fill(NaN); s2[4] = 1; s2[17] = 2; const b = T.pickDuel(s2, 2);
    ok('U8', a === 3 && b === -1, { a, b }); }
  // U9 1035 の資格の包みの真理値表
  { const mk = m => ({ g: {}, ctx: { N: m ? { ci4Mode: m } : {} } }), oC = { targets: [{ t: 'st', j: 0, z: 4 }, { t: 'st', j: 0, z: 3 }] };
    const rows = [[false, 'strict', 0, {}, false], [true, 'strict', 0, {}, false], [true, 'strict', 1, {}, true], [true, null, 0, {}, true], [true, 'shadow', 0, {}, true],
      [true, 'strict', 0, { sign: 0 }, true], [true, 'strict', 0, { pitchout: true }, true], [true, 'strict', 0, { manualBall: { t: 'st' } }, true], [false, 'strict', 0, { sign: 3 }, false]];
    const bad = rows.filter(([r, m, id, P, want]) => T.eligOut(r, mk(m), oC, id, P) !== want); ok('U9', bad.length === 0, { bad }); }
  // U10 監督の明示の指定（配球サインの区画 0 もふくむ）
  { const v = [[{ sign: 0 }, true], [{ sign: null }, false], [{ pitchout: true }, true], [{ manualBall: { t: 'st' } }, true], [{}, false], [null, false], [{ plan: 'zone' }, false], [{ aim: 'sl' }, false]];
    const bad = v.filter(([P, w]) => T.manualP(P) !== w); ok('U10', bad.length === 0, { bad }); }
  // U11 試合のモードは試合の入れ物ごとに最初の1回だけ読む（途中で変えても同じ試合は最初のまま）
  { const N = { ci4Mode: 'strict' }, g1 = {}, st1 = { g: g1, ctx: { N } }; const a = T.strictOf(st1); N.ci4Mode = undefined; const b = T.strictOf(st1); const c = T.strictOf({ g: {}, ctx: { N } });
    ok('U11', a === true && b === true && c === false, { a, b, c }); }
  // U13 写しの候補の一覧：中央の項目は元の continuation が自分で外す形（t 'fk'・finalHigh(z) が真）、中央でない項目は同じ物（同じ参照）
  { const L = T13(['st', 'sl'], Z), m = T.maskTargets(L), fh = H.ev('finalHigh');
    const cen = [4, 17].map(i => m[i]), same = L.every((a, i) => a.z === 4 || m[i] === a);
    ok('U13', m.length === L.length && cen.every(a => a.t === 'fk' && a.z === T.MASKZ && fh(a.z) === true && a.j === L[L.indexOf(L.find(x => x.j === a.j && x.z === 4))].j) && same && m[4] !== L[4], { cen, same, MASKZ: T.MASKZ, high: fh(T.MASKZ) }); }
  // U14 写しを作る条件（版3）：strict の試合・1035 の legacy の印が無いとき。自動は 1、中央でない配球サイン・ピッチアウトは 2、ほかは 0
  { const L = T13(['st'], Z), mk = (mode, fin) => ({ g: { final: fin || {} }, ctx: { N: mode ? { ci4Mode: mode } : {} } });
    const v = [[mk('strict'), {}, { targets: L }, 1], [mk(null), {}, { targets: L }, 0], [mk('shadow'), {}, { targets: L }, 0], [mk('strict'), { sign: 4 }, { targets: L, override: true }, 0], [mk('strict'), { pitchout: true }, { targets: L, override: true }, 2],
      [mk('strict'), { manualBall: { t: 'st' } }, { targets: L }, 0], [mk('strict'), {}, { targets: L, override: true }, 0], [mk('strict', { legacy: true }), {}, { targets: L }, 0], [mk('strict'), { plan: 'zone' }, { targets: L }, 1], [mk('strict'), {}, null, 0]];
    const bad = v.map(([st, P, o, w], i) => [i, T.contOn(st, o, P), w]).filter(x => x[1] !== x[2]); ok('U14', bad.length === 0, { bad }); }
  // U16 監督の指定の判断（版3）：中央でない配球サインの区画（0〜3・5〜12）とピッチアウトは 2、中央の配球サインは 0。legacy・shadow・1035 の legacy の印では 0
  { const L = T13(['st'], Z), mk = (mode, fin) => ({ g: { final: fin || {} }, ctx: { N: mode ? { ci4Mode: mode } : {} } }), bad = [];
    for (const z of Z) { const w = z === 4 ? 0 : 2, r = T.contOn(mk('strict'), { targets: L, override: true }, { sign: z }); if (r !== w) bad.push(['strict', z, r, w]);
      for (const m of [null, 'shadow']) { const r2 = T.contOn(mk(m), { targets: L, override: true }, { sign: z }); if (r2 !== 0) bad.push([m, z, r2, 0]); }
      const r3 = T.contOn(mk('strict', { legacy: true }), { targets: L, override: true }, { sign: z }); if (r3 !== 0) bad.push(['legacyMark', z, r3, 0]); }
    ok('U16', bad.length === 0, { bad }); }
  // U15 元の一覧を書きかえない
  { const L = T13(['st', 'fk'], Z), before = JSON.stringify(L); T.maskTargets(L); ok('U15', JSON.stringify(L) === before, null); }
  // U18 比較モデルの候補に中央が無い判断では何もしない（cmpPre が null、cmpApply が 0 で best を変えない）
  { const L = T13(['st'], Z), o = { targets: L, best: [0, 1, 2, 3], cost: Z.map(z => z) }, before = JSON.stringify(o.best);
    const pre = T.cmpPre(null, {}, o), r = T.cmpApply(o, pre); ok('U18', pre === null && r === 0 && JSON.stringify(o.best) === before, { pre, r }); }
  // U12 上の関数は乱数・セーブを変えない
  ok('U12', String(H._rngState()) === rng0 && H.saveText() === save0, null);
  // U17 項の値の計算しなおし（式の写し）：legacy の試合で、全部の自動の判断について termBest の「中央をふくむ最良」が元の best[1..3] と同じ。
  //     legacy ではガードは best を変えないので、外側で包んで読む値は元の値（別の入れ物 H2 で進める。上の H の乱数・セーブには関わらない）。
  { const H2 = new DotHeadless({ seed: 11, quiet: true }); const q0 = await H2.run({ command: 'newSeason', args: { team: 'G' } });
    let st17 = null;
    if (q0 && q0.ok !== false) {
      H2.ev(`(function(){ const T = CI4G_API._test, _lo = leadOptions; globalThis.__U17 = { n: 0, miss: 0, cenNc: 0, ex: [] };
        leadOptions = function (st, policy, seed, rates) { const o = _lo.apply(this, arguments); try { if (o && !o.override && !(policy && (policy.sign != null || policy.pitchout || policy.manualBall))) {
          const r = T.termBest(st, policy, o), U = globalThis.__U17; U.n++;
          for (let k = 1; k <= 3; k++) { if (r.chk[k - 1] !== o.best[k]) { U.miss++; if (U.ex.length < 5) U.ex.push([k, r.chk[k - 1], o.best[k]]); } if (r.nc[k - 1] >= 0 && o.targets[r.nc[k - 1]].z === 4) U.cenNc++; } } } catch (e) { globalThis.__U17.err = String(e && e.message || e); } return o; }; })()`);
      const q1 = await H2.run({ command: 'advanceGames', args: { n: 3 } });
      st17 = H2.ev('globalThis.__U17'); if (q1 && q1.ok === false) st17 = Object.assign({}, st17, { advErr: q1.error });
    }
    ok('U17', !!st17 && !st17.err && !st17.advErr && st17.n >= 500 && st17.miss === 0 && st17.cenNc === 0, st17); }
  const pass = res.filter(x => x.st === 'PASS').length, o = { hd: path.basename(hd), ver: API.VER, pass, fail: res.length - pass, results: res };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log(o.fail ? 'UNIT_FAIL' : 'UNIT_PASS', pass, o.fail ? JSON.stringify(res.filter(x => x.st !== 'PASS')) : ''); process.exit(o.fail ? 1 : 0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
