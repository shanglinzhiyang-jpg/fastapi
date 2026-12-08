// CI4 本体B-2a-3 の T5 の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §2 T5）。B-2a-2 の b2a2_live.js を写して、自分の守りの打席ごとの指示を5つにした：
//   A：配球サインで中央（区画 4）／B：plan='zone'／C：おまかせ／D：配球サインで中央でない区画（0〜3・5〜12 を順に）／E：ピッチアウト（liveCommand の pitchout）。
//   出力に signOffN・pitchoutN と、その判断の記録の次の球の計画の数（signOffPlan*・pitchoutPlan*）、ガードの manual の計画の数（guardManual*）を足した。既定の試合の数は 4（それぞれ 50 球以上にするため）。ほかは同じ。
// CI4 本体B-2a-2 の T5 の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 T5）。B-2a の b2a_live.js を写して、1球ごとに判断の記録の次の球の計画
//   （d.audit.plan の endZ＝計画の終わりの球の区画、routes＝分岐の [b, s, 球種×13＋区画, 値]。ガードの集計 count と同じ読み方）を数える所だけを足した。
//   出力に planZonePlanN・planZonePlanEndCenter・planZonePlanRouteN・planZonePlanRouteCenter（plan='zone' の自動の球）と、同じ数の ownAuto（おまかせ）・signCenter（中央のサイン）を足す。ほかは同じ。
// CI4 本体B-2a T5（監督の中央の指定）の道具の下書き（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §4 の T5・§6）。ゲームのコードは変えない。
// node b2a_live.js <headlessDir> <out.json> [--seed 51] [--team G] [--games 2]
//  ・strict にして試合采配（liveStart・liveCommand）で自分の試合を進める。自分の守りの打席ごとに、3つの指示を順にまわす：
//    A：配球サインで中央（区画 4）を出す／B：配球サインなし・plan='zone'（ストライクを取れ）／C：何も出さない（おまかせ）。
//  ・ヘッドレスの liveCommand には配球サインの指示が無い（README・headless-live.js の _liveCheck の一覧）。そこで道具が、ブラウザの「配球サイン」のボタンが書くのと同じ欄
//    （試合采配の指示 V.cmd.sign。ゲームの lvSign の set と同じ値：区画の番号。投手が代わると消える）に直接入れる。試験の道具だけの入れ方で、ゲームのコードは変えない。
//  ・1球ごとの要求（initial）・合意（agreed）・実投球の区画を、leadCommit を外から包んで（読むだけ）数え、getCi4Guard の手動・自動の数と並べる。書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
// 自分の試合が無い日（NO_GAME）は1試合進めてやり直す（本体A-4 の ci4_a4.js の startLive と同じ。3回まで）
const startLive = async H => { const t = () => H.run({ command: 'liveStart', args: { notify: 'every' } }); let ls = await t();
  for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { if (ls.ok === false && !(ls.error && ls.error.code === 'NO_GAME')) break; await run(H, 'advanceGames', { n: 1 }); ls = await t(); }
  if (!ls || ls.ok === false) throw new Error('liveStart ' + JSON.stringify(ls && ls.error)); return ls; };
