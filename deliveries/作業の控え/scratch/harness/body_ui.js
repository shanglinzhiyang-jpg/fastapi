// 体の記録（BODY 1.0）をブラウザで確かめる：選手カードの「体調」のページ（横長の画面・縦長の画面）・コンディション管理の「体調・部位」のタブ
// node body_ui.js <built.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [file, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 700)); };
(async () => {
  const { b, p, errs } = await boot(file);
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(5000);
  await days(p, 24); await p.waitForTimeout(800);
  const st = await p.evaluate(() => { const N = window.__tmEval('CUR_N'), B = N.bd; return { done: N.S.done, pg: window.__tmEval('PT_PG'), cp: window.__tmEval('CARD_PAGES'), bd: !!B, recs: B ? Object.keys(B.P).length : 0, ev: B ? B.ev.length : 0 }; });
  T('UI-01', '選手カードのページに「体調」が足される（横長の画面：7ページ→8ページ、縦長の画面：8ページ→9ページ。ほかのページはそのまま）', st.pg.length === 9 && st.pg[8] === '体調' && st.pg.slice(0, 8).join() === '能力,詳細1,詳細2,詳細3,年度別,コース,経歴,指標' && st.cp.length === 8 && st.cp[7] === '体調' && st.cp.slice(0, 7).join() === '能力,詳細1,詳細2,詳細3,年度別,コース,経歴' && st.bd && st.recs > 100 && st.done > 20, st);
  const openCard = async (id, pg, ys, scroll) => p.evaluate(([id, pg, ys, scroll]) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const N = window.__tmEval('CUR_N'); const q = N.L.players[id]; sc.card(q); const m = sc.modal; if (m) { m.pg = pg; m.ys = ys || 0; } const PT = window.__tmEval('PT'); PT.scroll['m:card:' + pg] = scroll || 0; return !!m; }, [id, pg, ys, scroll]);
  const modal = () => p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc.modal; return m ? { kind: m.kind, pg: m.pg, ys: m.ys, ymax: m._ymax, sub: (m.rects || []).filter(r => r.ys != null).length, rects: (m.rects || []).filter(r => r.ys != null).map(r => ({ x: r.x, y: r.y, w: r.w, h: r.h, ys: r.ys })) } : null; });
  const ids = await p.evaluate(() => { const N = window.__tmEval('CUR_N'), T = N.L.teams.G, P = id => N.L.players[id]; const c = T.bat.find(id => P(id).pos === 'C'), sp = T.pit.find(id => P(id).role === 'SP' && (N.S.ps[id] || [])[0]); const ss = T.bat.find(id => P(id).pos === 'SS'); return { c, sp, ss }; });
  // ================= 横長の画面（960×540：ゲームのふつうの画面） =================
  const pt0 = await p.evaluate(() => !!window.__tmEval('ptWantN')(window.__tmEval('CUR_N')));
  const e0 = errs.length; const subs = [];
  for (let ys = 0; ys < 4; ys++) { await openCard(ids.c, 7, ys); await p.waitForTimeout(500); await p.screenshot({ path: path.join(shotDir, `yoko_catcher_${ys}.png`) }); subs.push(await modal()); }
  const today = await p.evaluate(id => { const N = window.__tmEval('CUR_N'), x = window.__tmEval('bdPlayer')(N, id, {}), top = window.__tmEval('tmNowDay')(N); return { day: x.day, screen: window.__tmEval('tmDayLabel')(top), score: x.condition.score, d0: x.recentDays[0] && [x.recentDays[0].day, x.recentDays[0].condition] }; }, ids.c);
  T('UI-02', '横長の画面：捕手の選手カードの「体調」のページ（8ページ目）に、中の4つ（体調・部位／最近の体調／出場の負荷／故障の記録）が出る。いまの日付はゲームの画面の日付で、最近の体調のいちばん新しい日と同じ日・同じ体調（表示のエラーなし）', !pt0 && errs.length === e0 && subs.every((m, i) => m && m.kind === 'card' && m.pg === 7 && m.ys === i && m.ymax === 3 && m.sub === 4) && today.day === today.screen && today.d0 && today.d0[0] === today.day && today.d0[1] === today.score, { portrait: pt0, subs: subs.map(m => m && { pg: m.pg, ys: m.ys, ymax: m.ymax, sub: m.sub }), today, errs: errs.slice(e0, e0 + 3) });
  // キー：←→でページ、体調のページでは↑↓で中の4つ
  const key = async k => { await p.keyboard.press(k); await p.waitForTimeout(160); return modal(); };
  await openCard(ids.c, 6, 0); await p.waitForTimeout(300);
  const k1 = await key('ArrowRight'), k2 = await key('ArrowDown'), k3 = await key('ArrowDown'), k4 = await key('ArrowUp'), k5 = await key('ArrowUp'), k6 = await key('ArrowUp'), k7 = await key('ArrowRight'), k8 = await key('ArrowLeft'), k9 = await key('ArrowLeft');
  const ks = [k1, k2, k3, k4, k5, k6, k7, k8, k9].map(m => m && [m.pg, m.ys]);
  const kOk = JSON.stringify(ks) === JSON.stringify([[7, 0], [7, 1], [7, 2], [7, 1], [7, 0], [7, 3], [0, 0], [7, 0], [6, 0]]);
  // タップ：中の切りかえのボタン（ゲームの画面は640×360を拡大して表示）
  await openCard(ids.c, 7, 0); await p.waitForTimeout(400); const m0 = await modal();
  const cv = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  let tap = null; if (m0 && m0.rects.length === 4) { const r = m0.rects.find(q => q.ys === 2), sx = cv.w / 640, sy = cv.h / 360; await p.mouse.click(cv.x + (r.x + r.w / 2) * sx, cv.y + (r.y + r.h / 2) * sy); await p.waitForTimeout(400); tap = await modal(); }
  await p.screenshot({ path: path.join(shotDir, 'yoko_catcher_tap2.png') });
  T('UI-03', '横長の画面の操作：←→で8ページを順に切りかえ（経歴→体調→能力→体調→経歴）、体調のページでは↑↓で中の4つを切りかえ（回る）、中のボタンのタップでも切りかわる', kOk && tap && tap.pg === 7 && tap.ys === 2, { keys: ks, tap: tap && [tap.pg, tap.ys], canvas: cv });
  // 先発投手
  const e1 = errs.length;
  for (let ys = 0; ys < 4; ys += 2) { await openCard(ids.sp, 7, ys); await p.waitForTimeout(500); await p.screenshot({ path: path.join(shotDir, `yoko_pitcher_${ys}.png`) }); }
  const bp = await p.evaluate(id => { const N = window.__tmEval('CUR_N'), x = window.__tmEval('bdPlayer')(N, id, {}); return { name: x.name, cond: x.condition, top: x.topPart, fat: x.fatigue, form: x.form, games: x.recentGames.slice(0, 3) }; }, ids.sp);
  T('UI-04', '先発投手の「体調」のページ：投げる腕の肩がいちばん負担が大きく、登板間隔・球数（ゲームの台帳）が出る。投手の調子は「ゲームにない」と出す（表示のエラーなし）', errs.length === e1 && bp.fat && bp.fat.kind === 'pitcher' && bp.form === null && bp.games.length && bp.games.every(g => /^肩/.test(g.topPart)), bp);
  // ほかのページ（横長）
  const e2 = errs.length;
  for (let pg = 0; pg < 7; pg++) { await openCard(ids.ss, pg, 0); await p.waitForTimeout(220); }
  await openCard(ids.ss, 0, 0); await p.waitForTimeout(400); await p.screenshot({ path: path.join(shotDir, 'yoko_page0_tabs.png') });
  await openCard(ids.ss, 4, 0); await p.waitForTimeout(400); const y4 = await key('ArrowUp'); await p.screenshot({ path: path.join(shotDir, 'yoko_page4_years.png') });
  const tabs = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc.modal, c = document.createElement('canvas').getContext('2d'), tw = window.__tmEval('tw'), L = window.__tmEval('CARD_PAGES'); const r = (m.rects || []).filter(q => q.pg != null && q.ys == null); return { n: r.length, fit: r.map((q, i) => [L[i], q.w, Math.ceil(tw(c, L[i], 11, true))]), right: r.length ? r[r.length - 1].x + r[r.length - 1].w : 0 }; });
  T('UI-05', '横長の画面：ほかの7ページ（能力〜経歴）もそのまま出て、年度別の↑↓（さかのぼる）もそのまま。8つのページのボタンの名前が切れない（名前の長さに合わせた幅・右はしは元と同じ）（表示のエラーなし）', errs.length === e2 && y4 && y4.pg === 4 && tabs.n === 8 && tabs.fit.every(([l, w, t]) => w - 8 >= t) && Math.abs(tabs.right - 588) <= 1, { errs: errs.slice(e2, e2 + 3), years: y4 && [y4.pg, y4.ys, y4.ymax], tabs });
  // ================= コンディション管理センター =================
  const e3 = errs.length;
  const cp = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const N = window.__tmEval('CUR_N'); const page = window.__tmEval('tmPageCondition')(N); window.__tmEval('tmOpen')(sc, 'コンディション管理', page, '疲労・休養・故障と復帰'); const m = sc.modal, i = page.tabs.findIndex(t => t.label === '体調・部位'); if (m && m.stack) { const E = m.stack[m.stack.length - 1]; E.st = E.st || {}; E.st.tab = i; } const tb = page.tabs[i], my = window.__tmEval('tmMyTeam')(N), TT = N.L.teams[my]; return { labels: page.tabs.map(t => t.label), i, roster: TT.bat.length + TT.pit.length, rows: tb ? tb.blocks[1].rows.length : 0, inj: tb ? tb.blocks[3].rows.length : 0, first: tb ? tb.blocks[1].rows.slice(0, 3).map(r => r.c.map(c => typeof c === 'object' ? c.s : c)) : null }; });
  await p.waitForTimeout(800); await p.screenshot({ path: path.join(shotDir, 'condition_body_tab.png') });
  T('UI-06', 'コンディション管理に「体調・部位」のタブが足され（野手・故障・復帰のタブはそのまま）、一軍の選手全員の体調・負担の大きい部位・蓄積・故障歴と、今季の故障の記録が出る', errs.length === e3 && cp.labels.join() === '野手,故障・復帰,体調・部位' && cp.rows === cp.roster && cp.rows >= 25, cp);
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], m = sc.modal; if (m && m.stack) m.stack[m.stack.length - 1].st.tab = 0; }); await p.waitForTimeout(600); await p.screenshot({ path: path.join(shotDir, 'condition_fielders_tab.png') });
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; });
  // ================= 縦長の画面（390×844） =================
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1200);
  const pt1 = await p.evaluate(() => !!window.__tmEval('ptWantN')(window.__tmEval('CUR_N')));
  const e4 = errs.length;
  await openCard(ids.c, 8, 0, 0); await p.waitForTimeout(700); await p.screenshot({ path: path.join(shotDir, 'tate_catcher_top.png') });
  await openCard(ids.c, 8, 0, 640); await p.waitForTimeout(700); await p.screenshot({ path: path.join(shotDir, 'tate_catcher_parts.png') });
  await openCard(ids.c, 8, 0, 1500); await p.waitForTimeout(700); await p.screenshot({ path: path.join(shotDir, 'tate_catcher_days.png') });
  await openCard(ids.sp, 8, 0, 0); await p.waitForTimeout(700); await p.screenshot({ path: path.join(shotDir, 'tate_pitcher_top.png') });
  const blk = await p.evaluate(id => { const N = window.__tmEval('CUR_N'), bl = window.__tmEval('bdCardBlocks')(N, id); return { n: bl.length, secs: bl.filter(x => x.t === 'sec').map(x => x.title), bars: (bl.find(x => x.t === 'bars') || { items: [] }).items.map(x => [x.lab, x.v, x.txt]), days: (bl.filter(x => x.t === 'table')[1] || { rows: [] }).rows.length }; }, ids.c);
  T('UI-07', '縦長の画面：選手カードの「体調」のページ（9ページ目）に、体調・部位ごとの状態（10部位）・最近の体調・最近の出場と部位の負荷・故障の記録が出る（表示のエラーなし）', pt1 && errs.length === e4 && blk.secs.join() === '体調,部位ごとの状態,最近の体調,最近の出場と部位の負荷,故障の記録' && blk.bars.length === 10 && blk.days >= 5, { portrait: pt1, ...blk });
  const e5 = errs.length;
  for (let pg = 0; pg < 8; pg++) { await openCard(ids.ss, pg, 0, 0); await p.waitForTimeout(250); }
  await openCard(ids.ss, 0, 0, 0); await p.waitForTimeout(500); await p.screenshot({ path: path.join(shotDir, 'tate_page0_chips.png') });
  T('UI-08', '縦長の画面：ほかの8ページ（能力〜指標）もそのまま出る（表示のエラーなし）', errs.length === e5, { errs: errs.slice(e5, e5 + 3) });
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; });
  await p.setViewportSize({ width: 960, height: 540 }); await p.waitForTimeout(600);
  // ---- 日を進めても止まらない（記録が増える） ----
  const before = await p.evaluate(() => { const N = window.__tmEval('CUR_N'); return { runs: N.bd.runs, done: N.S.done }; });
  await days(p, 6); const after = await p.evaluate(() => { const N = window.__tmEval('CUR_N'); return { runs: N.bd.runs, done: N.S.done }; });
  T('UI-09', '日を進めると、体の記録も1日ずつ増える（止まらない）', after.runs === before.runs + 6 && after.done > before.done, { before, after });
  T('UI-ERR', 'ページのエラー・コンソールのエラーがない', !errs.length, errs.slice(0, 10));
  fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
