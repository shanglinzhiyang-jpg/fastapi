// CI4 本体B-2a-2 T16（計画の値が中央を使わない：直しの中身）の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 T16）。ゲームのコードは変えない。
// node b2a2_t16.js <headlessDir> <out.json> [--seed 601] [--games 10]
//  ・strict と legacy のそれぞれで、2004・種 601・自分の試合 10 試合（advanceExactGames）を進める。
//  ・ガードの包み（zzci4g の finalForecast の包み）を、さらに外から読むだけで包む（H.ev）。1回の呼び出しごとに：
//    - on：ガードの判定 contOn(st, o, policy)（CI4G_API._test.contOn。ガードが写しの入れ物 Object.create(o) を作って元の finalForecast を呼ぶ条件と同じ関数）
//    - 包みが返した rows.continuations の番号 id を、元の入れ物の o.targets で引き、その項目の区画が中央（z＝4）の数・一覧の外の数を数える
//    - rows.routeQ の 0〜o.targets.length−1 の値が数（NaN・Infinity でない）かを数える
//  ・strict：on の呼び出し（＝写しを作った回数 copies）・分岐の番号の数 contN・中央 contCenter・一覧の外 contBadId・routeQ の数 rqN・数でない rqBad。
//    legacy：同じ包みで on の回数（copies。0 のはず）と getCi4Guard の guard.cont（0 のはず）。
//  ・読むだけ：元の入れ物・戻り値は書きかえない。乱数を引かない。書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const seed = Number(opt('seed', 601)), games = Number(opt('games', 10));
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
async function one(mode) {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true });
  await run(H, 'newSeason', { team: 'G' });
  if (mode !== 'legacy') await run(H, 'setCi4Mode', { mode });
  const c = { dec: 0, copies: 0, legacyFlag: 0, contN: 0, contNull: 0, contCenter: 0, contBadId: 0, rqN: 0, rqBad: 0, noCont: 0, sample: [] };
  H.w.__t16 = (st, o, w, on) => {
    c.dec++; if (st && st.g && st.g.final && st.g.final.legacy) c.legacyFlag++;
    if (!on) return; c.copies++;
    const T = o && o.targets; if (!w || !Array.isArray(w.continuations)) { c.noCont++; return; }
    for (const p of w.continuations) {
      if (!p) { c.contNull++; continue; }
      c.contN++;
      const it = Number.isInteger(p.id) && p.id >= 0 && p.id < T.length ? T[p.id] : null;
      if (!it) { c.contBadId++; continue; }
      if (it.z === 4) { c.contCenter++; if (c.sample.length < 5) c.sample.push({ b: p.b, s: p.s, id: p.id, t: it.t, z: it.z }); }
    }
    const rq = w.routeQ; if (rq) for (let i = 0; i < T.length; i++) { c.rqN++; if (!Number.isFinite(rq[i])) c.rqBad++; }
  };
  H.ev(`{ const _ff = finalForecast; finalForecast = function (st, o, rates, policy) {
    let on = false; try { on = !!(typeof CI4G_API !== 'undefined' && CI4G_API._test && CI4G_API._test.contOn(st, o, policy)); } catch (e) { on = false; }
    const w = _ff.apply(this, arguments); try { window.__t16 && window.__t16(st, o, w, on); } catch (e) { } return w; }; }`);
  await run(H, 'advanceExactGames', { n: games });
  const G = await run(H, 'getCi4Guard', { mode: 'all' });
  return { mode, games, ...c, guardVer: G.ver && G.ver.guard, guardCont: G.auto && G.auto.guard ? G.auto.guard.cont : null, guardAutoN: G.auto && G.auto.n,
    guardPlanEndCenter: G.auto && G.auto.planEndCenter, guardPlanRouteCenter: G.auto && G.auto.planRouteCenter };
}
(async () => {
  const strict = await one('strict'), legacy = await one('legacy');
  const o = { hd: path.basename(hd), seed, strict, legacy,
    note: 'on は ガードの contOn（写しの入れ物を作る条件）。copies＝on の呼び出しの数。分岐の番号は包みの戻り値 rows.continuations の id を元の o.targets で引いた。routeQ は 0〜o.targets.length−1 だけを見た（配列は 104 の長さで使い回し）' };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log('B2A2_T16', JSON.stringify({ s: { dec: strict.dec, copies: strict.copies, contN: strict.contN, contCenter: strict.contCenter, contBadId: strict.contBadId, rqN: strict.rqN, rqBad: strict.rqBad, gCont: strict.guardCont },
    l: { dec: legacy.dec, copies: legacy.copies, gCont: legacy.guardCont } }));
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
