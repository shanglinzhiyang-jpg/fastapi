// 【第3段.1 の測りなおしの版 s31_t5r.js】s31_t5.js の1回目は、くらべる試合を「最後の自分の試合」（lastMyGid）で選んでいたが、試合采配の試合の記録（N.plog の G）には
//   試合ID・ホーム・ビジターが付かない（修正51 からの性質。gid＝年-?-番号、h・a＝null）ため、前の日の試合（advanceGames で進めた試合）を選んでいた（道具の誤り）。
//   この版は「f0n に無かった試合のうち、ホームかビジターが自分の球団か、両方 null のもの（1つだけ）」を試合采配の試合として選ぶ（liveGid）。基準の文は変えない。
// CI4 第3段.1 の試験の道具（ヘッドレス）：S3-T5（やり直しと途中から）と S3-T6(b) の試合の途中のセーブ。
// 計画：deliveries/CI4/第3段/CI4_S3_1_PLAN.md §2・§6.4（S3-T5(b) の訂正は試験の前に書いた）。書いた時刻はファイルの保存の時刻を見ること。
// node s31_t5.js <新しい版の headlessDir> <前の版の headlessDir> <out.json> <作業フォルダ>
//   はじめ：どちらの版も newSeason（2004 巨人 種21）→ advanceGames 2 → セーブ（f0n＝新しい版・f0o＝前の版）。試合采配は liveCommand {}（いつも同じ既定の選び方）。
//   R   ：新しい版で f0n → 試合采配を最後まで（くらべる元。その試合の plogRow の全部の欄）。
//   (a1)：新しい版で f0n → 4回表の頭まで → ゲームの側の ilsRestore(V, 3回表の頭, rng same) → 最後まで：その試合の行が R と全部の欄で同じ、G.x の長さ＝4×(G.n−G.xo)、G.xo なし。
//   (a2)：ヘッドレスの命令 liveRestoreInning（3回表・rng same）でも同じ。
//   (b) ：前の版で f0o → 4回表の頭まで → ゲームの側の ilsSave（3回表の頭）→ セーブ f1。新しい版で f1 を開いて試合采配を始める（3回表の頭から再開）→ 最後まで：
//         再開は試合の前の状態から1球目を再生するので、この版がその試合の全部の球に書く（G.xo なし・長さ＝4×G.n・全部 hx 1）。行が R と全部の欄で同じ。
//   (c) ：G.xb の印の試合・前の版が球を足した試合（セーブを手で変える）は、その試合だけ hx 0（ほかの試合は変わらない）。
//   S3-T6(b) 途中：新しい版で f0n → 4回表の頭まで → ilsSave → f2。前の版で f2 → 再開 → 最後まで → advanceGames 1 → セーブ f3（前の版の誤り・plogCols）。
//         新しい版で f3：その試合は hx 0（前の版が全部を書いた。足した値は無い）、前の2試合の足した値は f0n と同じ（hx 1）、いまの列は前の版だけで進めた値と同じ。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hdNew = a[0], hdOld = a[1], outF = a[2], wd = a[3];
const NEW = require(path.resolve(hdNew) + '/headless-api.js').DotHeadless, OLD = require(path.resolve(hdOld) + '/headless-api.js').DotHeadless;
const seed = 21, run = (H, command, args) => H.run({ command, args: args || {} });
const R = { hdNew: path.basename(path.resolve(hdNew)), hdOld: path.basename(path.resolve(hdOld)), checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && r.error)); return r; };
const BASE = ['g', 'd', 'h', 'a', 'pid', 'cid', 'bid', 'pa', 'inn', 'bottom', 'outs', 'run', 'side', 'diff', 'pc', 't', 'z', 'rt', 'rz', 'k', 'c', 'b', 's', 'ibb'];
const ADD = ['hx', 'at', 'az', 'it', 'iz', 'src', 'rej'];
const pick = (rs, ks) => rs.map(r => ks.map(k => r[k] === undefined ? null : r[k]));
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) return { i, a: x[i] === undefined ? null : x[i], b: y[i] === undefined ? null : y[i] }; return null; };
const Yof = H => { const N = H._N(); return N.plog && N.plog.y ? N.plog.y[String(N.S.y)] : null; };
// 全部の行と、試合ごとの行（試合の番号は plogCols の A.g＝Y.g の番号）
function rowsBy(H) {
  const N = H._N(), Cc = H.ev('plogCols')(N, N.S.y), f = H.ev('plogRow'); if (!Cc) return { all: [], byG: new Map() };
  const all = [], byG = new Map(); for (let i = 0; i < Cc.np; i++) { const r = f(Cc, i), gi = Cc.A.g[Cc.P.pa[i]]; all.push(r); if (!byG.has(gi)) byG.set(gi, []); byG.get(gi).push(r); }
  return { all, byG };
}
// 試合 ID の G と、その試合の行
function gameOf(H, gid) { const Y = Yof(H); if (!Y) return null; const gi = Y.g.findIndex(G => G && G.g === gid); if (gi < 0) return null; const G = Y.g[gi], rs = rowsBy(H).all.filter(x => x.g === gid); /* 行は試合 ID で選ぶ（plogCols の試合の番号は Y.g の番号と同じとは決めない） */ return { gi, G: { g: G.g, n: G.n, sl: (G.s || '').length, x: typeof G.x === 'string' ? G.x.length : null, xo: G.xo === undefined ? null : G.xo, xs: G.xs === undefined ? null : G.xs, xb: G.xb || 0 }, rs }; }
// 最後に終えた自分の試合の ID（試合采配のすぐあとに読む）
function liveGid(H, before) { const Y = Yof(H), N = H._N(), my = H._myTeam(N); if (!Y) return null; const c = Y.g.filter(G => G && !before.has(G.g) && (G.h === my || G.a === my || (G.h == null && G.a == null))); R.liveCand = c.map(G => G.g); return c.length === 1 ? c[0].g : null; }
function lastMyGid(H) { const Y = Yof(H), N = H._N(), my = H._myTeam(N); if (!Y) return null; for (let i = Y.g.length - 1; i >= 0; i--) { const G = Y.g[i]; if (G && (G.h === my || G.a === my)) return G.g; } return null; }
const V = H => H._live && H._live.V;
const liveTo = async (H, pred, max) => { let r = null; for (let i = 0; i < (max || 600); i++) { if (pred && pred(r)) return r; r = await run(H, 'liveCommand', { command: {} }); if (r.ok === false || r.done) return r; } return r; };
const toEnd = (H, r) => r && (r.done || r.ok === false) ? r : liveTo(H, null, 900);
const atInn4 = r => r && r.decision && r.decision.inning >= 4;
const k3top = H => { const v = V(H); return v && v.ilJ ? v.ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom) : -1; };
async function base(Ctor, f) { const H = new Ctor({ seed, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'newSeason'); must(await run(H, 'advanceGames', { n: 2 }), 'adv2'); must(await run(H, 'exportSave', { path: f }), 'export ' + f); return H; }
async function opened(Ctor, f) { const H = new Ctor({ seed, quiet: true }); must(await run(H, 'loadSave', { path: f }), 'loadSave ' + f); return H; }
async function ilsSaveTo(H, k, f) { let saved = null; const g0 = H.G.save; H.G.save = async () => { saved = H.saveText(); return true; }; try { await H.ev('ilsSave')(V(H), k); } finally { H.G.save = g0; } if (!saved) throw new Error('ilsSave がセーブを書かなかった'); fs.writeFileSync(f, saved); return JSON.parse(saved).state.npb.ilSave ? true : false; }
(async () => {
  fs.mkdirSync(wd, { recursive: true }); const F = n => path.join(wd, 's31_t5_' + n + '.json');
  let H = await base(NEW, F('f0n')); const f0nRows = rowsBy(H).all; R.f0n = { rows: f0nRows.length, games: new Set(f0nRows.map(x => x.g)).size }; H = null;
  let O = await base(OLD, F('f0o')); O = null;
  const hasX = f0nRows.length > 0 && Object.prototype.hasOwnProperty.call(f0nRows[0], 'hx');
  // R：くらべる元
  H = await opened(NEW, F('f0n')); let r = must(await run(H, 'liveStart', { notify: ['every'] }), 'R liveStart'); r = await toEnd(H, r); if (!r.done) throw new Error('R が終わらない ' + JSON.stringify(r.error));
  const gid = liveGid(H, new Set(f0nRows.map(x => x.g))), REF = gameOf(H, gid); H = null;
  C('S3-T5-R', 'くらべる元（新しい版で f0n から試合采配を最後まで）', REF && REF.rs.length > 0 ? null : false, { gid, G: REF && REF.G, n: REF && REF.rs.length, hasX });
  const okShape = (g, xoWant) => !!g && g.G.x === 4 * (g.G.n - (g.G.xo || 0)) && (xoWant === undefined || g.G.xo === xoWant) && g.G.xs === g.G.sl && g.rs.every(x => x.hx === 1);
  // (a1) ゲームの側の ilsRestore
  H = await opened(NEW, F('f0n')); r = must(await run(H, 'liveStart', { notify: ['every'] }), 'a1 liveStart'); r = await liveTo(H, atInn4);
  let k = k3top(H), err = null; try { H.ev('ilsRestore')(V(H), k, { rng: 'same' }); } catch (e) { err = String(e && e.message || e).slice(0, 300); }
  r = err ? null : await liveTo(H, null, 900); const A1 = err ? null : gameOf(H, gid); H = null;
  C('S3-T5a1', 'ゲームの側の ilsRestore（3回表の頭・rng same）で作りなおした試合：G.x＝4×(G.n−G.xo)・G.xo なし・全部 hx 1、行が R と全部の欄で同じ',
    hasX ? (!err && r && r.done && okShape(A1, null) && same(A1.rs, REF.rs)) : 'UNV', { err, k, done: !!(r && r.done), G: A1 && A1.G, n: A1 && A1.rs.length, sameAll: A1 ? same(A1.rs, REF.rs) : null, diff: A1 ? firstDiff(A1.rs, REF.rs) : null });
  // (a2) ヘッドレスの命令 liveRestoreInning
  H = await opened(NEW, F('f0n')); r = must(await run(H, 'liveStart', { notify: ['every'] }), 'a2 liveStart'); r = await liveTo(H, atInn4);
  const ri = await run(H, 'liveRestoreInning', { inning: 3, half: 'top', rng: 'same' }); r = ri.ok === false ? null : await liveTo(H, null, 900); const A2 = r && r.done ? gameOf(H, gid) : null; H = null;
  C('S3-T5a2', 'ヘッドレスの liveRestoreInning（3回表・rng same）で作りなおした試合：(a1) と同じ形、行が R と全部の欄で同じ',
    hasX ? (ri.ok !== false && !!A2 && okShape(A2, null) && same(A2.rs, REF.rs)) : 'UNV', { ri: ri.ok === false ? ri.error : 'ok', G: A2 && A2.G, n: A2 && A2.rs.length, sameAll: A2 ? same(A2.rs, REF.rs) : null, diff: A2 ? firstDiff(A2.rs, REF.rs) : null });
  // (b) 前の版の試合の途中のセーブを新しい版で続ける
  O = await opened(OLD, F('f0o')); r = must(await run(O, 'liveStart', { notify: ['every'] }), 'b old liveStart'); r = await liveTo(O, atInn4); k = k3top(O);
  const hasIl1 = await ilsSaveTo(O, k, F('f1')); O = null;
  H = await opened(NEW, F('f1')); r = must(await run(H, 'liveStart', { notify: ['every'] }), 'b new liveStart'); const resumedAt = r.decision ? [r.decision.inning, r.decision.half, r.decision.outs] : null;
  r = await toEnd(H, r); const B = r && r.done ? gameOf(H, gid) : null; H = null;
  C('S3-T5b', '前の版で試合の途中（3回表の頭）までセーブしたもの（ilsSave）をこの版で続けた試合：3回表の頭から再開し、試合の前の状態から再生するので、この版が全部の球に書く（G.xo なし・長さ＝4×G.n・全部 hx 1）。行が R と全部の欄で同じ',
    hasX ? (hasIl1 && same(resumedAt, [3, 'top', 0]) && !!B && okShape(B, null) && same(B.rs, REF.rs)) : 'UNV', { hasIl1, k, resumedAt, G: B && B.G, n: B && B.rs.length, sameAll: B ? same(B.rs, REF.rs) : null, sameBase: B ? same(pick(B.rs, BASE), pick(REF.rs, BASE)) : null, diff: B ? firstDiff(B.rs, REF.rs) : null });
  // S3-T6(b) 途中：新しい版の途中のセーブを前の版で続けて1日進め、新しい版で開く
  H = await opened(NEW, F('f0n')); r = must(await run(H, 'liveStart', { notify: ['every'] }), 't6 new liveStart'); r = await liveTo(H, atInn4); k = k3top(H);
  const hasIl2 = await ilsSaveTo(H, k, F('f2')); H = null;
  O = await opened(OLD, F('f2')); r = must(await run(O, 'liveStart', { notify: ['every'] }), 't6 old liveStart'); const resumed2 = r.decision ? [r.decision.inning, r.decision.half, r.decision.outs] : null; r = await toEnd(O, r);
  const doneOld = !!(r && r.done); must(await run(O, 'advanceGames', { n: 1 }), 't6 old adv1'); const oErr = (O.errors || []).length;
  let cols = null; try { const N = O._N(), Cc = O.ev('plogCols')(N, N.S.y); cols = { np: Cc.np, na: Cc.na }; } catch (e) { cols = { err: String(e) }; }
  const oRows = rowsBy(O).all; must(await run(O, 'exportSave', { path: F('f3') }), 't6 old export f3'); O = null;
  // 前の版だけで進めた値（いまの列のくらべる元）
  O = await opened(OLD, F('f0o')); r = must(await run(O, 'liveStart', { notify: ['every'] }), 't6 ref liveStart'); r = await toEnd(O, r); must(await run(O, 'advanceGames', { n: 1 }), 't6 ref adv1'); const refOld = rowsBy(O).all, refErr = (O.errors || []).length; O = null;
  H = await opened(NEW, F('f3')); const h3 = rowsBy(H), g3 = gameOf(H, gid), Y3 = Yof(H); const giLive = g3 ? g3.gi : -1;
  const f0Gids = new Set(f0nRows.map(x => x.g)), earlier = h3.all.filter(x => f0Gids.has(x.g));   // f0n にあった試合（試合 ID で選ぶ。その日のほかの試合は入れない）
  const f0Earlier = f0nRows;
  const okT6 = hasX ? (hasIl2 && same(resumed2, [3, 'top', 0]) && doneOld && !cols.err && oErr === refErr && !!g3 && g3.rs.length > 0 && g3.rs.every(x => x.hx === 0)
    && same(pick(earlier, ADD), pick(f0Earlier, ADD)) && earlier.length === f0Earlier.length && same(pick(h3.all, BASE), pick(refOld, BASE)) && same(pick(oRows, BASE), pick(refOld, BASE))) : 'UNV';
  C('S3-T6b-mid', 'この版の試合の途中のセーブ（ilsSave）を前の版で続けて1日進めてセーブし、この版で開く：前の版の誤りが増えない・plogCols が動く。その試合は hx 0（前の版が全部を書いた）、前の試合の足した値は f0n と同じ、いまの列は前の版だけで進めた値と同じ',
    okT6, { hasIl2, resumed2, doneOld, errors: { old: oErr, oldOnly: refErr }, cols, live: g3 && { G: g3.G, n: g3.rs.length, hx0: g3.rs.filter(x => x.hx === 0).length }, earlierN: earlier.length, f0nN: f0Earlier.length,
      earlierSameAdd: same(pick(earlier, ADD), pick(f0Earlier, ADD)), baseSame: same(pick(h3.all, BASE), pick(refOld, BASE)), baseSameInOld: same(pick(oRows, BASE), pick(refOld, BASE)), diff: firstDiff(pick(h3.all, BASE), pick(refOld, BASE)), xbGames: Y3 ? Y3.g.filter(G => G.xb).length : null });
  H = null;
  // (c) G.xb の試合・前の版が球を足した試合（f0n を手で変える）
  if (hasX) {
    const j = JSON.parse(fs.readFileSync(F('f0n'), 'utf8')), Yj = j.state.npb.plog.y[String(j.state.npb.S.y)];
    const withX = Yj.g.map((G, i) => [G, i]).filter(([G]) => typeof G.x === 'string' && G.x.length > 0 && !G.xb);
    if (withX.length < 2) C('S3-T5c', 'G.xb の試合と、前の版が球を足した試合は hx 0', 'UNV', { why: '足した値のある試合が2つ無い', n: withX.length });
    else {
      const [G1, i1] = withX[0], [G2, i2] = withX[1]; G1.xb = 1; G2.s = G2.s + G2.s.slice(-5); G2.n = G2.n + 1;   // G1＝印を付けた試合、G2＝前の版が1球を足した形（G.x は書かれない）
      fs.writeFileSync(F('f0c'), JSON.stringify(j));
      H = await opened(NEW, F('f0c')); const hc = rowsBy(H); H = null;
      const baseRows = rowsBy(await opened(NEW, F('f0n'))), g1 = G1.g, g2 = G2.g, oth = x => x.g !== g1 && x.g !== g2;
      const others = hc.all.filter(oth), othersRef = baseRows.all.filter(oth), r1 = hc.all.filter(x => x.g === g1), r2 = hc.all.filter(x => x.g === g2);
      C('S3-T5c', 'G.xb の印の試合と、前の版が球を足した試合（長さがずれた試合）は、その試合だけ hx 0。ほかの試合の行は全部の欄で同じ',
        r1.length > 0 && r2.length > 0 && r1.every(x => x.hx === 0) && r2.every(x => x.hx === 0) && same(others, othersRef) && others.length > 0,
        { xbGame: { gi: i1, n: r1.length, hx0: r1.filter(x => x.hx === 0).length }, addedGame: { gi: i2, n: r2.length, hx0: r2.filter(x => x.hx === 0).length }, othersN: others.length, othersSame: same(others, othersRef) });
    }
  } else C('S3-T5c', 'G.xb の試合と、前の版が球を足した試合は hx 0', 'UNV', { hasX });
  put(); console.log('S31T5_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
