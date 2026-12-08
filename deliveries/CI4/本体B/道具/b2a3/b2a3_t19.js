// CI4 本体B-2a-3 T19（比較モデルの候補。審査 B2A2-T15 の軽の指摘3 の直し）のヘッドレスの道具。計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §2 T19。ゲームのコードは変えない（読むだけ）。
// node b2a3_t19.js <headlessDir> <out.json> --mode strict|legacy [--year 2004] [--seed 601] [--team G] [--games N]
//  （--games は道具の確かめだけ：advanceGames n で進め、span は 'games'。判定は span 'season' だけを読む）
//  ・新しいシーズン → モード → 公式戦の終わりまで進める（finishSeason。ポストシーズンはしない）。
//  ・leadOptions をいちばん外側で包み（ガードの包みのあとの値を読む）、自動の判断（監督の配球サイン・ピッチアウト・手動の球でない、override でない）ごとに
//    best[0]〜best[3] の区画が中央（z 4）かを数える。読むだけで、値も乱数も変えない。
//  ・getCi4Guard（strict・other）の auto.guard の cmp・cmpMiss を書く。
//  ・判定（b2a3_judge.py T19）：strict は best[1..3] の中央 0・cmpMiss 0・cmp＞0。legacy は cmp 0（best[1..3] が元のままなことは T2 の same_hl で見る。中央の数は INFO）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const hr = () => Number(process.hrtime.bigint()) / 1e6;
(async () => {
  const mode = opt('mode', 'strict'), year = Number(opt('year', 2004)), seed = Number(opt('seed', 601)), team = opt('team', 'G'), gN = opt('games', null);
  if (!['strict', 'legacy'].includes(mode)) throw new Error('mode');
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true }), cfg = { team }; if (year !== 2004) cfg.leagueYear = year;
  const t0 = hr();
  await run(H, 'newSeason', cfg);
  if (mode !== 'legacy') await run(H, 'setCi4Mode', { mode });
  H.ev(`(function(){ const _lo = leadOptions; globalThis.__T19 = { n: 0, cen: [0, 0, 0, 0], any13: 0, neg: [0, 0, 0, 0], ex: [] };
    const cz = (o, id) => id >= 0 && !!o.targets[id] && o.targets[id].z === 4;
    leadOptions = function (st, policy, seed, rates) { const o = _lo.apply(this, arguments);
      try { if (o && Array.isArray(o.targets) && Array.isArray(o.best) && !o.override && !(policy && (policy.sign != null || policy.pitchout || policy.manualBall))) {
        const U = globalThis.__T19; U.n++; let any = 0;
        for (let k = 0; k <= 3; k++) { const id = o.best[k]; if (!(id >= 0)) U.neg[k]++; if (cz(o, id)) { U.cen[k]++; if (k) any = 1; } }
        if (any) { U.any13++; if (U.ex.length < 8) U.ex.push(o.best.slice(0, 4).map(id => id >= 0 && o.targets[id] ? o.targets[id].z : null)); } } }
      catch (e) { globalThis.__T19.err = String(e && e.message || e); }
      return o; }; })()`);
  if (gN) await run(H, 'advanceGames', { n: Number(gN) }); else await run(H, 'finishSeason', {});
  const W = H.ev('globalThis.__T19');
  const G = {}; for (const m of ['strict', 'other', 'all']) { const r = await H.run({ command: 'getCi4Guard', args: { mode: m } }); const { requestId, ms, ...rest } = r || {}; G[m] = rest; }
  const gg = G[mode === 'strict' ? 'strict' : 'other'], ga = gg && gg.auto || {}, gd = ga.guard || {};
  const o = { hd: path.basename(hd), mode, year, seed, team, span: gN ? 'games' : 'season', games: gN ? Number(gN) : null, watch: W, guardVer: G.all && G.all.ver || null,
    sel: { autoN: ga.n, cmp: gd.cmp, cmpMiss: gd.cmpMiss, lead: gd.lead, reqCenter: ga.reqCenter, agrCenter: ga.agrCenter, games: gg && gg.games },
    guard: G, fp: { save: hh(H.saveText()), rng: String(H._rngState()) }, errors: (H.errors || []).slice(0, 20), ms: Math.round(hr() - t0) };
  fs.writeFileSync(outF, JSON.stringify(o));
  console.log('B2A3_T19', o.hd, mode, year, seed, 'watch', W && `n=${W.n} cen=${W.cen.join('/')} any13=${W.any13}${W.err ? ' err=' + W.err : ''}`,
    'guard', `cmp=${gd.cmp} cmpMiss=${gd.cmpMiss} autoN=${ga.n}`, 'fp', o.fp.save, `${o.ms}ms`);
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
