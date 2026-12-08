// CI4 本体B-1-2 の B12-T4 の lg の範囲の確かめ（計画 deliveries/CI4/本体B/CI4_BODY_B12_PLAN.md §5 の B12-T4。b12_pre.js の写しに、lg の値の最小・最大と、L1 の範囲の外の数を足した物。
// ゲームのコードは変えない）。lg モードだけを使う：node b12_lgr.js lg <headlessDir> <out.json> --team G [--year 2004] --seed 301。書いた時刻はファイルの保存の時刻を見ること。
// （以下は b12_pre.js の説明のまま）
// (i)  node b12_pre.js ident <headlessDir> <cap.jsonl.gz> <out.json> [--n 200]
//      B-1 の場面（lg の無い view）を等間隔に n 場面読み、lg を外したまま _test.evaluate(v)（組み立ての係数）を回して、場面ごとの値（q2・q1・best・best1・nodes・R0）の hash を書く。
//      headless157（B-1）と試しの組み立て（B12K1）の出力を比べる（ident_cmp）。
// (ii) node b12_pre.js lg <headlessDir> <out.json> --team G [--year 2004] --seed 101
//      新しいシーズンを shadow で最後まで進め、leadCommit を外から包んで（ゲームのコードは変えない）、N のある試合の最初の球で _test.view(st).lg を読み、
//      同じ時の st.ctx.S.bs から道具の側で L1 の式で計算しなおした値と比べる（差の最大）。終わりに、最後の試合の lg.hr とリーグ全体の実際の本塁打の率を書く。
// node b12_pre.js cmp <a.json> <b.json>：(i) の2つの出力を比べる
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const a = process.argv.slice(2), mode = a[0], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const arr = x => x && typeof x.length === 'number' && typeof x !== 'string' ? Array.from(x) : x;
(async () => {
  if (mode === 'cmp') {
    const A = JSON.parse(fs.readFileSync(a[1], 'utf8')), B = JSON.parse(fs.readFileSync(a[2], 'utf8'));
    const n = Math.min(A.h.length, B.h.length); let diff = 0, first = null; for (let i = 0; i < n; i++) if (A.h[i] !== B.h[i]) { diff++; if (!first) first = { i, a: A.h[i], b: B.h[i] }; }
    const o = { a: path.basename(a[1]), b: path.basename(a[2]), nA: A.h.length, nB: B.h.length, diff, first, allA: A.all, allB: B.all, same: diff === 0 && A.h.length === B.h.length && A.h.length > 0 };
    console.log('IDENT_CMP', JSON.stringify(o)); process.exit(o.same ? 0 : 1);
  }
  const hd = a[1], { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  if (mode === 'ident') {
    const capF = a[2], outF = a[3], N = Number(opt('n', 200));
    const H = new DotHeadless({ seed: 1, quiet: true }); must(await run(H, 'newSeason', { team: 'G' }), 'ns');
    const T = H.ev('CI4SH_API')._test; const lines = zlib.gunzipSync(fs.readFileSync(capF)).toString('utf8').split('\n').filter(Boolean);
    const step = Math.max(1, Math.floor(lines.length / N)), h = []; let hadLg = 0;
    for (let i = 0; i < lines.length && h.length < N; i += step) {
      const v = JSON.parse(lines[i]); if (v.lg) { hadLg++; delete v.lg; } v.est = Float64Array.from(v.est);
      const R = T.evaluate(v); h.push(hh({ q2: arr(R.q2), q1: arr(R.q1), best: R.best, best1: R.best1, nodes: R.nodes, R0: arr(R.R0) }));
    }
    const o = { mode, hd: path.basename(hd), cap: path.basename(capF), lines: lines.length, step, n: h.length, hadLg, model: H.ev('CI4SH_VER').model, all: hh(h), h };
    fs.writeFileSync(outF, JSON.stringify(o)); console.log('IDENT', o.hd, o.model, o.n, o.all, 'hadLg', hadLg); process.exit(0);
  }
  if (mode === 'lg') {
    const outF = a[2], team = opt('team', 'G'), year = Number(opt('year', 2004)), seed = Number(opt('seed', 101));
    const H = new DotHeadless({ seed, quiet: true }), cfg = { team }; if (year !== 2004) cfg.leagueYear = year;
    must(await run(H, 'newSeason', cfg), 'newSeason'); must(await run(H, 'setCi4Mode', { mode: 'shadow' }), 'setCi4Mode');
    const T = H.ev('CI4SH_API')._test, Bx = H.ev('B'), LG = H.ev('CI4SH_LG'), ballOf = H.ev('ballOf');
    if (!LG || !LG.lgR) throw new Error('この組み立ては lg を持たない（CI4SH_LG.lgR が無い）');
    const nm = (v, d) => { if (v == null || v === '') return d; const x = Number(v); return Number.isFinite(x) ? x : d; }, cl = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
    const mine = S => { const W = LG.lgw, R = LG.lgR, bo = ballOf(nm(S.y, null)), P = { bb: LG.bb + nm(bo.bb, 0), k: LG.k, hbp: LG.hbp, hr: LG.hr * nm(bo.hr, 1), babip: LG.babip };
      let pa = 0, ab = 0, h = 0, hr = 0, bb = 0, k = 0, hbp = 0, sf = 0; for (const r of Object.values(S.bs || {})) { if (!Array.isArray(r)) continue; pa += nm(r[Bx.PA], 0); ab += nm(r[Bx.AB], 0); h += nm(r[Bx.H], 0); hr += nm(r[Bx.HR], 0); bb += nm(r[Bx.BB], 0); k += nm(r[Bx.K], 0); hbp += nm(r[Bx.HBP], 0); sf += nm(r[Bx.SF], 0); }
      const f = (x, p) => (x + p * W) / (pa + W), bip = Math.max(0, ab - k - hr + sf);
      return { bb: cl(f(bb, P.bb), R.bb[0], R.bb[1]), k: cl(f(k, P.k), R.k[0], R.k[1]), hbp: cl(f(hbp, P.hbp), R.hbp[0], R.hbp[1]), hr: cl(f(hr, P.hr), R.hr[0], R.hr[1]), babip: cl((Math.max(0, h - hr) + P.babip * W) / (bip + W), R.babip[0], R.babip[1]), pa,
        act: { hr: pa ? hr / pa : null, bb: pa ? bb / pa : null, k: pa ? k / pa : null } }; };
    const seen = new WeakSet(), G = []; let maxD = 0, err = 0, again = 0, againBad = 0; const mn = {}, mx = {}; let oor = 0, nonFinite = 0; const lgOfG = new WeakMap();
    H.w.__b12hook = st => {
      try { if (!(st && st.ctx && st.ctx.N && st.g)) return; const v = T.view(st, null, null).lg;
        if (seen.has(st.g)) { again++; if (JSON.stringify(v) !== JSON.stringify(lgOfG.get(st.g))) againBad++; return; }
        seen.add(st.g); lgOfG.set(st.g, v); const m = mine(st.ctx.S); let d = 0; for (const k of ['bb', 'k', 'hbp', 'hr', 'babip']) d = Math.max(d, Math.abs(v[k] - m[k]));
        maxD = Math.max(maxD, d); for (const k of ['bb', 'k', 'hbp', 'hr', 'babip']) { const x = v[k], R = LG.lgR[k]; if (!Number.isFinite(x)) { nonFinite++; continue; } mn[k] = mn[k] === undefined ? x : Math.min(mn[k], x); mx[k] = mx[k] === undefined ? x : Math.max(mx[k], x); if (!(x >= R[0] && x <= R[1])) oor++; }
        G.push({ i: G.length, pa: m.pa, lg: v, d, act: m.act });
      } catch (e) { err++; if (err < 3) console.error('hook', e.message); } };
    H.ev(`{ const _lc = leadCommit; leadCommit = function (st) { try { window.__b12hook && window.__b12hook(st); } catch (e) { } return _lc.apply(this, arguments); }; }`);
    let loops = 0;
    for (;;) { const r = await run(H, 'advanceGames', { n: 1 }); loops++; if (r.ok === false) throw new Error('advanceGames ' + JSON.stringify(r.error));
      if (!(r.gamesAdvanced > 0)) break; const N = H._N(); if (H._phase(N) !== 'regularSeason') break; }
    const N = H._N(), last = G[G.length - 1] || null, fin = mine(N.S);
    const o = { mode, hd: path.basename(hd), team, year, seed, games: G.length, maxDiff: maxD, err, again, againBad, first: G[0] || null, last, endLeague: fin.act, endLgHr: last && last.lg.hr,
      endGap: last && fin.act.hr != null ? last.lg.hr - fin.act.hr : null, lgMin: mn, lgMax: mx, outOfRange: oor, nonFinite, range: LG.lgR, sample: G.filter((_, i) => i % 100 === 0).map(g => ({ i: g.i, pa: g.pa, hr: g.lg.hr, actHr: g.act.hr, bb: g.lg.bb, k: g.lg.k, babip: g.lg.babip })) };
    fs.writeFileSync(outF, JSON.stringify(o, null, 1)); console.log('LG', JSON.stringify({ games: o.games, maxDiff: o.maxDiff, err, again, againBad, endLgHr: o.endLgHr, endLeague: o.endLeague, endGap: o.endGap }));
    console.log(maxD < 1e-9 && err === 0 && againBad === 0 && G.length > 0 ? 'LG_OK' : 'LG_NG');
    console.log('LGR', JSON.stringify({ games: G.length, lgMin: mn, lgMax: mx, outOfRange: oor, nonFinite }));
    console.log(G.length > 0 && oor === 0 && nonFinite === 0 && err === 0 ? 'LGR_OK' : 'LGR_NG'); process.exit(0);
  }
  console.error('usage: ident|lg|cmp'); process.exit(2);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
