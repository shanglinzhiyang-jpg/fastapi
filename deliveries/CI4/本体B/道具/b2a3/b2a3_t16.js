// CI4 本体B-2a-3 T16 の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §2 T16）。B-2a-2 の b2a2_t16.js を写して、次を足した：
//   ・ガードの contOn が 0／1／2 を返すようになった（1＝自動、2＝中央でない配球サイン・ピッチアウト）。1 の呼び出しを今までの数（copies・contN…）に、2 を signOff*・pitchout* に分けて数える。
//   ・自動の試合のあとに、試合采配（liveStart・liveCommand）で自分の試合を --live 試合（既定 2）進め、自分の守りの打席ごとに「中央でない配球サイン（区画 0〜3・5〜12 を順に）」
//     「ピッチアウト」「おまかせ」を順に出す（配球サインは b2a2_live.js と同じく V.cmd.sign に道具が入れる。試験の道具だけの入れ方）。
//   ・ガード自身の数 guard.cont と、記録から数えた自動の planN（getCi4Guard の auto.planN）を並べて書く（審査の指摘5 (c)）。
// CI4 本体B-2a-2 T16（計画の値が中央を使わない：直しの中身）の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 T16）。ゲームのコードは変えない。
// node b2a3_t16.js <headlessDir> <out.json> [--seed 601] [--games 10] [--live 2]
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
const seed = Number(opt('seed', 601)), games = Number(opt('games', 10)), live = Number(opt('live', 2));
const startLive = async H => { const t = () => H.run({ command: 'liveStart', args: { notify: 'every' } }); let ls = await t();
  for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { if (ls.ok === false && !(ls.error && ls.error.code === 'NO_GAME')) break; await run(H, 'advanceGames', { n: 1 }); ls = await t(); }
  if (!ls || ls.ok === false) throw new Error('liveStart ' + JSON.stringify(ls && ls.error)); return ls; };
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
async function one(mode) {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true });
  await run(H, 'newSeason', { team: 'G' });
  if (mode !== 'legacy') await run(H, 'setCi4Mode', { mode });
  const z0 = () => ({ copies: 0, contN: 0, contNull: 0, contCenter: 0, contBadId: 0, rqN: 0, rqBad: 0, noCont: 0, sample: [] });
  const c = Object.assign({ dec: 0, legacyFlag: 0, onOther: 0, signCenCalls: 0, signOffCalls: 0, pitchoutCalls: 0 }, z0()), so = z0(), po = z0();
  const tally = (x, o, w) => {
    x.copies++;
    const T = o && o.targets; if (!w || !Array.isArray(w.continuations)) { x.noCont++; return; }
    for (const p of w.continuations) {
      if (!p) { x.contNull++; continue; }
      x.contN++;
      const it = Number.isInteger(p.id) && p.id >= 0 && p.id < T.length ? T[p.id] : null;
      if (!it) { x.contBadId++; continue; }
      if (it.z === 4) { x.contCenter++; if (x.sample.length < 5) x.sample.push({ b: p.b, s: p.s, id: p.id, t: it.t, z: it.z }); }
    }
    const rq = w.routeQ; if (rq) for (let i = 0; i < T.length; i++) { x.rqN++; if (!Number.isFinite(rq[i])) x.rqBad++; }
  };
  H.w.__t16 = (st, o, w, on, policy) => {
    c.dec++; if (st && st.g && st.g.final && st.g.final.legacy) c.legacyFlag++;
    const P = policy || {};
    if (P.sign === 4) c.signCenCalls++; else if (P.sign != null) c.signOffCalls++; else if (P.pitchout) c.pitchoutCalls++;
    if (on === 1) tally(c, o, w);
    else if (on === 2) { if (P.sign != null && P.sign !== 4) tally(so, o, w); else if (P.pitchout) tally(po, o, w); else c.onOther++; }
    else if (on) c.onOther++;
  };
  H.ev(`{ const _ff = finalForecast; finalForecast = function (st, o, rates, policy) {
    let on = 0; try { on = typeof CI4G_API !== 'undefined' && CI4G_API._test ? Number(CI4G_API._test.contOn(st, o, policy)) || 0 : 0; } catch (e) { on = 0; }
    const w = _ff.apply(this, arguments); try { window.__t16 && window.__t16(st, o, w, on, policy); } catch (e) { } return w; }; }`);
  await run(H, 'advanceExactGames', { n: games });
  // 試合采配：中央でない配球サイン・ピッチアウト・おまかせを打席ごとに順に出す
  const OFF = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12]; let phase = 0, offI = 0, played = 0; const defPA = { D: 0, E: 0, C: 0 };
  for (let g = 0; g < live; g++) {
    let r = await startLive(H);
    for (let k = 0; k < 2000 && !r.done; k++) {
      const V = H._live && H._live.V, e = V && V.cur; let cmd = {};
      if (e && e.side === 'pit') { const ph = ['D', 'E', 'C'][phase % 3]; phase++; defPA[ph]++;
        if (ph === 'D') { V.cmd.sign = OFF[offI++ % OFF.length]; cmd = { plan: null, pitchout: false }; }
        else if (ph === 'E') { V.cmd.sign = null; cmd = { plan: null, pitchout: true }; }
        else { V.cmd.sign = null; cmd = { plan: null, pitchout: false }; } }
      r = await run(H, 'liveCommand', { command: cmd });
    }
    if (!r.done) throw new Error('試合が終わらない'); played++;
  }
  c.live = { games: played, defPA };
  c.signOff = so; c.pitchout = po;
  c.signOffContN = so.contN; c.signOffContCenter = so.contCenter; c.signOffContBadId = so.contBadId; c.signOffRqBad = so.rqBad;
  c.pitchoutContN = po.contN; c.pitchoutContCenter = po.contCenter;
  const G = await run(H, 'getCi4Guard', { mode: 'all' });
  return { mode, games, ...c, guardVer: G.ver && G.ver.guard, guardCont: G.auto && G.auto.guard ? G.auto.guard.cont : null, guardAutoN: G.auto && G.auto.n, autoPlanN: G.auto && G.auto.planN,
    guardContM: G.manual && (G.manual.signContM || 0) + (G.manual.pitchoutContM || 0), guardManual: G.manual,
    guardPlanEndCenter: G.auto && G.auto.planEndCenter, guardPlanRouteCenter: G.auto && G.auto.planRouteCenter };
}
(async () => {
  const strict = await one('strict'), legacy = await one('legacy');
  const o = { hd: path.basename(hd), seed, strict, legacy,
    note: 'on は ガードの contOn（写しの入れ物を作る条件。1＝自動・2＝中央でない配球サイン・ピッチアウト）。copies＝on が 1 の呼び出しの数（signOff・pitchout は 2 の呼び出し）。分岐の番号は包みの戻り値 rows.continuations の id を元の o.targets で引いた。routeQ は 0〜o.targets.length−1 だけを見た（配列は 104 の長さで使い回し）' };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log('B2A3_T16', JSON.stringify({ s: { dec: strict.dec, copies: strict.copies, soN: strict.signOffContN, soC: strict.signOffContCenter, poN: strict.pitchoutContN, poC: strict.pitchoutContCenter, autoPlanN: strict.autoPlanN, contN: strict.contN, contCenter: strict.contCenter, contBadId: strict.contBadId, rqN: strict.rqN, rqBad: strict.rqBad, gCont: strict.guardCont },
    l: { dec: legacy.dec, copies: legacy.copies, gCont: legacy.guardCont } }));
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
