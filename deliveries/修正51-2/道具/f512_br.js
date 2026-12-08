// 修正51-2 F512-T8（ブラウザ）：遊ぶ版で「試合采配」の1試合をゲームの関数（kmLiveRound → 作戦ボード → lvStep(V,'game')）で最後まで進め、
// その日が終わったあとの一球の記録（N.plog）と被本塁打の記録（N.hrp）に、仮の試合ID が残っていないか・本当の試合ID とホーム・ビジター・日が付いたかを見る。
// 前の版（O57zf8）でも同じ手順で回し、前の版では仮の ID が残ること（＝不具合がブラウザでも起きること）を対照として見る。
// 使い方（harness で）：node ../work/f512/f512_br.js <html> <out.json> [seed=21] [days=2]
// 書いた時刻はファイルの保存の時刻を見ること
// 版2：お知らせの選択肢はオブジェクト（{label, right, sub}）なので、label の文字で「試合開始」を探す（版1は String(物) で '[object Object]' になり、試合が始まらなかった）。
// 版3：版2は試合が最後まで進んだあと「結果へ」を押さなかったので、kmLiveRound が戻らず 240 秒の上限に来た（O57zf8 で 393 球・試合は終わっていた）。試合が終わったら lvFinish(V) を呼ぶ。合否の基準は変えない。
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require(path.resolve(__dirname, '../../harness/lib.js'));
const [html, out, seedA, daysA] = process.argv.slice(2);
if (!html || !out) { console.error('usage: node f512_br.js <html> <out.json> [seed] [days]'); process.exit(2); }
const seed = +(seedA || 21), nDays = +(daysA || 2);
const W = ms => new Promise(r => setTimeout(r, ms));
const R = { html: path.basename(html), seed, days: nDays, modals: [], steps: 0 };
const put = () => fs.writeFileSync(out, JSON.stringify(R, null, 1));
// ページの中で：その年の記録の様子
const SNAP = () => {
  const ev = window.__tmEval, G = window.__game, N = G.state.npb, S = N.S, y = String(S.y);
  const L = N.plog && N.plog.y ? N.plog.y[y] : null, H = N.hrp && N.hrp.y ? N.hrp.y[y] : null;
  const Z = ev('tmSeason')(N), games = Z && Z.games ? Z.games : {};
  const live = Object.keys(games).filter(k => games[k] && games[k].live).map(k => ({ gid: k, d: games[k].d, r: games[k].r, h: games[k].h, a: games[k].a, k: games[k].k, f: games[k].f, s: games[k].s }));
  const gl = L && Array.isArray(L.g) ? L.g : [];
  const tmp = gl.filter(g => g && typeof g.g === 'string' && g.g.startsWith(`${y}-?-`)).map(g => ({ g: g.g, d: g.d, h: g.h, a: g.a, n: g.n }));
  const lg = live.map(x => { const g = gl.find(q => q && q.g === x.gid); return { gid: x.gid, found: !!g, d: g ? g.d : null, h: g ? g.h : null, a: g ? g.a : null, n: g ? g.n : null, ok: !!g && g.d === x.d && g.h === x.h && g.a === x.a }; });
  const hr = H && Array.isArray(H.r) ? H.r.filter(Array.isArray) : [];
  const hrFb = hr.filter(r => { if (typeof r[0] !== 'string') return false; const m = r[0].split('-'); return m.length === 4 && m[0] === y && /^\d+$/.test(m[1]); }).map(r => r[0]);
  const hrLive = hr.filter(r => live.some(x => x.gid === r[0])).map(r => r[0]);
  return { y, done: S.done, day: G.state.day, nG: gl.length, tmp, live, liveG: lg, nHr: hr.length, hrFb, hrLive, onDay: L && L.on ? L.on.day : null };
};
(async () => {
  const H = await boot(html, { seed }); const p = H.p;
  try {
    await newMgrGame(p, { team: 'G' }); await W(5000);
    R.dayAfter = await days(p, nDays); await W(1500);
    R.before = await p.evaluate(SNAP); put();
    await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__lvDone = 0; window.__lvErr = null;
      window.__lvP = Promise.resolve(ev('kmLiveRound')(sc, G, N)).then(() => { window.__lvDone = 1; }, e => { window.__lvDone = 2; window.__lvErr = String(e && e.stack || e).slice(0, 600); }); });
    await W(2500);
    let started = false;
    for (let k = 0; k < 240; k++) {
      const st = await p.evaluate(() => { const sc = window.__game.stack.at(-1), m = sc && sc.modal; return { lv: !!window.__lv, done: window.__lvDone, m: m ? { title: String(m.title || ''), items: (m.items || []).map(t => (t && typeof t === 'object' ? String(t.label == null ? '' : t.label) : String(t)).slice(0, 40)) } : null }; });
      if (st.lv) started = true;
      if (st.done) { R.lvDone = st.done; break; }
      if (st.m) {
        R.modals.push({ k, title: st.m.title, items: st.m.items.slice(0, 6) });
        const idx = st.m.title === '試合前の作戦ボード' ? Math.max(0, st.m.items.findIndex(t => /試合開始/.test(t))) : 0;
        await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx);
      } else if (st.lv) {
        await p.evaluate(() => { const V = window.__lv; if (V && !V.done) window.__tmEval('lvStep')(V, 'game'); else if (V && V.done && !window.__lvFin) { window.__lvFin = 1; window.__tmEval('lvFinish')(V); } }); R.steps++;   // 版3：試合が終わったら「結果へ」のボタンと同じ lvFinish(V) を1回呼ぶ（印は window に置く。V には書かない）
      }
      await W(1000);
    }
    R.started = started; R.lvErr = await p.evaluate(() => window.__lvErr);
    await W(2000);
    // 日の終わりのあとに出るお知らせを閉じる（中身は記録しておく）
    for (let k = 0; k < 10; k++) { const m = await p.evaluate(() => { const sc = window.__game.stack.at(-1), m = sc && sc.modal; return m ? String(m.title || '') : null; }); if (!m) break; R.modals.push({ after: k, title: m }); await p.evaluate(() => window.__game.stack.at(-1).endModal(0)); await W(800); }
    R.after = await p.evaluate(SNAP);
    const a = R.after, b = R.before;
    R.liveNew = a.live.filter(x => !b.live.some(q => q.gid === x.gid)).map(x => x.gid);
    R.errs = H.errs.slice(0, 20); R.nErr = H.errs.length;
    if (!started || R.lvDone !== 1 || !R.liveNew.length) R.verdict = 'UNVERIFIED';
    else R.verdict = (a.tmp.length === 0 && a.hrFb.length === 0 && a.liveG.filter(x => R.liveNew.includes(x.gid)).every(x => x.ok) && R.nErr === 0) ? 'PASS' : 'FAIL';
    R.why = R.verdict === 'UNVERIFIED' ? `started=${started} lvDone=${R.lvDone} liveNew=${R.liveNew.length}` : `tmp=${a.tmp.length} hrFb=${a.hrFb.length} liveOk=${a.liveG.filter(x => x.ok).length}/${a.liveG.length} errs=${R.nErr}`;
  } catch (e) { R.verdict = 'UNVERIFIED'; R.why = 'tool error: ' + String(e && e.stack || e).slice(0, 600); R.errs = H.errs.slice(0, 20); }
  put(); console.log('F512_BR', R.html, R.verdict, R.why);
  await H.b.close();
})();
