// CI4 本体B-1-3 の作る前の調べ：審査 B12-T11 の指摘1（リーグの値 lg に、同じ回〔同じ日付〕の先に処理された試合の成績が入る）の大きさを測る。判定に使わない。
// b12_pre.js（本体B-1-2）の lg の写し。ゲームのコードは変えない（leadCommit を外から包んで、試合の最初の球で _test.view(st).lg を読むだけ）。
// 足したもの：試合ごとに、回（S.done）・成績の入れ物（S）の別・lg.pa・lg の値を全部書き、同じ入れ物・同じ回の最初の試合（＝回の初めの成績で作った値）と比べる。
// node b13_sameday.js <headlessDir> <out.json> --team G [--year 2004] --seed 101
// 書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const med = x => { if (!x.length) return null; const y = [...x].sort((p, q) => p - q), n = y.length; return n % 2 ? y[(n - 1) / 2] : (y[n / 2 - 1] + y[n / 2]) / 2; };
const mx = x => x.length ? Math.max(...x) : null;
(async () => {
  const hd = a[0], outF = a[1], team = opt('team', 'G'), year = Number(opt('year', 2004)), seed = Number(opt('seed', 101));
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true }), cfg = { team }; if (year !== 2004) cfg.leagueYear = year;
  must(await run(H, 'newSeason', cfg), 'newSeason'); must(await run(H, 'setCi4Mode', { mode: 'shadow' }), 'setCi4Mode');
  const T = H.ev('CI4SH_API')._test, LG = H.ev('CI4SH_LG');
  if (!LG || !LG.lgR) throw new Error('この組み立ては lg を持たない（CI4SH_LG.lgR が無い）');
  const seen = new WeakSet(), sid = new WeakMap(), G = []; let err = 0, nS = 0;
  H.w.__b13hook = st => {
    try { if (!(st && st.ctx && st.ctx.N && st.g)) return; if (seen.has(st.g)) return; seen.add(st.g);
      const S = st.ctx.S; if (!sid.has(S)) sid.set(S, nS++);
      const v = T.view(st, null, null).lg;
      G.push({ i: G.length, s: sid.get(S), main: S === st.ctx.N.S, done: Number(S.done), pa: v.pa, bb: v.bb, k: v.k, hbp: v.hbp, hr: v.hr, babip: v.babip });
    } catch (e) { err++; if (err < 3) console.error('hook', e.message); } };
  H.ev(`{ const _lc = leadCommit; leadCommit = function (st) { try { window.__b13hook && window.__b13hook(st); } catch (e) { } return _lc.apply(this, arguments); }; }`);
  for (;;) { const r = await run(H, 'advanceGames', { n: 1 }); if (r.ok === false) throw new Error('advanceGames ' + JSON.stringify(r.error));
    if (!(r.gamesAdvanced > 0)) break; const N = H._N(); if (H._phase(N) !== 'regularSeason') break; }
  // 同じ入れ物・同じ回の最初の試合を基準に、後の試合の lg.pa の増えと、各値の相対の差を出す
  const F = ['bb', 'k', 'hbp', 'hr', 'babip'], first = new Map(), rows = [];
  for (const g of G) { const key = g.s + ':' + g.done; if (!first.has(key)) { first.set(key, g); continue; } const b = first.get(key);
    const r = { i: g.i, done: g.done, main: g.main, dpa: g.pa - b.pa, pa0: b.pa }; for (const f of F) r[f] = b[f] ? Math.abs(g[f] - b[f]) / b[f] : null; rows.push(r); }
  const seg = (name, f) => { const R = rows.filter(f), o = { name, later: R.length, withMore: R.filter(r => r.dpa > 0).length, dpaMax: mx(R.map(r => r.dpa)), dpaMed: med(R.map(r => r.dpa)) };
    for (const k of F) { const x = R.map(r => r[k]).filter(v => v != null); o[k + 'RelMax'] = mx(x); o[k + 'RelMed'] = med(x); } return o; };
  const segs = [seg('すべて', () => true), seg('回 0〜9', r => r.done < 10), seg('回 10〜39', r => r.done >= 10 && r.done < 40), seg('回 40〜', r => r.done >= 40)];
  const worst = [...rows].sort((p, q) => (q.hr || 0) - (p.hr || 0)).slice(0, 5);
  const o = { hd: path.basename(hd), model: H.ev('CI4SH_VER').model, team, year, seed, games: G.length, groups: first.size, containers: nS, err, segs, worst, games_all: G };
  fs.writeFileSync(outF, JSON.stringify(o)); console.log('SAMEDAY', JSON.stringify({ games: o.games, groups: o.groups, containers: nS, err, segs }));
  process.exit(err === 0 && G.length > 0 ? 0 : 1);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
