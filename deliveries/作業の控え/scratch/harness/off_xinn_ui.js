// 修正20：ブラウザ版の画面。球場・リーグ設定に「延長戦のイニング数」→ 12〜18回を選ぶ → 設定中の表示。15回にして試合 → 延長13回以降の試合のスコア（前の試合のカード）
// node off_xinn_ui.js <html> <save.json> <out.json> <shotDir>
const { boot } = require('./lib'); const fs = require('fs');
const [html, save, out, dir] = process.argv.slice(2);
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, R[id].status, JSON.stringify(ev).slice(0, 1500)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); };
const stJ = (() => { const j = JSON.parse(fs.readFileSync(save, 'utf8')); return JSON.stringify(j.state || j); })();
(async () => {
  const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 }); const W = ms => B.p.waitForTimeout(ms || 800);
  await B.p.evaluate(s => { const G = window.__game, ev = window.__tmEval; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; ev('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, stJ); await W(1500);
  // 本物の画面：球場・リーグ設定（いちばん下まで）と、延長戦のイニング数の選ぶ画面
  await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], ev = window.__tmEval; sc.act(() => ev('npbStadiumMenu')(sc, G, G.state.npb)); }); await W(1200);
  await B.p.mouse.move(195, 600); for (let i = 0; i < 6; i++) { await B.p.mouse.wheel(0, 500); await W(200); } await W(700); await B.p.screenshot({ path: `${dir}/xi_menu.png` });
  await B.b.close();
  const B2 = await boot(html, { seed: 7 }); await B2.p.setViewportSize({ width: 390, height: 844 }); const W2 = ms => B2.p.waitForTimeout(ms || 800);
  await B2.p.evaluate(s => { const G = window.__game, ev = window.__tmEval; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; ev('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, stJ); await W2(1200);
  // 選ぶ流れ（選択を横取り）：球場・リーグ設定 → 延長戦のイニング数 → 15回 → 戻る
  const f = await B2.p.evaluate(async () => { const G = window.__game, sc = G.stack[G.stack.length - 1], ev = window.__tmEval, N = G.state.npb, log = [], q = ['延長戦のイニング数', '15回', null]; const p0 = sc.pick, i0 = sc.info;
    sc.pick = async (t, items) => { log.push([t, items.map(x => x.label + (x.right ? `｜${x.right}` : ''))]); const w = q.shift(); return w == null ? -1 : items.findIndex(x => x.label === w); }; sc.info = async (t, s) => { log.push(['info', t, [].concat(s).join('｜')]); };
    const before = ev('xInnLabel')(N); await ev('npbStadiumMenu')(sc, G, N); sc.pick = p0; sc.info = i0; return { before, after: N.cfg.xinn, label: ev('xInnLabel')(N), log }; });
  const menu = f.log[0] ? f.log[0][1] : [], sub = f.log[1] ? f.log[1][1] : [], again = f.log.filter(x => x[0] === '球場・リーグ設定').pop();
  rec('XI-UI-MENU', f.before === '12回（既定）' && menu.some(s => s.startsWith('延長戦のイニング数｜12回（既定）')) && sub.length === 7 && /^12回（既定）/.test(sub[0]) && /^18回/.test(sub[6]) && f.after === 15 && again && again[1].some(s => s === '延長戦のイニング数｜15回'),
    { note: 'ブラウザ版：球場・リーグ設定のいちばん下に「延長戦のイニング数　12回（既定）」→ 12回（既定）〜18回の7つ → 15回 → 設定（N.cfg.xinn）が15・一覧の表示も「15回」', menuLast: menu.slice(-3), choices: sub, info: f.log.find(x => x[0] === 'info'), after: f.after, label: f.label });
  await B2.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.act(() => window.__tmEval('xInnMenu')(sc, G.state.npb)); }); await W2(1100); await B2.p.screenshot({ path: `${dir}/xi_pick.png` });
  await B2.b.close();
  // 15回で自分の球団の試合（ゲームの試合の関数）→ 13回以降まで続いた試合をホームの「前の試合」に
  const B3 = await boot(html, { seed: 7 }); await B3.p.setViewportSize({ width: 390, height: 844 }); const W3 = ms => B3.p.waitForTimeout(ms || 800);
  const g = await B3.p.evaluate(s => { const G = window.__game, ev = window.__tmEval; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; ev('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const N = G.state.npb, S = N.S, my = N.mgr.team; ev('xInnSet')(N, 15); const opp = ev('TEAMS').map(t => t.id).filter(t => t !== my && ev('TEAM')[t].lg === ev('TEAM')[my].lg); let found = null, tries = 0, mx = 0, errs = [];
    for (; tries < 1500 && !found; tries++) { const o = opp[tries % opp.length], h = tries % 2 ? my : o, a = h === my ? o : my; const n0 = S.log.length; try { const res = ev('playGame')(N, S, h, a, 'R', S.curMd || 40, 5000 + tries, { notes: [], toasts: [], games: [], farm: [] }); mx = Math.max(mx, res.inn); if (res.inn >= 14) { const e = S.log.slice(n0).find(x => x && x.k === 'R'); found = { inn: res.inn, s: [res.hs, res.as], ls: res.ls.map(x => x.join(' ')), log: e ? { inn: e.inn, s: e.s, ls: e.ls && e.ls.map(x => x.length) } : null }; } } catch (e) { errs.push(String(e).slice(0, 160)); if (errs.length > 3) break; } }
    const Z = N.mgr.scen; if (Z && Z.setup) ev('k15Finalize')(N, Z, 'normal', null); const sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.tab = ev('TABS').findIndex(t => t.id === 'games'); return { found, tries, mx, errs }; }, stJ); await W3(1500);
  await B3.p.mouse.move(195, 600); let shot = 0; for (let i = 0; i < 4 && g.found; i++) { await B3.p.screenshot({ path: `${dir}/xi_games_${i}.png` }); shot++; await B3.p.mouse.wheel(0, 420); await W3(500); }
  rec('XI-UI-GAME', !!g.found && g.found.inn >= 14 && g.found.inn <= 15 && g.found.ls.every(x => x.split(' ').length >= 14) && !g.errs.length, { note: '15回の設定で、ブラウザ版のゲームの試合の関数（playGame）で自分の球団の試合 → 延長14回以上まで続いた試合ができ、記録のイニングのスコアも14回以上・15回をこえない（「試合」の画面のスクリーンショット）', ...g, shots: shot });
  await B3.b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
