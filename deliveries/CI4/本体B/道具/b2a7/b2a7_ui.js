// CI4 本体B-2a-7：ブラウザの試験（計画 deliveries/CI4/本体B/CI4_BODY_B2a7_PLAN.md §3 の T3）。b2a6/b2a6_ui.js の写しで、(d) の新しい文の確かめ（NEW_S・前の文が無いこと・ゲームの wrap の行の数が 3 以下）だけ変えた。
// --- 以下は b2a6_ui.js の説明 ---
// CI4 本体B-2a-6：ブラウザの試験（計画 deliveries/CI4/本体B/CI4_BODY_B2a6_PLAN.md §2 の T6。審査 B2A4-T11 の指摘2・3・4）。ゲームのコードは変えない（ホストの newState・start と、ゲームの関数を呼び、キーを押すだけ）。
// b2a4/b2a4_ui.js の openNew・modal・clearModals・waitModal・answer・openOpt・picks・orphanOf・shot を写して、計画 §2 の T6 (a)〜(f) に合わせて書きなおした。書いた時刻はファイルの保存の時刻を見ること。
// node b2a6_ui.js <新版の html> <outDir> <out.json> [--widths 320,360,390,412] [--ref <土台の html>]
//  縦 320・360・390・412 で、監督の新しいゲーム（巨人・2004 年）を「はじめから」と同じホストの関数（__solo.newState → __solo.start(st, true)）で始めて：
//  (a)「プレーの設定」を出し、リストを下まで送って（ホイール）CI4 の行が見えるところで写真。CI4 の行の右（データ）が strict、キャンバスに CI4 の行の名前と strict が描かれ、その位置がリストの見える範囲の中。
//  (b) CI4 の行を選んでモードの窓を出す（写真）。窓のカーソル（modal.idx）＝✓ の行＝strict の行。
//  (d) 窓の説明（sub）に新しい文「モードを選んでいない前の版のセーブはこれ」（legacy）・「legacy とくらべて試合の結果が変わる」（strict）があり、古い文が無い。
//      3つの説明をキャンバスに描いた行の並びで探し、全部の文字が描かれている・1文字だけの行 0・省略（…）0（orphanOf）。ゲームの wrap で数えた行の数も出す（参考）。
//  (e) Enter キーだけを押す → 窓が閉じて「プレーの設定」にもどり、選んだ番号＝いまのモードの番号・モードが変わらない。
//  (f) 「もどる」で閉じて、1日（G.soloNextDay）進める（写真）。日が進む・モードが strict のまま・このページの誤り 0（pageerror と、ゲームが拾って console に出した [host]・[npb] の誤り）。
//  (c) つぎに N.ci4Mode を消した（前の版のセーブと同じ。b2a4_ui.js と同じやり方）ページで同じ窓を出す（写真）。カーソル＝✓＝legacy。(d) の説明の確かめと (e) の Enter（legacy のまま・キーが増えない）もする。
//  --ref：土台の html を縦 390 で開き、新しいゲームの窓のカーソル・✓ と Enter のあとのモードを INFO で出す（この確かめが土台では落ちることを見る。参考）。
//  写真と ui.json は outDir と out.json に書く。Chromium は同時に1つだけ起こす。
const fs = require('fs'), path = require('path');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const a = process.argv.slice(2), [html, outDir, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 2 ? a[i + 1] : d; };
const WIDTHS = opt('widths', '320,360,390,412').split(',').map(Number), REF = opt('ref', null);
fs.mkdirSync(outDir, { recursive: true });
const R = { html: path.basename(html), outDir: path.resolve(outDir), shots: [], checks: [], data: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); put(); };
const ITEM = 'CI4（捕手の新しい評価）のモード', OPT = 'プレーの設定';
const NEW_L = 'モードを選んでいない前の版のセーブはこれ', NEW_S = '監督の配球サインの中央と失投の中央は起こる。試合の結果は legacy と変わる', OLD_L = 'モードの欄が無いセーブ', OLD_S = ['legacy とくらべて試合の結果が変わる', '監督の配球サインの中央は投げる'];   // B-2a-7
const W = (p, ms) => p.waitForTimeout(ms);
const HOF = w => w === 320 ? 568 : w === 412 ? 915 : w === 360 ? 780 : 844;
const HOSTERR = /^\[(host|npb)\]/;
// ---- 新しいゲームを始める（ホストのタイトルの「はじめから」と同じ関数：newState・start(st, true)）
async function openNew(b, file, vp, o) {
  const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(); const errs = [], cerrs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') cerrs.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await W(p, 1500);
  const r = await p.evaluate(async o => { const S = window.__solo, st = S.newState(o); const pr = S.start(st, true); pr.catch(e => console.error('[test] start', e)); const G0 = window.__game, t0 = performance.now();
    while (!(G0.stack && G0.stack.length) && performance.now() - t0 < 60000) await new Promise(r => setTimeout(r, 50)); return { stacked: !!(G0.stack && G0.stack.length), ms: Math.round(performance.now() - t0) }; }, o);
  await W(p, 2500); await clearModals(p); return { p, errs, cerrs, r };
}
const modal = p => p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; return m ? { kind: m.kind, title: m.title || '', idx: m.idx, items: (m.items || []).map(x => x && (x.label || x.t || String(x))).slice(0, 16), right: (m.items || []).map(x => x && x.right != null ? String(x.right) : null).slice(0, 16) } : null; });
async function clearModals(p) { for (let i = 0; i < 16; i++) { const m = await modal(p); if (!m) { await W(p, 600); if (!(await modal(p))) break; continue; } await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } }); await W(p, 500); } }
const waitModal = async (p, title, n) => { for (let i = 0; i < (n || 25); i++) { const m = await modal(p); if (m && m.title === title) return m; await W(p, 400); } return null; };
const answer = (p, k) => p.evaluate(k => { const sc = window.__game.ui(), m = sc.modal; if (!m) return false; sc.modal = null; try { m.res(k); } catch (e) { } return true; }, k);
// 「プレーの設定」を開く。sc.pick を包んで、出た選択（題名・項目・o.idx）と、選ばれた番号（res）を記録する（表示と戻り値は変えない）
const openOpt = p => p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.ui(); window.__b2pick = []; window.__b2optDone = 0; window.__b2optErr = null; const prev = sc.pick;
  sc.pick = function (title, items, o) { const rec = { title, items: (items || []).map(x => [x.label, x.right == null ? null : String(x.right), x.sub == null ? null : String(x.sub)]), note: o && o.note, idx: o && o.idx != null ? o.idx : null, res: null }; window.__b2pick.push(rec);
    const pr = prev.apply(this, arguments); try { pr.then(v => { rec.res = v; }); } catch (e) { } return pr; };
  window.__b2opt = ev('gOptMenu')(sc, ev('CUR_N')); window.__b2opt.then(() => { sc.pick = prev; window.__b2optDone = 1; }, e => { sc.pick = prev; window.__b2optErr = String(e && e.message || e); }); return true; });