(async () => {
  const seed = Number(opt('seed', 51)), team = opt('team', 'G'), games = Number(opt('games', 4));
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true });
  await run(H, 'newSeason', { team }); await run(H, 'setCi4Mode', { mode: 'strict' });
  // B-2a-2：判断の記録の次の球の計画を数える（ガードの集計 count と同じ：endZ が 4、routes の r[2]%13 が 4 を中央）
  const planOf = d => { const PL = d && d.audit && d.audit.plan; if (!PL || typeof PL !== 'object') return { pl: 0 }; let rn = 0, rc = 0;
    if (Array.isArray(PL.routes)) for (const r of PL.routes) { if (!Array.isArray(r)) continue; rn++; if (Number.isInteger(r[2]) && r[2] % 13 === 4) rc++; }
    return { pl: 1, plEnd: PL.endZ === 4 ? 1 : 0, plRn: rn, plRc: rc }; };
  const psum = L => ({ N: L.filter(x => x.pl).length, End: L.reduce((s, x) => s + (x.plEnd || 0), 0), RouteN: L.reduce((s, x) => s + (x.plRn || 0), 0), RouteCenter: L.reduce((s, x) => s + (x.plRc || 0), 0) });
  const rows = []; H.w.__b2aT5 = (st, q, d, policy) => {
    const N = st && st.ctx && st.ctx.N, my = N && N.mgr && N.mgr.team; if (!my || !st.F || !st.F.T || st.F.T.id !== my) return;   // 自分の守りの球だけ
    const P = policy || {}; rows.push({ sign: P.sign == null ? null : P.sign, plan: P.plan || null, ibb: !!(q && q.ibb) || !!(d && d.reason === 'ibb'),   /* ガードの分け方（zzci4g の cls：敬遠→手で決めた1球→サイン→ピッチアウト→自動）と同じ */ po: !!P.pitchout, mb: !!P.manualBall,
      ini: d && d.initial ? d.initial.z : null, agr: d && d.agreed ? d.agreed.z : null, act: q ? q.z : null, ...planOf(d) });
  };
  H.ev(`{ const _lc = leadCommit; leadCommit = function (st, q, d, ret, policy) { const out = _lc.apply(this, arguments); try { window.__b2aT5 && window.__b2aT5(st, q, d, policy); } catch (e) { } return out; }; }`);
  let phase = 0, played = 0, steps = 0, defPA = { A: 0, B: 0, C: 0, D: 0, E: 0 }, offI = 0; const OFF = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12];
  for (let g = 0; g < games; g++) {
    let r = await startLive(H);
    for (let guard = 0; guard < 2000 && !r.done; guard++) {
      const V = H._live && H._live.V, e = V && V.cur; steps++;
      let cmd = {};
      if (e && e.side === 'pit') {
        const ph = ['A', 'B', 'C', 'D', 'E'][phase % 5]; phase++; defPA[ph]++;
        if (ph === 'A') { V.cmd.sign = 4; cmd = { plan: null, pitchout: false }; }
        else if (ph === 'B') { V.cmd.sign = null; cmd = { plan: 'zone', pitchout: false }; }
        else if (ph === 'C') { V.cmd.sign = null; cmd = { plan: null, pitchout: false }; }
        else if (ph === 'D') { V.cmd.sign = OFF[offI++ % OFF.length]; cmd = { plan: null, pitchout: false }; }
        else { V.cmd.sign = null; cmd = { plan: null, pitchout: true }; }
      }
      r = await run(H, 'liveCommand', { command: cmd });
    }
    if (!r.done) throw new Error('試合が終わらない');
    played++;
  }
  const G = await run(H, 'getCi4Guard', { mode: 'strict' });
  const so = rows.filter(x => x.sign != null && x.sign !== 4 && !x.ibb && !x.mb), po = rows.filter(x => x.sign == null && x.po && !x.ibb && !x.mb);
  const sc = rows.filter(x => x.sign === 4 && !x.ibb), pz = rows.filter(x => x.sign == null && x.plan === 'zone' && !x.ibb && !x.po && !x.mb), au = rows.filter(x => x.sign == null && !x.plan && !x.ibb && !x.po && !x.mb);
  const o = { hd: path.basename(hd), seed, team, games: played, steps, defPA, pitches: rows.length,
    signCenterN: sc.length, signCenterReqCenter: sc.filter(x => x.ini === 4).length, signCenterAgrCenter: sc.filter(x => x.agr === 4).length, signCenterActCenter: sc.filter(x => x.act === 4).length,
    signOffN: so.length, signOffReqCenter: so.filter(x => x.ini === 4).length, signOffAgrCenter: so.filter(x => x.agr === 4).length, pitchoutN: po.length, pitchoutReqCenter: po.filter(x => x.ini === 4).length, pitchoutAgrCenter: po.filter(x => x.agr === 4).length,
    planZoneN: pz.length, planZoneCenter: pz.filter(x => x.ini === 4 || x.agr === 4).length, ownAutoN: au.length, ownAutoCenter: au.filter(x => x.ini === 4 || x.agr === 4).length,
    ...(() => { const o = {}; for (const [nm, L] of [['planZonePlan', pz], ['ownAutoPlan', au], ['signCenterPlan', sc], ['signOffPlan', so], ['pitchoutPlan', po]]) { const p = psum(L); o[nm + 'N'] = p.N; o[nm + 'EndCenter'] = p.End; o[nm + 'RouteN'] = p.RouteN; o[nm + 'RouteCenter'] = p.RouteCenter; } return o; })(),
    guardVer: G.ver && G.ver.guard, guardPlanN: G.auto.planN, guardPlanEndCenter: G.auto.planEndCenter, guardPlanRouteN: G.auto.planRouteN, guardPlanRouteCenter: G.auto.planRouteCenter,
    guardManualSignN: G.manual.signN, guardManualSignCenter: G.manual.signAgrCenter,
    guardManual: (() => { const M = G.manual || {}, o = {}; for (const k of Object.keys(M)) if (/^(signOff|signCen|pitchout)Plan|ContM$|^pitchoutN$|^signN$|^signCenterN$|^signOffN$/.test(k)) o[k] = M[k]; return o; })(), guardCmp: G.auto.guard && G.auto.guard.cmp, guardCmpMiss: G.auto.guard && G.auto.guard.cmpMiss, autoN: G.auto.n, autoReqCenter: G.auto.reqCenter, autoAgrCenter: G.auto.agrCenter, autoActCenter: G.auto.actCenter,
    note: '配球サインはブラウザのボタンと同じ欄 V.cmd.sign に道具が入れた（ヘッドレスの liveCommand に配球サインの指示が無いため）。guardManualSign は自分の試合の配球サインの球の全部（この道具は中央と中央でない区画のサインを出す）。ピッチアウトは liveCommand の pitchout（打席ごとの指示）' };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log('B2A3_T5', JSON.stringify({ signOffN: o.signOffN, pitchoutN: o.pitchoutN, soPlanN: o.signOffPlanN, soEndC: o.signOffPlanEndCenter, soRteC: o.signOffPlanRouteCenter, poPlanN: o.pitchoutPlanN, poEndC: o.pitchoutPlanEndCenter, poRteC: o.pitchoutPlanRouteCenter,  signCenterN: o.signCenterN, req: o.signCenterReqCenter, agr: o.signCenterAgrCenter, guardSign: o.guardManualSignN, guardSignC: o.guardManualSignCenter, planZoneN: o.planZoneN, planZoneCenter: o.planZoneCenter, autoReqCenter: o.autoReqCenter, autoAgrCenter: o.autoAgrCenter, pzPlanN: o.planZonePlanN, pzPlanEndC: o.planZonePlanEndCenter, pzRteN: o.planZonePlanRouteN, pzRteC: o.planZonePlanRouteCenter, gPlanEndC: o.guardPlanEndCenter, gRteC: o.guardPlanRouteCenter }));
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
