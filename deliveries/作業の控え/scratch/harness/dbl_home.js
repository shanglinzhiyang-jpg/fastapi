// 修正33：予備日の振替試合を押す前のホームの画面（日付・ボタン）と、押したあとの結果のまどを写真で確かめる（縦長の画面・試合采配しない）
// node dbl_home.js <html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2); fs.mkdirSync(shotDir, { recursive: true });
const SCH = `(function(){ const N = CUR_N, S = N.S, tid = N.mgr.team, L = scList(N, S, tid), k = g => g.D.m * 100 + g.D.d; let chrono = true; for (let i = 1; i < L.length; i++) if (k(L[i]) < k(L[i - 1])) chrono = false;
  const nx = L.find(g => !g.e && !g.ppd), fx = dhMyFreeDue(N, S), mkL = L.filter(g => g.rsv || (g.e && g.e.rd)).map(g => ({ r: g.r, D: g.D.m + '/' + g.D.d, o: g.o, e: g.e ? g.e.s.join('-') : null, rd: g.e ? g.e.rd || null : null, mk: g.mk || 0, fq: g.fq || 0 }));
  const lines = scLines(N), opp = nx ? nx.o : null, rem = opp ? L.filter(g => g.o === opp && !g.e && !g.ppd).length : null;
  return { n: L.length, chrono, nx: nx && { D: nx.D.m + '/' + nx.D.d, wd: nx.wd, o: nx.o, home: nx.home, mk: nx.mk || 0, fq: nx.fq || 0 }, due: fx && { D: fx.D.m + '/' + fx.D.d, o: fx.h === tid ? fx.a : fx.h }, makeups: mkL, remVsNext: rem, lines }; })()`;
(async () => {
  const { b, p, errs } = await boot(file, { seed: 7 });
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await p.setViewportSize({ width: 390, height: 844 }); await newMgrGame(p, { team: 'C' }); await p.waitForTimeout(5000);
  // 画面に描いた文字を記録する（ホームの日付・ボタンの文字）
  await p.evaluate(() => window.__tmEval(`(function(){ const _tx = tx; tx = function (c, s, x, y, o) { if (window.__TXL) window.__TXL.push(String(s)); return _tx.apply(this, arguments); }; })()`));
  const r = await p.evaluate(async () => {
    const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; N.mgr.liveOff = true; sc.say = () => { };
    sc.info = function () { return Promise.resolve(0); }; sc.pick = function (t, it, o) { return Promise.resolve(o && o.idx != null ? o.idx : 0); };
    let k = 0; for (; k < 200; k++) { sc.modal = null; sc.queue.length = 0; G.morningNotes = []; const S = N.S; if (S && S.done >= S.N) break; if (S && ev('dhMyFreeDue')(N, S)) break; await ev('soloNext')(sc, G, N, 1, false); }
    delete sc.info; delete sc.pick; sc.modal = null; sc.queue.length = 0;
    const S = N.S, fx = ev('dhMyFreeDue')(N, S), fab = ev('kmFabText')(G, N);
    return { k, free: fx && { o: fx.h === N.mgr.team ? fx.a : fx.h, date: `${fx.D.m}/${fx.D.d}` }, fab, today: ev('tmDayLabel')(ev('tmNowDay')(N)), nextRoundDate: (() => { const D = ev('rdMD')(S, S.done); return `${D.m}/${D.d}`; })(), lastGame: (() => { const L = S.log.filter(e => e.k === 'R'); const e = L[L.length - 1]; return e && ev('gDate')(e); })() };
  });
  await p.waitForTimeout(800);
  await p.evaluate(() => { window.__TXL = []; }); await p.waitForTimeout(300); const txt = await p.evaluate(() => { const a = [...new Set(window.__TXL)]; window.__TXL = null; return a; });
  await p.screenshot({ path: path.join(shotDir, 'home_before_makeup.png') });
  // 写真のボタンが「すすめています…」のとき：画面の「処理中」の数（sc.busy）を記録し、0にしてもう1枚撮る（試験が進める処理を直接呼んだときに数が残るかを確かめる）
  const busy0 = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; const b = sc.busy; sc.busy = 0; return b; }); await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(shotDir, 'home_before_makeup_busy0.png') });
  const sch0 = await p.evaluate(s => window.__tmEval(s), SCH);
  const shotSched = async (nm) => { await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__schP = window.__tmEval('scPage')(sc, window.__tmEval('CUR_N')); }); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(shotDir, nm + '_top.png') }); await p.mouse.move(195, 500); for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 250); await p.waitForTimeout(120); } await p.waitForTimeout(700); await p.screenshot({ path: path.join(shotDir, nm + '_day.png') }); await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.queue.length = 0; }); await p.waitForTimeout(400); };
  await shotSched('sched_before_makeup');
  // 押す（ゲームのボタンと同じ処理）
  const after = await p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; const L0 = N.S.log.filter(e => e.k === 'R').length; await ev('soloNext')(sc, G, N, 1, false); const got = N.S.log.filter(e => e.k === 'R').slice(L0); return { n: got.length, d: got.map(e => ev('gDate')(e)), mk: got.map(e => e.rd ? 1 : 0), queue: sc.queue.map(q => q.title), fab2: ev('kmFabText')(G, N), today2: ev('tmDayLabel')(ev('tmNowDay')(N)) }; });
  // 押したあと、ゲームが出す結果のまど（キューの先頭）をそのまま表示させる
  await p.waitForTimeout(2500); await p.screenshot({ path: path.join(shotDir, 'after_makeup_press.png') });
  const sch1 = await p.evaluate(s => window.__tmEval(s), SCH);
  const modal = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc.modal; return m ? { kind: m.kind, title: m.title, km: !!m.km, n: m.km ? m.km.games.length : null } : null; });
  await shotSched('sched_after_makeup');
  const out = { ...r, busyBeforeShot: busy0, sch0, sch1, homeTexts: txt.filter(s => /月|日|試合|次|行う/.test(s)).slice(0, 40), after, modal, errs: errs.slice(0, 3) };
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 3000));
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
