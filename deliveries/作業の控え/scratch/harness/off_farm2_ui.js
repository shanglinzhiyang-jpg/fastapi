// 修正14：ブラウザ版（ゲームの HTML）の画面：記録・表彰の沢村賞とファームMVPのタップで選手カード、二軍タイトルの見出し、
// 選手カードの二軍成績（9タイル）・二軍の年度別、順位の「ファーム」の個人成績の上位。スクリーンショットを撮る
// node off_farm2_ui.js <html> <save.json（表彰のあと）> <out.json> <shotDir> [save2.json（翌年）]
const { boot } = require('./lib'); const fs = require('fs');
const [html, save, out, dir, save2] = process.argv.slice(2);
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, R[id].status, JSON.stringify(ev).slice(0, 1500)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); };
const st = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return JSON.stringify(j.state || j); };
async function open(f) { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(s => { const G = window.__game; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, st(f)); await B.p.waitForTimeout(1500); return B; }
const W = (B, ms) => B.p.waitForTimeout(ms || 700);
(async () => {
  const B = await open(save);
  // ---- 記録・表彰：NPBアワーズのいちばん上の沢村賞カード（この年は該当者なしなので、本物の投手で入れる：IDあり／IDなし〈古い年〉の両方） ----
  const tabs = await B.p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, A = N.H[N.H.length - 1], TB = ev('TABS');
    const sp = Object.entries(N.S.ps).filter(([id, a]) => N.L.players[id] && a[1] >= 15).sort((a, b) => b[1][2] - a[1][2])[0][0], p = N.L.players[sp];
    A.t['X:sawamura'] = `${ev('shortName')(p)}（${ev('TEAM')[p.team].short}）`; A.id = A.id || {}; A.id['X:sawamura'] = sp; window.__saw = sp;
    sc.tab = TB.findIndex(t => t.id === 'lead'); sc.sub.lead = 2; return { tab: sc.tab, tabId: sc.tabId, sp, name: A.t['X:sawamura'] }; });
  await W(B, 900); await B.p.screenshot({ path: `${dir}/fs_awards_top.png` });
  const clickCard = async (want) => B.p.evaluate(async (want) => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], PT = ev('PT'); sc.modal = null;
    const hits = (PT.hits || []).filter(h => h.y > 160 && h.w > 300 && h.h > 50 && h.h < 140).sort((a, b) => a.y - b.y); const h = hits[0]; if (!h) return { err: 'no hit', n: (PT.hits || []).length };
    h.fn(); await new Promise(r => setTimeout(r, 300)); const m = sc.modal; const p = m && (m.p || m.player); return { opened: !!m, kind: m && m.kind, pid: p && p.id, want, hitY: h.y }; }, want);
  const c1 = await clickCard(tabs.sp); await W(B); await B.p.screenshot({ path: `${dir}/fs_awards_card.png` });
  // IDのない古い年（名前と球団でさがす）
  const c2pre = await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, A = N.H[N.H.length - 1]; delete A.id['X:sawamura']; sc.modal = null; return true; }); await W(B, 600);
  await B.p.evaluate(() => { const ev = window.__tmEval, sc = window.__game.stack[window.__game.stack.length - 1]; sc.modal = null; sc.tab = ev('TABS').findIndex(t => t.id === 'home'); }); await W(B, 600);
  await B.p.evaluate(() => { const ev = window.__tmEval, sc = window.__game.stack[window.__game.stack.length - 1]; sc.tab = ev('TABS').findIndex(t => t.id === 'lead'); sc.sub.lead = 2; try { ev('ptResetScroll')(); } catch (e) { } const PT = ev('PT'); if (PT.scroll) for (const k of Object.keys(PT.scroll)) PT.scroll[k] = 0; }); await W(B, 1200); await B.p.screenshot({ path: `${dir}/fs_awards_top2.png` });
  const c2 = await B.p.evaluate(async (y0) => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], PT = ev('PT'); sc.modal = null;
    const h = (PT.hits || []).filter(h => h.w > 300 && h.h > 50 && h.h < 140 && Math.abs(h.y - y0) < 4)[0]; if (!h) return { err: 'no hit at same place', ys: (PT.hits || []).map(h => [Math.round(h.y), Math.round(h.h)]).slice(0, 20) };
    h.fn(); await new Promise(r => setTimeout(r, 300)); const m = sc.modal, p = m && (m.p || m.player); return { opened: !!m, kind: m && m.kind, pid: p && p.id, hitY: h.y }; }, c1.hitY);
  rec('FS-UI-SAWAMURA', tabs.tabId === 'lead' && c1.opened && c1.pid === tabs.sp && c2.opened && c2.pid === tabs.sp, { note: '記録 → 表彰・できごと → 表彰：NPBアワーズのいちばん上の沢村賞のカードをタップすると、その投手の選手カードが開く（表彰の記録の選手IDから。IDのない古い年は名前と球団でさがす）', award: tabs.name, withId: c1, withoutId: c2 });
  // ---- ファームMVP（表彰の画面のブロック）・二軍タイトルの見出し ----
  const fm = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, A = N.H[N.H.length - 1]; sc.modal = null;
    const bl = ev('awBlocks')(sc, N, N.S, A), i = bl.findIndex(b => b.t === 'sec' && b.title === 'ファーム'), tiles = bl[i + 1], heads = bl.filter(b => b.t === 'cards' && b.items && /二軍タイトル/.test(b.items[0].title)).map(b => b.items[0].title.replace(/^[▶▼] /, '')); /* 修正16〜：二軍タイトルはタブ */
    const res = []; for (const [k, t] of tiles.items.entries()) { sc.modal = null; if (t.on) t.on(); await new Promise(r => setTimeout(r, 200)); const m = sc.modal, p = m && (m.p || m.player); res.push({ lab: t.lab, val: t.val, opened: !!m, pid: p && p.id, want: A.id[['E', 'W'][k] + ':fmvp'] }); }
    sc.modal = null; const farmBl = [bl[i], bl[i + 1]]; bl.forEach((b, k) => { if (b.t === 'cards' && b.items && /二軍タイトル/.test(b.items[0].title)) farmBl.push(b); }); sc.rich('表彰（ファーム・二軍タイトル）', () => ({ blocks: farmBl })); return { res, heads }; });
  await W(B, 900); await B.p.screenshot({ path: `${dir}/fs_awards_farm.png` }); await B.p.mouse.move(195, 600); for (let i = 0; i < 2; i++) { await B.p.mouse.wheel(0, 400); await W(B, 250); } await W(B, 600); await B.p.screenshot({ path: `${dir}/fs_awards_titles.png` }); await B.p.evaluate(() => { const sc = window.__game.stack[window.__game.stack.length - 1]; sc.modal = null; });
  const fit = await B.p.evaluate(heads => { const ev = window.__tmEval, c = document.getElementById('game').getContext('2d'); return heads.map(t => ({ t, w: Math.round(ev('tw')(c, t, 16, true)) })); }, fm.heads);
  rec('FS-UI-FARMMVP', fm.res.length === 2 && fm.res.every(x => x.opened && x.pid === x.want) && fm.heads.length === 2 && fm.heads.every(t => /^\d+年 二軍タイトル（(イースタン|ウエスタン)）$/.test(t)) && fit.every(x => x.w < 330), { note: '表彰のファーム：イースタン・リーグMVP・ウエスタン・リーグMVP をタップすると、その選手の選手カード。二軍タイトルの見出しを「2004年 二軍タイトル（イースタン）」に短くした（スマートフォンのはば390pxで切れない。文字のはば）', mvp: fm.res, headings: fit });
  // ---- 選手カード：二軍成績（能力のページ）・二軍の年度別（年度別のページ） ----
  const pc = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, S = N.S; sc.modal = null;
    const id = Object.keys(S.farm).find(id => N.L.players[id] && N.L.players[id].pos !== 'P' && (S.farm[id].b || []).length >= 17 && S.farm[id].b[1] > 150 && N.L.players[id].team && (N.L.teams[N.L.players[id].team].fb || []).includes(id));
    ev('ptOpenCard')(sc, N, id)(); await new Promise(r => setTimeout(r, 300)); return { id, name: N.L.players[id].n, b: S.farm[id].b }; });
  await W(B, 900); await B.p.mouse.move(195, 600); for (let i = 0; i < 2; i++) { await B.p.mouse.wheel(0, 330); await W(B, 250); } await W(B, 600); await B.p.screenshot({ path: `${dir}/fs_card_farm.png` });
  await B.p.evaluate(() => { const sc = window.__game.stack[window.__game.stack.length - 1]; if (sc.modal) sc.modal.pg = 4; }); await W(B, 900);
  await B.p.mouse.move(195, 600); for (let i = 0; i < 6; i++) { await B.p.mouse.wheel(0, 500); await W(B, 250); } await W(B, 600); await B.p.screenshot({ path: `${dir}/fs_card_years.png` });
  const yrows = await B.p.evaluate(id => { const ev = window.__tmEval, N = window.__game.state.npb; return ev('fsYearRows')(N, N.L.players[id]).map(r => ({ y: r.y, t: r.t, G: r.a[0], now: !!r.now })); }, pc.id);
  rec('FS-UI-CARD', !!pc.id && yrows.length >= 1 && B.errs.length === 0, { note: '選手カード：能力のページの「2004年 二軍成績」（9タイル・見出しの右に二軍のリーグ）と、年度別のページの「二軍の年度別成績」（いまの年度別の表と同じ見せ方）。スクリーンショット fs_card_farm.png・fs_card_years.png', player: pc.name, farm: pc.b, yearRows: yrows, errors: B.errs.slice(0, 3) });
  // ---- 順位の「ファーム」 ----
  await B.p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.tab = ev('TABS').findIndex(t => t.id === 'stand'); sc.sub.stand = 2; });
  await W(B, 900); await B.p.screenshot({ path: `${dir}/fs_stand_top.png` });
  await B.p.mouse.move(195, 600); for (let i = 0; i < 4; i++) { await B.p.mouse.wheel(0, 500); await W(B, 250); } await W(B, 600); await B.p.screenshot({ path: `${dir}/fs_stand_leaders.png` });
  const st2 = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; const bl = ev('fsStandBlocks')(sc, N, N.S), L = bl.filter(b => b.t === 'leader'); const r0 = L[0].rows[0]; sc.modal = null; r0.on(); await new Promise(r => setTimeout(r, 300)); const m = sc.modal, p = m && (m.p || m.player); return { leaders: L.length, first: `${L[0].title} ${r0.n} ${r0.v}`, opened: !!m, pid: p && p.id }; });
  rec('FS-UI-STAND', st2.leaders === 24 && st2.opened && B.errs.length === 0, { note: '順位 → ファーム：二軍の順位の下に、イースタン・ウエスタンの個人成績の上位（12部門×2リーグ）と最近の二軍の試合。名前をタップで選手カード。スクリーンショット fs_stand_top.png・fs_stand_leaders.png', ...st2, errors: B.errs.slice(0, 3) });
  await B.b.close();
  // ---- 翌年のセーブ：二軍の年度別が2年 ----
  if (save2 && fs.existsSync(save2)) { const B2 = await open(save2);
    const r = await B2.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, S = N.S; const ps = Object.values(N.L.players).filter(p => p.pos !== 'P' && p.fxr && Object.keys(p.fxr).length && S.farm && S.farm[p.id] && (S.farm[p.id].b || [])[0] > 3);
      const p = ps.find(q => Object.keys(q.fxr).some(y => +y < S.y && q.fxr[y].b)); if (!p) return { none: true, y: S.y, n: ps.length }; ev('ptOpenCard')(sc, N, p.id)(); await new Promise(r => setTimeout(r, 300)); if (sc.modal) sc.modal.pg = 4; return { y: S.y, name: p.n, rows: ev('fsYearRows')(N, p).map(r => ({ y: r.y, t: r.t, G: r.a[0], now: !!r.now })) }; });
    await W(B2, 900); await B2.p.mouse.move(195, 600); for (let i = 0; i < 6; i++) { await B2.p.mouse.wheel(0, 500); await W(B2, 250); } await W(B2, 600); await B2.p.screenshot({ path: `${dir}/fs_card_years2.png` });
    rec('FS-UI-YEARS2', !r.none && r.rows.length >= 2 && r.rows.some(x => x.now) && B2.errs.length === 0, { note: '翌年（2005年）のセーブ：前の年の二軍の成績（シーズンの終わりに残したもの）と今季の二軍の成績が、年度別のページの「二軍の年度別成績」に並ぶ（通算の行つき）。スクリーンショット fs_card_years2.png', ...r, errors: B2.errs.slice(0, 3) }); await B2.b.close(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
