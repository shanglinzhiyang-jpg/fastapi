// 修正35・36・37をブラウザで確かめる（縦長の画面 390×844）
//  35：二軍のチーム成績の小さな箱（3列）の値が「…」で切れない
//  36：順位の「ファーム」の個人成績が、タップで開く・とじるタブになる
//  37：順位に「交流戦」のタブ（今季・昨季・ファームの右）。交流戦のチーム成績
// node stand_ui.js <new.html> <old.html> <out.json> <shotDir>
const fs = require('fs'), path = require('path');
const { boot, newMgrGame, days } = require('./lib');
const [fNew, fOld, outF, shotDir] = process.argv.slice(2);
fs.mkdirSync(shotDir, { recursive: true });
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1800)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hideTitle = p => p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
// 文字を描いた位置（画面の座標）を記録する。小さな箱の値（数字の字体）も記録する
const HOOK = `(function(){ if (window.__HOOKED) return; window.__HOOKED = 1; const _tx = tx, _tiles = RB.tiles;
  tx = function (c, s, x, y, o) { const R = window.__REC; if (R) { R.push({ s: String(s), x: x, y: y + PT.oy, size: o && o.size, num: !!(o && o.num) }); if (R.length > 4000) R.shift(); } const TL = window.__TL; if (TL && TL.cur && o && o.num && o.bold) TL.cur.drawn.push({ s: String(s), size: o.size }); return _tx.apply(this, arguments); };
  RB.tiles = function (c, b, x, y, w) { const TL = window.__TL; if (TL) { TL.cur = { vals: b.items.map(it => String(it.val)), cols: b.cols, vsize: b.vsize, drawn: [] }; TL.list.push(TL.cur); } try { return _tiles.apply(this, arguments); } finally { if (TL) TL.cur = null; } };
})()`;
const top = p => p.evaluate(() => { const G = window.__game; return G.stack[G.stack.length - 1]; });
async function rec(p, ms) { await p.evaluate(() => { window.__REC = []; }); await p.waitForTimeout(ms || 300); return p.evaluate(() => { const r = window.__REC; window.__REC = null; return r; }); }
const BUSY = []; async function clickAt(p, it) { const s = await p.evaluate(([x, y]) => { const PT = window.__tmEval('PT'), G = window.__game, sc = G.stack[G.stack.length - 1]; const b = sc.busy; return { cx: PT.left + x * PT.s, cy: (y + 8) * PT.s, H: PT.H, busy: b }; }, [it.x, it.y]); BUSY.push(s.busy); await p.mouse.click(s.cx, s.cy); return s; }
// 画面の中身のスクロールを、内容の y が画面の ty に来るように合わせる（いちばん大きいスクロールの区画）
async function scrollTo(p, contentY, ty) { await p.evaluate(([cy, ty]) => { const PT = window.__tmEval('PT'); const r = (PT.regions || []).slice().sort((a, b) => b.h - a.h)[0]; if (r) { PT.scroll[r.key] = Math.max(0, Math.min(r.max, cy - ty)); PT.vel[r.key] = 0; } }, [contentY, ty]); await p.waitForTimeout(500); await waitScroll(p); }
async function waitScroll(p) { for (let k = 0, last = null, same = 0; k < 40 && same < 3; k++) { const v = await p.evaluate(() => JSON.stringify(window.__tmEval('PT').scroll)); same = v === last ? same + 1 : 0; last = v; await p.waitForTimeout(80); } }
async function resetScroll(p) { await p.evaluate(() => { const PT = window.__tmEval('PT'); if (PT.scroll) for (const k of Object.keys(PT.scroll)) PT.scroll[k] = 0; }); await waitScroll(p); }
async function run(file, tag) {
  const { b, p, errs } = await boot(file, { seed: 11 });
  await hideTitle(p); await newMgrGame(p, { team: 'G' }); await p.waitForTimeout(5000);
  // 交流戦が半分くらい進むまで、ふつうに日を進める
  let st = null;
  for (let k = 0; k < 40; k++) { await days(p, 5); st = await p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, S = N && N.S; if (!S) return null; const R = ev('ilRange')(S), X = ev('ilZ')(S); const g = X ? Object.values(X.t).reduce((s, t) => s + t.w + t.l + t.d, 0) / 2 : 0; return { y: S.y, done: S.done, I: R && R.I, ilG: g, farm: Object.keys(S.farm || {}).length }; }); if (st && st.I && st.ilG >= st.I * 6 * 0.5) break; }
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1500);
  await p.evaluate(h => window.__tmEval(h), HOOK);
  // 日を進めると、お知らせのまど（info）が順番に待っている。遊ぶ人と同じように1つずつ閉じて、何も待っていない状態にする
  //（まどを閉じずに上から消すと、待っている処理が終わらず「処理中」が残り、タップが効かない）
  const settle = await p.evaluate(async () => { const G = window.__game; let closed = 0, quiet = 0, i = 0; for (; i < 200 && quiet < 4; i++) { const sc = G.stack[G.stack.length - 1]; if (sc.modal) { const m = sc.modal; if (typeof sc.closeModal === 'function') sc.closeModal(); else { sc.modal = null; if (m && typeof m.done === 'function') m.done(); if (m && typeof m.res === 'function') m.res(); if (m && typeof m.resolve === 'function') m.resolve(); } closed++; quiet = 0; } else if (sc.busy) quiet = 0; else quiet++; await new Promise(r => setTimeout(r, 250)); } const sc = G.stack[G.stack.length - 1]; return { closed, iters: i, busy: sc.busy, modal: sc.modal && sc.modal.kind }; });
  const out = { tag, st, settle };
  // ---- 37：順位のタブ ----
  await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.tab = ev('TABS').findIndex(t => t.id === 'stand'); sc.sub.stand = 0; }); await p.waitForTimeout(800); await resetScroll(p);
  let R1 = await rec(p, 400); const chipsDrawn = ['今季', '昨季', 'ファーム', '交流戦'].map(s => R1.find(r => r.s === s && r.y < 400) || null);
  out.chips = chipsDrawn.map(c => c && { s: c.s, x: Math.round(c.x), y: Math.round(c.y) });
  await p.screenshot({ path: path.join(shotDir, `${tag}_stand_tabs.png`) });
  if (chipsDrawn[3]) {
    await clickAt(p, chipsDrawn[3]); await p.waitForTimeout(900);
    out.afterIlTap = await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; return { stand: sc.sub.stand }; });
    const R2 = await rec(p, 400); const tnames = await p.evaluate(() => { const ev = window.__tmEval, TEAM = ev('TEAM'); return ev('TEAMS').map(t => [t.id, TEAM[t.id].short]); });
    out.ilShown = { sec: (R2.find(r => /年 交流戦$/.test(r.s)) || {}).s || null, teamsDrawn: tnames.filter(([, n]) => R2.some(r => r.s === n)).length, wl: (() => { const i0 = R2.findIndex(r => /年 交流戦$/.test(r.s)); const i1 = R2.findIndex((r, k) => k > i0 && /年 交流戦$/.test(r.s)); const F = R2.slice(i0, i1 > i0 ? i1 : undefined); return F.filter(r => /^\d+勝\d+敗(\d+分)?$/.test(r.s)).map(r => r.s).slice(0, 12); })() }; /* 1回分の絵（見出しから次の見出しまで）だけ */
    // ゲームの交流戦の順位（ilStandings）とくらべる
    out.ilWant = await p.evaluate(() => { const ev = window.__tmEval, N = window.__game.state.npb, S = N.S, TEAM = ev('TEAM'); const rows = ev('ilStandings')(N, S); const lt = ev('ilLeagueTotals')(N, S); return { rows: rows.map(r => ({ id: r.id, n: TEAM[r.id].short, rank: r.rank, w: r.w, l: r.l, d: r.d, rs: r.rs, ra: r.ra })), lt }; });
    await p.screenshot({ path: path.join(shotDir, `${tag}_il_top.png`) });
    { const t0 = R2.find(r => r.s === '交流戦のチーム成績'); await scrollTo(p, t0 ? t0.y : 1100, 120); }
    const R3 = await rec(p, 400); out.ilLower = { table: R3.some(r => r.s === '交流戦のチーム成績'), sepa: R3.some(r => r.s === 'セ・パ対抗'), cells: R3.filter(r => /^[+-]?\d+$|^\d+-\d+$|^[+-]?\.\d{3}$|^[+-]\d\.\d{3}$/.test(r.s)).length, cut: R3.filter(r => /…$/.test(r.s)).map(r => r.s).slice(0, 10) };
    await p.screenshot({ path: path.join(shotDir, `${tag}_il_table.png`) });
  }
  // ---- 36：順位の「ファーム」 ----
  await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.sub.stand = 2; }); await p.waitForTimeout(600); await resetScroll(p);
  out.farm = [];
  let R4 = await rec(p, 300); let head = R4.find(r => /^[▶▼]? ?イースタン・リーグの個人成績$/.test(r.s));
  if (head) { await scrollTo(p, head.y, 400); R4 = await rec(p, 300); head = R4.find(r => /^[▶▼]? ?イースタン・リーグの個人成績$/.test(r.s) && r.y > 150 && r.y < 750); }
  if (head && !/^[▶▼]/.test(head.s)) head = null; /* 前の版は見出し（タブではない） */
  out.farmHeads = R4.filter(r => /個人成績/.test(r.s)).map(r => ({ s: r.s, y: Math.round(r.y) }));
  out.leadersClosed = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; return ev('fsStandBlocks')(sc, N, N.S).filter(b => b.t === 'leader').length; });
  await p.screenshot({ path: path.join(shotDir, `${tag}_farm_closed.png`) });
  if (head) {
    await clickAt(p, head); await p.waitForTimeout(700);
    out.leadersOpen = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; const bl = ev('fsStandBlocks')(sc, N, N.S); return { leaders: bl.filter(b => b.t === 'leader').length, heads: bl.filter(b => b.t === 'cards' && b.items[0] && /個人成績/.test(b.items[0].title)).map(b => b.items[0].title) }; });
    const R5 = await rec(p, 400); out.openDrawn = { titles: ['打率', '本塁打', '打点', '防御率'].filter(s => R5.some(r => r.s === s)), head: (R5.find(r => /イースタン・リーグの個人成績$/.test(r.s)) || {}).s };
    await p.screenshot({ path: path.join(shotDir, `${tag}_farm_open.png`) });
    // 開いた個人成績の名前をタップすると選手カード（前からの動き）
    out.cardFromLeader = await p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; const L = ev('fsStandBlocks')(sc, N, N.S).filter(b => b.t === 'leader'); const r0 = L[0] && L[0].rows[0]; if (!r0) return null; sc.modal = null; r0.on(); await new Promise(r => setTimeout(r, 300)); const m = sc.modal; const pl = m && (m.p || m.player); return { opened: !!m, id: pl && pl.id }; });
    await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; if (sc.modal) sc.endModal(-1); }); await p.waitForTimeout(500); await waitScroll(p); /* 選手カードは「とじる」と同じように閉じる */
    const R6 = await rec(p, 400); const head2 = R6.find(r => /^▼ イースタン・リーグの個人成績$/.test(r.s) && r.y > 120 && r.y < 780);
    if (head2) { await clickAt(p, head2); await p.waitForTimeout(700); }
    out.leadersClosedAgain = await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; return ev('fsStandBlocks')(sc, N, N.S).filter(b => b.t === 'leader').length; });
  }
  // ---- 35：二軍のチーム成績（自分の球団・ほかの球団） ----
  out.tiles = [];
  for (const tid of ['G', 'S', 'L', 'H', 'T', 'D']) {
    await p.evaluate(tid => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; sc.modal = null; window.__TL = { list: [] }; ev('fsTeamOpen')(sc, N, tid); }, tid);
    await p.waitForTimeout(700);
    const TL = await p.evaluate(() => { const r = window.__TL; window.__TL = null; return r.list.filter(x => x.cols === 3 && x.vsize === 17).slice(0, 8); });
    const seen = {}; for (const t of TL) for (let i = 0; i < t.vals.length && i < t.drawn.length; i++) seen[t.vals[i]] = t.drawn[i];
    out.tiles.push({ tid, n: Object.keys(seen).length, cut: Object.entries(seen).filter(([v, d]) => d.s !== v).map(([v, d]) => ({ v, drawn: d.s, size: d.size })), wl: Object.entries(seen).filter(([v]) => /勝/.test(v)).map(([v, d]) => ({ v, drawn: d.s, size: d.size })).slice(0, 4) });
    if (tid === 'G') await p.screenshot({ path: path.join(shotDir, `${tag}_farm_team_G.png`) });
    await p.evaluate(() => { const G = window.__game; if (G.stack.length > 1) G.stack.pop(); }); await p.waitForTimeout(300);
  }
  out.busyAtTap = BUSY.slice(); BUSY.length = 0;
  out.errs = errs.slice(0, 5);
  await b.close().catch(() => { });
  return out;
}
(async () => {
  const N = await run(fNew, 'new'); fs.writeFileSync(outF.replace(/\.json$/, '.new.json'), JSON.stringify(N, null, 1));
  const O = await run(fOld, 'old'); fs.writeFileSync(outF.replace(/\.json$/, '.old.json'), JSON.stringify(O, null, 1));
  const W = N.ilWant || { rows: [] };
  const wlWant = W.rows.map(r => `${r.w}勝${r.l}敗${r.d ? r.d + '分' : ''}`);
  T('IL-01', '順位のタブが「今季・昨季・ファーム・交流戦」の4つ（交流戦はファームの右）。前の版は3つ', N.chips.every(Boolean) && N.chips[3].x > N.chips[2].x && Math.abs(N.chips[3].y - N.chips[2].y) < 4 && !O.chips[3], { new: N.chips, old: O.chips, season: N.st });
  T('IL-02', '「交流戦」をタップすると交流戦の順位：12球団が、ゲームの交流戦の順位（ilStandings）の順・勝敗のとおりに出る', N.afterIlTap && N.afterIlTap.stand === 3 && N.ilShown.teamsDrawn === 12 && JSON.stringify(N.ilShown.wl.slice(0, 12)) === JSON.stringify(wlWant) && W.rows.reduce((s, r) => s + r.w, 0) === W.rows.reduce((s, r) => s + r.l, 0) && N.st.ilG > 0,
    { sec: N.ilShown && N.ilShown.sec, drawn: N.ilShown && N.ilShown.wl.slice(0, 12), want: wlWant, ilGames: N.st.ilG, I: N.st.I });
  T('IL-03', '交流戦のチーム成績の表（得点・失点・差・本拠地・ビジター・TQB）とセ・パ対抗が出る。切れた文字がない', N.ilLower && N.ilLower.table && N.ilLower.sepa && N.ilLower.cells >= 24 && !N.ilLower.cut.length, { ...N.ilLower, lt: W.lt });
  T('FL-01', '順位の「ファーム」の個人成績は、はじめはとじたタブ（「▶ イースタン・リーグの個人成績」「タップで成績を見る」）。前の版はタブではなく、すぐ全部出ていた', N.leadersClosed === 0 && N.farmHeads.some(h => /^▶ イースタン/.test(h.s)) && N.farmHeads.some(h => /^▶ ウエスタン/.test(h.s)) && O.leadersClosed === 24, { newHeads: N.farmHeads, oldHeads: O.farmHeads, oldLeaders: O.leadersClosed });
  T('FL-02', 'タブをタップすると開き（▼・イースタンの12部門）、選手の名前のタップで選手カード。もう1回タップするととじる', N.leadersOpen && N.leadersOpen.leaders === 12 && N.openDrawn.titles.length >= 2 && N.cardFromLeader && N.cardFromLeader.opened && N.leadersClosedAgain === 0, { open: N.leadersOpen, drawn: N.openDrawn, card: N.cardFromLeader, closedAgain: N.leadersClosedAgain });
  const nCut = N.tiles.reduce((s, t) => s + t.cut.length, 0), oCut = O.tiles.reduce((s, t) => s + t.cut.length, 0);
  T('TL-01', '二軍のチーム成績（6球団）の小さな箱の値が「…」で切れない（勝敗・本拠地・ビジター・対戦成績など）。前の版は切れていた', nCut === 0 && N.tiles.every(t => t.n >= 20) && oCut > 0, { newCut: nCut, oldCut: oCut, newSample: N.tiles[0].wl, oldSample: O.tiles[0].cut.slice(0, 4), counts: N.tiles.map(t => t.n) });
  T('ERR', 'ブラウザのエラーがない（新しい版）', !N.errs.length, { new: N.errs, old: O.errs });
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
})().catch(e => { console.error(e); T('CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