const picks = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__b2pick || [])));
const closeOpt = async p => { const s = await waitModal(p, OPT, 10); if (!s) return { done: false, why: OPT + ' が出ていない' }; const pk = await picks(p), o = pk.filter(x => x.title === OPT).pop(); await answer(p, o.items.length - 1);
  for (let i = 0; i < 20 && !(await p.evaluate(() => window.__b2optDone || window.__b2optErr)); i++) await W(p, 300); return await p.evaluate(() => ({ done: !!window.__b2optDone, err: window.__b2optErr || null })); };
const modeOf = p => p.evaluate(() => { const N = window.__game.state.npb; if (!N) return { key: '(リーグ無し)' }; let m = null; try { m = window.__tmEval('ci4mModeOf')(N); } catch (e) { m = { err: String(e) }; } return { key: N.ci4Mode === undefined ? '(無し)' : N.ci4Mode, of: m && { mode: m.mode, ok: m.ok } }; });
// キャンバスに描いた文字を ms のあいだ記録する（文字と、見えるキャンバスの上での論理の y＝ptPos と同じ座標）
const recText = (p, ms) => p.evaluate(async ms => { const P = CanvasRenderingContext2D.prototype, f0 = P.fillText, rec = [], PT = window.__tmEval('PT');
  P.fillText = function (t, x, y) { try { const m = this.getTransform(), cv = this.canvas; rec.push([String(t), m.b * x + m.d * y + m.f, cv]); } catch (e) { } return f0.apply(this, arguments); };
  await new Promise(r => setTimeout(r, ms)); P.fillText = f0;
  return rec.slice(0, 20000).map(([t, dy, cv]) => { let ly = null; try { const bh = cv.getBoundingClientRect().height; if (cv.isConnected && bh > 0) ly = Math.round(dy * bh / cv.height / (PT.s || 1)); } catch (e) { } return [t, ly]; }); }, ms || 800);
