// CI4 本体B-2a-2 T17 (d)（ブラウザの1日の処理の途中の失敗で、中央の禁止の集計がもどる）の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 T17）。ゲームのコードは変えない。
// node b2a2_rollback_ui.js <html> <状態.json（ブラウザの形）> <out.json>
//  ・状態の写しを strict（npb.ci4Mode='strict'）にして開き、物理を physics-v1 にする（開発者用の入口 window.__bp2.setMode。修正版 P3-2 の bp4_ui.js と同じ）。普通に1日進めて集計に球を入れる。
//  ・集計 G0（CI4G_API.read mode all）→ 1日の処理（advance）の途中で物理の反映を失敗させる（BP4.inject('commit')。bp4_ui.js の BP4-UI4 と同じ入れ方・同じ5回までのやり直し）。
//    もどす処理（bp4TxRestore）を外から読むだけで包み、もどす直前の集計を読む（その日の途中で集計が増えていたことの確かめ）。失敗のあとの集計 G1。
//  ・日付を元にもどして（bp4_ui.js と同じ）、注入なしの普通の1日（G.soloNextDay）→ 集計 G2。
//  ・基準（計画 §2 T17 (d)）：G1＝G0（集計が進める前と同じ）・G2 の自動の数＞G1（そのあとの普通の1日で増える）。途中で増えていなければ確かめられない（null）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const [html, saveF, outF] = process.argv.slice(2);
const base = (o => o.state || o)(JSON.parse(fs.readFileSync(saveF, 'utf8'))); base.npb.ci4Mode = 'strict';
const W = (p, ms) => p.waitForTimeout(ms);
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await W(p, 1200);
  const ev = src => p.evaluate(s => { const r = window.__tmEval(s); return r === undefined ? null : JSON.parse(JSON.stringify(r)); }, src);
  await p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, JSON.stringify(base)); await W(p, 1500);
  const out = { html: path.basename(html) };
  try {
    out.setup = await p.evaluate(() => { const N = window.__game.state.npb; const r = window.__bp2.setMode(N, 'physics-v1'); return { phys: r && r.ok, mode: N.ci4Mode, on: window.__bp4tx.info().on }; });
    await p.evaluate(() => { const G = window.__game; const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; });
    const v = await ev(`(function(){ const strip = r => { const { requestId, ms, ...x } = r; return x; }; const A = CI4G_API, G = window.__game, st = G.state, N = st.npb, day0 = st.day;
      const g0 = strip(A.read({ mode: 'all' })); window.__b2mid = null; const _r = bp4TxRestore;
      bp4TxRestore = function (g, snap) { try { const R = A.read({ mode: 'all' }); window.__b2mid = { autoN: R.auto.n, games: R.games }; } catch (e) { window.__b2mid = { err: String(e) }; } return _r.apply(this, arguments); };
      let tries = 0, out = null, l0, d0;
      try { for (; tries < 5; tries++) { st.day = num(st.day) + 1; l0 = N.lastDay; d0 = N.S.done; BP4.inject('commit'); out = advance(G); if (BP4_S.inject === null && BP4TXF.n > 0) break; BP4.inject(null); } }
      finally { bp4TxRestore = _r; }
      const g1 = strip(A.read({ mode: 'all' }));
      return { tries, notes: out ? out.notes : null, lastDay: [l0, N.lastDay], done: [d0, N.S.done], txN: BP4TXF.n, mid: window.__b2mid, day0, g0, g1, same: JSON.stringify(g0) === JSON.stringify(g1) }; })()`);
    await p.evaluate(d => { const G = window.__game; G.state.day = d; }, v.day0);   // 上で進めた日付を戻す（bp4_ui.js と同じ。NPB の日はまだ終わっていない）
    await p.evaluate(() => { const G = window.__game; const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; });
    const g2 = await ev(`(function(){ const { requestId, ms, ...x } = CI4G_API.read({ mode: 'all' }); return x; })()`);
    const failed = v.tries < 5 && Array.isArray(v.notes) && v.notes.some(t => /物理エンジンのエラー/.test(t)) && v.lastDay[0] === v.lastDay[1] && v.done[0] === v.done[1];
    const midUp = !!(v.mid && v.mid.autoN > v.g0.auto.n), after = (g2.auto.n || 0) > (v.g1.auto.n || 0);
    const sh = G => G && { games: G.games, rebuilt: G.rebuilt, autoN: G.auto && G.auto.n, planN: G.auto && G.auto.planN, modes: G.modes, err: G.err };
    out.d = { ok: out.setup.phys && failed && midUp && after ? v.same : null,
      why: !out.setup.phys ? 'physics-v1 にできない' : !failed ? '1日の処理の途中の失敗を起こせなかった' : !midUp ? 'その日の途中で集計が増えていなかった（確かめられない）' : !after ? 'そのあとの普通の1日で集計が増えなかった' : v.same ? '失敗のあとの集計が進める前と同じ・そのあとの普通の1日で増えた' : '失敗のあとの集計が進める前とちがう',
      tries: v.tries, notes: (v.notes || []).map(t => String(t).slice(0, 120)), lastDay: v.lastDay, done: v.done, txN: v.txN, mid: v.mid, G0: sh(v.g0), G1: sh(v.g1), G2: sh(g2), setup: out.setup };
  } catch (e) { out.d = { ok: null, why: '道具の誤り：' + String(e && e.message || e).slice(0, 300) }; }
  out.errs = errs.filter(x => !/試験の障害注入|BP3_COMMIT|物理/.test(x)).slice(0, 5); out.injErrs = errs.length - out.errs.length;
  fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  console.log('B2A2_T17UI', JSON.stringify({ d: [out.d.ok, out.d.why], errs: out.errs.length }));
  await b.close(); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
