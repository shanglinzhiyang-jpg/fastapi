// CI4 本体B-1-3 の D3（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §3 の D3・§5 の B13-T4）。b12_lgr.js の lg の写しに、毎球の比べを足した物。ゲームのコードは変えない
// （leadCommit を外から包んで、_test.view(st).lg を読むだけ）。
// node b13_lgchk.js <headlessDir> <out.json> --team G [--year 2004] --seed 401
// 新しいシーズンを shadow で最後まで進め、shadow が評価する毎球（st.ctx.N と st.g がある leadCommit）で：
//   (1) モジュールの lg（_test.view(st).lg）と、道具の側の値を比べる。道具の側の値は、その (成績の入れ物 S, 回 S.done) を道具が最初に見た球の時に、
//       道具が S.bs から L1 の式で計算しなおした値（キャッシュを使わない。回の初めの値）。差の最大を書く（基準 1e-12 以下）。
//       回の番号が数でない入れ物（1シーズンに1試合ほど）は、計画 §8.2 のとおり試合（st.g）ごとに、その試合の最初の球の時の値と比べる（別に数える）。
//   (2) 同じ (S, 回) の試合の lg がすべて同じか（試合ごとの最初の球の lg の JSON の種類が 2 以上の (S, 回) の数。基準 0）。
//   (3) lg の値がすべて L1 の範囲（CI4SH_LG.lgR）の中か、数でない値が無いか。
//   (4) 範囲で切る前の値を道具の側で計算し、切った回数を数える（(S, 回) ごとに1回。判定に使わない）。
//   (5) 包みの中の誤り（基準 0）。
// 書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), [hd, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const KS = ['bb', 'k', 'hbp', 'hr', 'babip'];
(async () => {
  const team = opt('team', 'G'), year = Number(opt('year', 2004)), seed = Number(opt('seed', 401));
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true }), cfg = { team }; if (year !== 2004) cfg.leagueYear = year;
  must(await run(H, 'newSeason', cfg), 'newSeason'); must(await run(H, 'setCi4Mode', { mode: 'shadow' }), 'setCi4Mode');
  const T = H.ev('CI4SH_API')._test, Bx = H.ev('B'), LG = H.ev('CI4SH_LG'), ballOf = H.ev('ballOf'), model = H.ev('CI4SH_VER').model;
  if (!LG || !LG.lgR) throw new Error('この組み立ては lg を持たない（CI4SH_LG.lgR が無い）');
  const nm = (v, d) => { if (v == null || v === '') return d; const x = Number(v); return Number.isFinite(x) ? x : d; }, cl = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  // 道具の側の L1 の式（b12_lgr.js の mine と同じ。raw は範囲で切る前の値）
  const mine = S => { const W = LG.lgw, R = LG.lgR, bo = ballOf(nm(S.y, null)), P = { bb: LG.bb + nm(bo.bb, 0), k: LG.k, hbp: LG.hbp, hr: LG.hr * nm(bo.hr, 1), babip: LG.babip };
    let pa = 0, ab = 0, h = 0, hr = 0, bb = 0, k = 0, hbp = 0, sf = 0; for (const r of Object.values(S.bs || {})) { if (!Array.isArray(r)) continue; pa += nm(r[Bx.PA], 0); ab += nm(r[Bx.AB], 0); h += nm(r[Bx.H], 0); hr += nm(r[Bx.HR], 0); bb += nm(r[Bx.BB], 0); k += nm(r[Bx.K], 0); hbp += nm(r[Bx.HBP], 0); sf += nm(r[Bx.SF], 0); }
    const f = (x, p) => (x + p * W) / (pa + W), bip = Math.max(0, ab - k - hr + sf);
    const raw = { bb: f(bb, P.bb), k: f(k, P.k), hbp: f(hbp, P.hbp), hr: f(hr, P.hr), babip: (Math.max(0, h - hr) + P.babip * W) / (bip + W) };
    const v = {}; for (const q of KS) v[q] = cl(raw[q], R[q][0], R[q][1]); return { v, raw, pa }; };
  const sid = new WeakMap(); let nS = 0; const idOf = S => { if (!sid.has(S)) sid.set(S, ++nS); return sid.get(S); };
  const ref = new Map(), refG = new WeakMap(), seenG = new WeakSet(), firstLg = new Map();
  let pitches = 0, pitchesNoRound = 0, maxD = 0, maxDNoRound = 0, err = 0, nonFinite = 0, oor = 0, games = 0, gamesNoRound = 0, groups = 0, worst = null;
  const clip = {}, clipLo = {}, clipHi = {}, mn = {}, mx = {}; for (const q of KS) { clip[q] = 0; clipLo[q] = 0; clipHi[q] = 0; }
  const cmpv = (v, m) => { let d = 0; for (const q of KS) { const x = v[q]; if (!Number.isFinite(x)) { nonFinite++; d = Infinity; continue; } d = Math.max(d, Math.abs(x - m[q])); } return d; };
  const rng = v => { for (const q of KS) { const x = v[q], R = LG.lgR[q]; if (!Number.isFinite(x)) continue; mn[q] = mn[q] === undefined ? x : Math.min(mn[q], x); mx[q] = mx[q] === undefined ? x : Math.max(mx[q], x); if (!(x >= R[0] && x <= R[1])) oor++; } };
  const countClip = c => { for (const q of KS) { const R = LG.lgR[q]; if (c.raw[q] < R[0]) { clip[q]++; clipLo[q]++; } else if (c.raw[q] > R[1]) { clip[q]++; clipHi[q]++; } } };
  H.w.__b13hook = st => {
    try { if (!(st && st.ctx && st.ctx.N && st.g && typeof st.g === 'object')) return; const S = st.ctx.S; if (!S || typeof S !== 'object') return;
      const v = T.view(st, null, null).lg, r = Number(S.done); pitches++; rng(v);
      const newGame = !seenG.has(st.g); if (newGame) { seenG.add(st.g); games++; }
      if (Number.isFinite(r)) {
        const key = idOf(S) + ':' + r; let c = ref.get(key); if (!c) { c = mine(S); ref.set(key, c); groups++; countClip(c); }
        const d = cmpv(v, c.v); if (d > maxD) { maxD = d; worst = { key, d, lg: v, ref: c.v }; }
        if (newGame) { const j = JSON.stringify(v); let s = firstLg.get(key); if (!s) { s = new Set(); firstLg.set(key, s); } s.add(j); }
      } else {
        pitchesNoRound++; if (newGame) gamesNoRound++; let c = refG.get(st.g); if (!c) { c = mine(S); refG.set(st.g, c); countClip(c); }
        maxDNoRound = Math.max(maxDNoRound, cmpv(v, c.v));
      }
    } catch (e) { err++; if (err < 3) console.error('hook', e.message); } };
  H.ev(`{ const _lc = leadCommit; leadCommit = function (st) { try { window.__b13hook && window.__b13hook(st); } catch (e) { } return _lc.apply(this, arguments); }; }`);
  for (;;) { const r = await run(H, 'advanceGames', { n: 1 }); if (r.ok === false) throw new Error('advanceGames ' + JSON.stringify(r.error));
    if (!(r.gamesAdvanced > 0)) break; const N = H._N(); if (H._phase(N) !== 'regularSeason') break; }
  let groupsBad = 0; const badList = [];
  for (const [k, s] of firstLg) if (s.size > 1) { groupsBad++; if (badList.length < 5) badList.push({ key: k, kinds: s.size }); }
  const o ={ hd: path.basename(hd), model, team, year, seed, pitches, games, groups, pitchesNoRound, gamesNoRound, maxDiff: maxD, maxDiffNoRound: maxDNoRound, worst,
    groupsWithDifferentLg: groupsBad, badGroups: badList, outOfRange: oor, nonFinite, err, lgMin: mn, lgMax: mx, range: LG.lgR, clip: { groupsOrGames: groups + gamesNoRound, total: clip, low: clipLo, high: clipHi } };
  const ok = pitches > 0 && groups > 0 && maxD <= 1e-12 && maxDNoRound <= 1e-12 && groupsBad === 0 && oor === 0 && nonFinite === 0 && err === 0;
  o.st = ok ? 'PASS' : 'FAIL';
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log('LGCHK', JSON.stringify({ model, pitches, games, groups, pitchesNoRound, gamesNoRound, maxDiff: maxD, maxDiffNoRound: maxDNoRound, groupsWithDifferentLg: groupsBad, outOfRange: oor, nonFinite, err, clip: o.clip.total }));
  console.log(ok ? 'LGCHK_OK' : 'LGCHK_NG'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
