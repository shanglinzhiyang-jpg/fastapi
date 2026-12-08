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
  const seed = Number(opt('seed', 51)), team = opt('team', 'G'), games = Number(opt('games', 2));
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true });
  await run(H, 'newSeason', { team }); await run(H, 'setCi4Mode', { mode: 'strict' });
  const rows = []; H.w.__b2aT5 = (st, q, d, policy) => {
    const N = st && st.ctx && st.ctx.N, my = N && N.mgr && N.mgr.team; if (!my || !st.F || !st.F.T || st.F.T.id !== my) return;   // 自分の守りの球だけ
    const P = policy || {}; rows.push({ sign: P.sign == null ? null : P.sign, plan: P.plan || null, ibb: !!(q && q.ibb) || !!(d && d.reason === 'ibb'),   /* ガードの分け方（zzci4g の cls：敬遠→手で決めた1球→サイン→ピッチアウト→自動）と同じ */ po: !!P.pitchout, mb: !!P.manualBall,
      ini: d && d.initial ? d.initial.z : null, agr: d && d.agreed ? d.agreed.z : null, act: q ? q.z : null });
  };
  H.ev(`{ const _lc = leadCommit; leadCommit = function (st, q, d, ret, policy) { const out = _lc.apply(this, arguments); try { window.__b2aT5 && window.__b2aT5(st, q, d, policy); } catch (e) { } return out; }; }`);
  let phase = 0, played = 0, steps = 0, defPA = { A: 0, B: 0, C: 0 };
  for (let g = 0; g < games; g++) {
    let r = await startLive(H);
    for (let guard = 0; guard < 2000 && !r.done; guard++) {
      const V = H._live && H._live.V, e = V && V.cur; steps++;
      let cmd = {};
      if (e && e.side === 'pit') {
        const ph = ['A', 'B', 'C'][phase % 3]; phase++; defPA[ph]++;
        if (ph === 'A') { V.cmd.sign = 4; cmd = { plan: null }; }
        else if (ph === 'B') { V.cmd.sign = null; cmd = { plan: 'zone' }; }
        else { V.cmd.sign = null; cmd = { plan: null }; }
      }
      r = await run(H, 'liveCommand', { command: cmd });
    }
    if (!r.done) throw new Error('試合が終わらない');
    played++;
  }
  const G = await run(H, 'getCi4Guard', { mode: 'strict' });
  const sc = rows.filter(x => x.sign === 4 && !x.ibb), pz = rows.filter(x => x.sign == null && x.plan === 'zone' && !x.ibb && !x.po && !x.mb), au = rows.filter(x => x.sign == null && !x.plan && !x.ibb && !x.po && !x.mb);
  const o = { hd: path.basename(hd), seed, team, games: played, steps, defPA, pitches: rows.length,
    signCenterN: sc.length, signCenterReqCenter: sc.filter(x => x.ini === 4).length, signCenterAgrCenter: sc.filter(x => x.agr === 4).length, signCenterActCenter: sc.filter(x => x.act === 4).length,
    planZoneN: pz.length, planZoneCenter: pz.filter(x => x.ini === 4 || x.agr === 4).length, ownAutoN: au.length, ownAutoCenter: au.filter(x => x.ini === 4 || x.agr === 4).length,
    guardManualSignN: G.manual.signN, guardManualSignCenter: G.manual.signAgrCenter, autoN: G.auto.n, autoReqCenter: G.auto.reqCenter, autoAgrCenter: G.auto.agrCenter, autoActCenter: G.auto.actCenter,
    note: '配球サインはブラウザのボタンと同じ欄 V.cmd.sign に道具が入れた（ヘッドレスの liveCommand に配球サインの指示が無いため）。guardManualSign は自分の試合の配球サインの球の全部（この道具は中央のサインしか出さない）' };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log('B2A_T5', JSON.stringify({ signCenterN: o.signCenterN, req: o.signCenterReqCenter, agr: o.signCenterAgrCenter, guardSign: o.guardManualSignN, guardSignC: o.guardManualSignCenter, planZoneN: o.planZoneN, planZoneCenter: o.planZoneCenter, autoReqCenter: o.autoReqCenter, autoAgrCenter: o.autoAgrCenter }));
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