const norm = x => String(x).replace(/\s+/g, '');
// 説明 sub を作る、続けて描いた行の並びを探す（b2a4_ui.js と同じ。見つからないときは、いちばん長く合った所も出す）
function orphanIn(L, sub) {
  if (!sub) return { ok: false, why: '説明（sub）を読めない' };
  const S = norm(sub); let best = { n: 0, lines: [] };
  for (let i = 0; i < L.length; i++) {
    const t0 = norm(L[i][0]); if (!t0 || !S.startsWith(t0)) continue;
    let acc = '', run = [];
    for (let j = i; j < L.length && j < i + 12; j++) { const t = norm(L[j][0]); if (!t) continue; if (!S.startsWith(acc + t)) break; acc += t; run.push(L[j][0]); if (acc === S) return { ok: run.every(x => norm(x).length >= 2), lines: run, n: run.length }; }
    if (acc.length > best.n) best = { n: acc.length, lines: run.slice(), next: L[i + run.length] ? L[i + run.length][0] : null };
    if (run.length && /…$/.test(norm(L[i + run.length] ? L[i + run.length][0] : ''))) return { ok: false, why: '説明が省略（…）された', lines: run.concat([L[i + run.length][0]]) };
  }
  return { ok: false, why: '説明の全部の文字を続けて描いた所が見つからない（いちばん長く合った所：' + best.n + '／' + S.length + ' 文字）', best, recorded: L.length };
}
const wrapN = (p, subs) => p.evaluate(subs => { const ev = window.__tmEval, PT = ev('PT'), wrap = ev('wrap'), c = (PT.el && PT.el.getContext ? PT.el : document.querySelector('canvas')).getContext('2d');
  return subs.map(s => { try { c.save(); const n = wrap(c, String(s), PT.W - 26 - 40, 12).filter(Boolean).length; c.restore(); return n; } catch (e) { return String(e).slice(0, 80); } }); }, subs);
const shot = async (p, name) => { const f = path.join(outDir, name + '.png'); await p.screenshot({ path: f }); R.shots.push(path.basename(f)); return path.basename(f); };
// (a)：「プレーの設定」を出して、リストを下まで送り、CI4 の行が見えるところで写真
async function optShot(p, tag) {
  await openOpt(p); const s1 = await waitModal(p, OPT); if (!s1) return { err: OPT + ' が出ない' };
  const pk = await picks(p), o1 = pk.filter(x => x.title === OPT).pop() || { items: [] }, at = o1.items.findIndex(x => x[0] === ITEM);
  if (at < 0) return { err: ITEM + ' が無い', items: o1.items.map(x => x[0]) };
  const vp = p.viewportSize(); await p.mouse.move(Math.round(vp.width / 2), Math.round(vp.height * 0.72));
  let sc = null; for (let k = 0; k < 14; k++) { sc = await p.evaluate(() => { const PT = window.__tmEval('PT'), r = (PT.regions || []).filter(x => String(x.key).startsWith('m:pick2:プレーの設定')).pop(); return r ? { key: r.key, y: r.y, h: r.h, max: r.max, sy: Number(PT.scroll[r.key]) || 0 } : null; });
    if (!sc || sc.sy >= sc.max - 0.5) break; await p.mouse.wheel(0, 400); await W(p, 250); }
  await W(p, 500); const L = await recText(p, 700); const file = await shot(p, tag);
  const li = L.findIndex(x => norm(x[0]).startsWith('CI4（')), near = li < 0 ? [] : L.slice(Math.max(0, li - 3), li + 8), ri = near.find(x => x[0].trim() === 'strict' || x[0].trim() === 'legacy' || x[0].trim() === 'shadow');
  const inReg = y => sc && y != null && y >= sc.y && y <= sc.y + sc.h;
  return { at, optRight: (o1.items[at] || [])[1], note: o1.note, scroll: sc, label: li < 0 ? null : L[li], rightDrawn: ri || null, visible: li >= 0 && !!ri && inReg(L[li][1]) && inReg(ri[1]), file };
}
// (b)(c)(d)(e)：モードの窓を出して、カーソル・✓・説明を見て写真。最後に Enter だけを押し、「プレーの設定」にもどるのを待つ
async function modeWin(p, at, tag, useEnter) {
  await answer(p, at); const s2 = await waitModal(p, ITEM); if (!s2) return { err: ITEM + ' の窓が出ない' }; await W(p, 700);
  const m = await modal(p), file = await shot(p, tag), L = await recText(p, 800);
  const pk = await picks(p), mp = pk.filter(x => x.title === ITEM).pop() || { items: [] };
  const subs = mp.items.map(x => x[2]), orphan = {}; mp.items.forEach((it, i) => { orphan[it[0]] = orphanIn(L, it[2]); });
  const noteOrphan = orphanIn(L, mp.note), wn = await wrapN(p, subs.concat([mp.note || '']));
  const ell = L.filter(x => /…/.test(x[0])).map(x => x[0]).slice(0, 5);
  const o = { file, idx: m && m.idx, optIdx: mp.idx, labels: mp.items.map(x => x[0]), tickIdx: mp.items.findIndex(x => x[1] === '✓'), items: mp.items, orphan, noteOrphan, wrapLines: wn, ellipsisAnywhere: ell };
  if (!useEnter) { await answer(p, -1); await waitModal(p, OPT, 10); return o; }
  const before = await modeOf(p); await p.keyboard.press('Enter'); let back = null; for (let i = 0; i < 25; i++) { await W(p, 300); const mm = await modal(p); if (mm && mm.title === OPT) { back = mm; break; } }
  const pk2 = await picks(p), mp2 = pk2.filter(x => x.title === ITEM).pop() || {}, o2 = pk2.filter(x => x.title === OPT).pop() || { items: [] };
  o.enter = { before, after: await modeOf(p), res: mp2.res, backToOpt: !!back, stillOpen: (await modal(p) || {}).title === ITEM, optRightAfter: (o2.items.find(x => x[0] === ITEM) || [])[1] };
  return o;
}
const subText = items => { const g = k => (items.find(x => x[0] === k) || [])[2] || ''; const L = g('legacy'), St = g('strict');
  return { legacy: L, strict: St, ok: L.includes(NEW_L) && !L.includes(OLD_L) && !/初期値/.test(L) && St.includes(NEW_S) && /^新しいゲームの初期値/.test(St) && !/。試合の結果が変わる/.test(St) && OLD_S.every(x => !St.includes(x)) }; };   // B-2a-7：前の文が無い
const orOk = X => !!X.orphan && ['legacy', 'shadow', 'strict'].every(k => X.orphan[k] && X.orphan[k].ok);
(async () => {
  for (const w of WIDTHS) {
    const b = await chromium.launch(); const { p, errs, cerrs, r } = await openNew(b, html, { width: w, height: HOF(w) }, { mode: 'mgr', family: '試験', given: '監督', team: 'G' });
    const m0 = await modeOf(p), d = { r, m0 };
    // (a)
    const A = await optShot(p, `t6a_opt_new_${w}`); d.A = A;
    C(`T6a[${w}]`, `新しいゲームの「プレーの設定」の写真。CI4 の行の右が strict（データ）・キャンバスに CI4 の行と strict が描かれ、リストの見える範囲の中（縦 ${w}）`,
      !A.err && m0.key === 'strict' && A.optRight === 'strict' && !!A.rightDrawn && A.rightDrawn[0].trim() === 'strict' && A.visible === true, { m0, ...A });
    // (b)(d)(e) 新しいゲーム
    const B = A.err ? { err: A.err } : await modeWin(p, A.at, `t6b_mode_new_${w}`, true); d.B = B;
    const si = B.labels ? B.labels.indexOf('strict') : -1;
    C(`T6b[${w}]`, `新しいゲームのモードの窓：カーソルの行（modal.idx）＝✓ の行＝strict（縦 ${w}、写真）`, !B.err && si >= 0 && B.idx === si && B.tickIdx === si && B.optIdx === si, { idx: B.idx, optIdx: B.optIdx, tickIdx: B.tickIdx, strictIdx: si, file: B.file, err: B.err });
    // (f) 「もどる」で閉じて1日進める
    const done = await closeOpt(p); await clearModals(p);
    const d0 = await p.evaluate(() => window.__game.state.day);
    // b2a4_ui.js と同じく hold を外して G.soloNextDay を呼ぶ。終わるまで（60 秒まで）待ち、そのあいだに出た窓は 0 で閉じる（b2a5_ui.js と同じ）
    const adv = await p.evaluate(() => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__b2day = 0;
      try { Promise.resolve(G.soloNextDay()).then(() => { window.__b2day = 1; }, e => { window.__b2day = 'err ' + String(e && e.message || e).slice(0, 200); }); } catch (e) { return String(e).slice(0, 200); } return null; });
    let dayEnd = 0; for (let i = 0; i < 120 && !adv; i++) { await W(p, 500); dayEnd = await p.evaluate(() => window.__b2day); if (dayEnd) break; const mm = await modal(p); if (mm) await answer(p, 0); }
    await p.evaluate(() => { window.__game.morningNotes = []; }); await W(p, 1500); await clearModals(p);
    const d1 = await p.evaluate(() => window.__game.state.day), mAfter = await modeOf(p), fF = await shot(p, `t6f_after_day_${w}`);
    d.F = { done, day: [d0, d1], adv, dayEnd, mAfter, file: fF };
    // (c)(d)(e) 前の版のセーブ（N.ci4Mode を消したページ）
    await p.evaluate(() => { delete window.__game.state.npb.ci4Mode; }); const mOld = await modeOf(p);
    const A2 = await optShot(p, `t6c_opt_old_${w}`); const Cw = A2.err ? { err: A2.err } : await modeWin(p, A2.at, `t6c_mode_old_${w}`, true); const done2 = await closeOpt(p);
    d.C = { mOld, A2, Cw, done2 };
    const li = Cw.labels ? Cw.labels.indexOf('legacy') : -1;
    C(`T6c[${w}]`, `前の版のセーブ（ci4Mode を消したページ）のモードの窓：カーソル＝✓＝legacy。「プレーの設定」の右も legacy（縦 ${w}、写真）`,
      !Cw.err && mOld.key === '(無し)' && mOld.of && mOld.of.mode === 'legacy' && li >= 0 && Cw.idx === li && Cw.tickIdx === li && Cw.optIdx === li && A2.optRight === 'legacy',
      { mOld, idx: Cw.idx, optIdx: Cw.optIdx, tickIdx: Cw.tickIdx, legacyIdx: li, optRight: A2.optRight, file: Cw.file, err: Cw.err });
    // (d)
    const tB = B.items ? subText(B.items) : { ok: false }, tC = Cw.items ? subText(Cw.items) : { ok: false };
    C(`T6d[${w}]`, `新しい説明の文（「${NEW_L}」・「${NEW_S}」）が出て古い文が無い・3つの説明の全部の文字が描かれ、1文字だけの行 0・省略（…）0（新しいゲーム・前の版のセーブ。縦 ${w}）`,
      tB.ok && tC.ok && orOk(B) && orOk(Cw) && [B.wrapLines, Cw.wrapLines].every(x => Array.isArray(x) && x.slice(0, 3).every(n => typeof n === 'number' && n <= 3)) /* B-2a-7：3つの説明の wrap の行の数が 3 以下 */, { text: { new: tB, old: tC }, orphan: { new: B.orphan, old: Cw.orphan }, wrapLines: { new: B.wrapLines, old: Cw.wrapLines }, noteOrphan: [B.noteOrphan && B.noteOrphan.ok, Cw.noteOrphan && Cw.noteOrphan.ok], ellipsisAnywhere: [B.ellipsisAnywhere, Cw.ellipsisAnywhere] });
    // (e)
    const eB = B.enter || {}, eC = Cw.enter || {};
    C(`T6e[${w}]`, `Enter だけを押すと窓が閉じて「プレーの設定」にもどり、選んだ番号＝いまのモード、モードが変わらない（新しいゲームは strict のまま・前の版のセーブは legacy のままでキーが増えない。縦 ${w}）`,
      eB.backToOpt === true && eB.stillOpen === false && eB.res === si && eB.after && eB.after.key === 'strict' && eB.after.of && eB.after.of.mode === 'strict' && eB.optRightAfter === 'strict'
      && eC.backToOpt === true && eC.stillOpen === false && eC.res === li && eC.after && eC.after.key === '(無し)' && eC.after.of && eC.after.of.mode === 'legacy' && eC.optRightAfter === 'legacy', { new: eB, old: eC });
    // (f) 誤り（このページの全部の操作のあいだ）
    const hostErr = cerrs.filter(x => HOSTERR.test(x));
    C(`T6f[${w}]`, `新しいゲームで1日（G.soloNextDay）進めて日が進む・モードが strict のまま・設定の窓が閉じた・このページの誤り 0（pageerror と [host]・[npb] の誤り。縦 ${w}、写真）`,
      !errs.length && !hostErr.length && !d.F.adv && d.F.dayEnd === 1 && d1 > d0 && mAfter.key === 'strict' && done.done === true && done2.done === true, { day: [d0, d1], dayEnd: d.F.dayEnd, mAfter, done: [done, done2], errs: errs.slice(0, 5), hostErr: hostErr.slice(0, 5), otherConsoleErr: cerrs.filter(x => !HOSTERR.test(x)).slice(0, 5), file: fF });
    R.data[w] = d; put(); await b.close();
  }
  if (REF) {   // 参考：土台では (b)・(e) が落ちることを見る
    const b = await chromium.launch(); const { p, errs } = await openNew(b, REF, { width: 390, height: 844 }, { mode: 'mgr', family: '試験', given: '監督', team: 'G' });
    const A = await optShot(p, 'ref_base_opt_new_390'); const B = A.err ? { err: A.err } : await modeWin(p, A.at, 'ref_base_mode_new_390', true); await b.close();
    C('REF-base[390]', `土台（${path.basename(REF)}）の新しいゲームのモードの窓：カーソル・✓ と、Enter だけを押したあとのモード（参考。土台ではカーソルが legacy・Enter で legacy に変わる見こみ）`, null,
      { idx: B.idx, tickIdx: B.tickIdx, labels: B.labels, enter: B.enter, subs: B.items && B.items.map(x => x[2]), errs: errs.slice(0, 3), err: B.err });
  }
  const n = s => R.checks.filter(x => x.st === s).length;
  console.log('B2A6_UI PASS', n('PASS'), 'FAIL', n('FAIL'), 'UNVERIFIED', n('UNVERIFIED'), 'INFO', n('INFO'));
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
